const Invitation = require('../models/Invitation');
const User = require('../models/User');
const {
  INVITATION_STATUS,
  ROOM_STATUS,
  GAME_PHASE,
  GAME_RULES,
} = require('../constants/gameConstants');
const SOCKET_EVENTS = require('../constants/socketEvents');
const ApiError = require('../utils/ApiError');
const { findRoomByIdOrCode, addPlayerToRoom } = require('./roomService');
const socketRegistry = require('./socketRegistry');

// Track active expiry timeouts so recipients & senders get real-time expiry notifications
const expiryTimers = new Map();

const clearExpiryTimer = (invitationId) => {
  const key = invitationId.toString();
  const handle = expiryTimers.get(key);
  if (handle) {
    clearTimeout(handle);
    expiryTimers.delete(key);
  }
};

const serializeInvitation = (inv) => ({
  id: inv._id.toString(),
  _id: inv._id.toString(),
  roomId: inv.roomId.toString(),
  roomCode: inv.roomCode,
  roomName: inv.roomName,
  senderId: inv.senderId.toString(),
  senderUsername: inv.senderUsername,
  recipientId: inv.recipientId.toString(),
  recipientUsername: inv.recipientUsername,
  invitedPosition: inv.invitedPosition,
  isStarterSlot: inv.invitedPosition === GAME_RULES.STARTER_POSITION,
  status: inv.status,
  expiresAt: new Date(inv.expiresAt).toISOString(),
  createdAt: inv.createdAt,
});

const scheduleExpiryNotification = (invitation) => {
  const key = invitation._id.toString();
  clearExpiryTimer(key);

  const delay = Math.max(
    new Date(invitation.expiresAt).getTime() - Date.now(),
    0
  );

  const timer = setTimeout(async () => {
    expiryTimers.delete(key);
    try {
      const updated = await Invitation.findOneAndUpdate(
        { _id: invitation._id, status: INVITATION_STATUS.PENDING },
        { $set: { status: INVITATION_STATUS.EXPIRED, respondedAt: new Date() } },
        { new: true }
      );
      if (updated) {
        const payload = serializeInvitation(updated);
        socketRegistry.emitToUser(
          updated.recipientId,
          SOCKET_EVENTS.INVITATION_EXPIRED,
          payload
        );
        socketRegistry.emitToUser(
          updated.senderId,
          SOCKET_EVENTS.INVITATION_EXPIRED,
          payload
        );
      }
    } catch {
      // Ignore transient shutdown errors
    }
  }, delay);

  if (timer.unref) timer.unref();
  expiryTimers.set(key, timer);
};

const expireStaleInvitations = async (extraFilter = {}) => {
  const now = new Date();
  await Invitation.updateMany(
    {
      ...extraFilter,
      status: INVITATION_STATUS.PENDING,
      expiresAt: { $lte: now },
    },
    { $set: { status: INVITATION_STATUS.EXPIRED, respondedAt: now } }
  );
};

const sendInvitation = async (sender, { roomId, roomCode, recipientId, recipientUsername }) => {
  const room = await findRoomByIdOrCode(roomId || roomCode);
  if (!room) {
    throw new ApiError(404, 'Room not found.');
  }

  const isSenderInRoom = room.players.some(
    (p) => p.userId.toString() === sender._id.toString()
  );
  if (!isSenderInRoom) {
    throw new ApiError(403, 'You must be inside the room to send invitations.');
  }
  if (room.status !== ROOM_STATUS.WAITING || room.phase !== GAME_PHASE.LOBBY) {
    throw new ApiError(409, 'Invitations can only be sent while waiting in the lobby.');
  }
  if (room.players.length >= GAME_RULES.MAX_PLAYERS) {
    throw new ApiError(409, 'Room is already full (4/4 players). Cannot send invitations.');
  }

  let recipient = null;
  if (recipientId) {
    recipient = await User.findById(recipientId);
  } else if (recipientUsername) {
    recipient = await User.findOne({
      usernameLower: recipientUsername.trim().toLowerCase(),
    });
  }
  if (!recipient) {
    throw new ApiError(404, 'Recipient player not found.');
  }

  if (recipient._id.toString() === sender._id.toString()) {
    throw new ApiError(400, 'You cannot invite yourself.');
  }

  const alreadyInRoom = room.players.some(
    (p) => p.userId.toString() === recipient._id.toString()
  );
  if (alreadyInRoom) {
    throw new ApiError(409, `${recipient.username} is already in this room.`);
  }

  await expireStaleInvitations({ roomId: room._id });

  // Prevent duplicate active invitations
  const existingInvite = await Invitation.findOne({
    roomId: room._id,
    recipientId: recipient._id,
    status: INVITATION_STATUS.PENDING,
    expiresAt: { $gt: new Date() },
  });
  if (existingInvite) {
    throw new ApiError(
      409,
      `An active invitation has already been sent to ${recipient.username}.`
    );
  }

  // Assign deterministic invitedPosition (1, 2, or 3). Position 3 is the Game Starter.
  const occupiedByPlayers = new Set(room.players.map((p) => p.position));
  const pendingInvites = await Invitation.find({
    roomId: room._id,
    status: INVITATION_STATUS.PENDING,
    expiresAt: { $gt: new Date() },
  }).lean();
  const reservedByInvites = new Set(pendingInvites.map((i) => i.invitedPosition));

  let invitedPosition = null;
  for (const pos of [1, 2, 3]) {
    if (!occupiedByPlayers.has(pos) && !reservedByInvites.has(pos)) {
      invitedPosition = pos;
      break;
    }
  }

  if (invitedPosition === null) {
    throw new ApiError(
      409,
      'All remaining slots already have pending invitations. Wait for a response or expiry.'
    );
  }

  const expiresAt = new Date(Date.now() + GAME_RULES.INVITATION_TTL_MS);

  const invitation = await Invitation.create({
    roomId: room._id,
    roomCode: room.roomCode,
    roomName: room.name,
    senderId: sender._id,
    senderUsername: sender.username,
    recipientId: recipient._id,
    recipientUsername: recipient.username,
    invitedPosition,
    status: INVITATION_STATUS.PENDING,
    expiresAt,
  });

  scheduleExpiryNotification(invitation);

  const payload = serializeInvitation(invitation);
  socketRegistry.emitToUser(
    recipient._id,
    SOCKET_EVENTS.INVITATION_RECEIVED,
    payload
  );
  socketRegistry.emitToUser(
    sender._id,
    SOCKET_EVENTS.INVITATION_UPDATED,
    payload
  );

  return payload;
};

const getInvitationsForUser = async (userId) => {
  await expireStaleInvitations({
    $or: [{ recipientId: userId }, { senderId: userId }],
  });

  const [incoming, sent] = await Promise.all([
    Invitation.find({
      recipientId: userId,
      status: INVITATION_STATUS.PENDING,
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .limit(20),
    Invitation.find({
      senderId: userId,
      status: INVITATION_STATUS.PENDING,
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .limit(20),
  ]);

  return {
    incoming: incoming.map(serializeInvitation),
    sent: sent.map(serializeInvitation),
  };
};

const respondToInvitation = async (user, invitationId, action) => {
  const normalizedAction = String(action || '').toUpperCase();
  if (!['ACCEPT', 'REJECT'].includes(normalizedAction)) {
    throw new ApiError(400, 'Action must be either "accept" or "reject".');
  }

  const invitation = await Invitation.findById(invitationId);
  if (!invitation) {
    throw new ApiError(404, 'Invitation not found.');
  }

  if (invitation.recipientId.toString() !== user._id.toString()) {
    throw new ApiError(403, 'You are not authorized to respond to this invitation.');
  }

  if (invitation.status !== INVITATION_STATUS.PENDING) {
    throw new ApiError(
      409,
      `This invitation is no longer active (${invitation.status.toLowerCase()}).`
    );
  }

  if (new Date(invitation.expiresAt).getTime() <= Date.now()) {
    invitation.status = INVITATION_STATUS.EXPIRED;
    invitation.respondedAt = new Date();
    await invitation.save();
    clearExpiryTimer(invitation._id);
    const expiredPayload = serializeInvitation(invitation);
    socketRegistry.emitToUser(invitation.senderId, SOCKET_EVENTS.INVITATION_EXPIRED, expiredPayload);
    socketRegistry.emitToUser(invitation.recipientId, SOCKET_EVENTS.INVITATION_EXPIRED, expiredPayload);
    throw new ApiError(410, 'This invitation has expired.');
  }

  if (normalizedAction === 'REJECT') {
    invitation.status = INVITATION_STATUS.REJECTED;
    invitation.respondedAt = new Date();
    await invitation.save();
    clearExpiryTimer(invitation._id);

    const payload = serializeInvitation(invitation);
    socketRegistry.emitToUser(invitation.senderId, SOCKET_EVENTS.INVITATION_UPDATED, payload);
    socketRegistry.emitToUser(invitation.recipientId, SOCKET_EVENTS.INVITATION_UPDATED, payload);
    return { invitation: payload, room: null };
  }

  // ACCEPT
  const room = await findRoomByIdOrCode(invitation.roomId);
  if (!room || room.status === ROOM_STATUS.CANCELLED) {
    invitation.status = INVITATION_STATUS.CANCELLED;
    invitation.respondedAt = new Date();
    await invitation.save();
    clearExpiryTimer(invitation._id);
    throw new ApiError(410, 'This room is no longer available.');
  }

  if (room.players.length >= GAME_RULES.MAX_PLAYERS) {
    throw new ApiError(409, 'This room is already full.');
  }

  // Atomic check so double-accept cannot race
  const claimed = await Invitation.findOneAndUpdate(
    {
      _id: invitation._id,
      status: INVITATION_STATUS.PENDING,
      expiresAt: { $gt: new Date() },
    },
    { $set: { status: INVITATION_STATUS.ACCEPTED, respondedAt: new Date() } },
    { new: true }
  );

  if (!claimed) {
    throw new ApiError(409, 'This invitation has already been processed or expired.');
  }

  clearExpiryTimer(claimed._id);

  try {
    const { room: updatedRoom } = await addPlayerToRoom(
      room,
      user,
      claimed.invitedPosition
    );
    const invPayload = serializeInvitation(claimed);
    socketRegistry.emitToUser(claimed.senderId, SOCKET_EVENTS.INVITATION_UPDATED, invPayload);
    socketRegistry.emitToUser(claimed.recipientId, SOCKET_EVENTS.INVITATION_UPDATED, invPayload);

    const { serializeRoomForUser } = require('../utils/sanitizeRoom');
    return {
      invitation: invPayload,
      room: serializeRoomForUser(updatedRoom, user._id),
    };
  } catch (err) {
    // Revert invitation status if joining failed (e.g., user already in another room)
    await Invitation.findByIdAndUpdate(claimed._id, {
      $set: { status: INVITATION_STATUS.PENDING, respondedAt: null },
    });
    throw err;
  }
};

module.exports = {
  sendInvitation,
  getInvitationsForUser,
  respondToInvitation,
  expireStaleInvitations,
  serializeInvitation,
};
