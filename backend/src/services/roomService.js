const mongoose = require('mongoose');
const Room = require('../models/Room');
const Invitation = require('../models/Invitation');
const {
  ROOM_STATUS,
  GAME_PHASE,
  INVITATION_STATUS,
  GAME_RULES,
} = require('../constants/gameConstants');
const { generateRoomCode } = require('../utils/codeGenerator');
const { serializeRoomForUser } = require('../utils/sanitizeRoom');
const ApiError = require('../utils/ApiError');
const socketRegistry = require('./socketRegistry');
const SOCKET_EVENTS = require('../constants/socketEvents');

const findRoomByIdOrCode = async (roomIdOrCode) => {
  if (!roomIdOrCode) return null;
  const trimmed = String(roomIdOrCode).trim();
  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    const byId = await Room.findById(trimmed);
    if (byId) return byId;
  }
  return Room.findOne({ roomCode: trimmed.toUpperCase() });
};

const generateUniqueRoomCode = async () => {
  for (let i = 0; i < 10; i += 1) {
    const code = generateRoomCode(6);
    const exists = await Room.exists({ roomCode: code });
    if (!exists) return code;
  }
  throw new ApiError(500, 'Could not generate a unique room code. Please try again.');
};

const getActiveRoomForUser = async (userId) => {
  const room = await Room.findOne({
    'players.userId': userId,
    status: { $in: [ROOM_STATUS.WAITING, ROOM_STATUS.IN_GAME] },
  }).sort({ updatedAt: -1 });

  return room ? serializeRoomForUser(room, userId) : null;
};

const createRoom = async (user, { name } = {}) => {
  // Check if user is already in another active room; leave/close warning if so
  const existingActive = await Room.findOne({
    'players.userId': user._id,
    status: { $in: [ROOM_STATUS.WAITING, ROOM_STATUS.IN_GAME] },
  });

  if (existingActive) {
    throw new ApiError(
      409,
      `You are already in active room ${existingActive.roomCode}. Leave or cancel it before creating a new room.`
    );
  }

  const roomCode = await generateUniqueRoomCode();
  const roomName = (name || '').trim() || `${user.username}'s Court`;

  const room = await Room.create({
    roomCode,
    name: roomName.slice(0, 40),
    hostId: user._id,
    starterId: null, // Assigned ONLY to position 3 (the 3rd invited player)
    status: ROOM_STATUS.WAITING,
    phase: GAME_PHASE.LOBBY,
    players: [
      {
        userId: user._id,
        username: user.username,
        avatarColor: user.avatarColor,
        position: 0,
        isHost: true,
        isStarter: false,
        isReady: true,
        isConnected: true,
        sessionScore: 0,
      },
    ],
    lastActivityAt: new Date(),
  });

  await socketRegistry.joinUserSocketsToRoom(user._id, room._id);
  const serialized = serializeRoomForUser(room, user._id);
  return { room, serialized };
};

const assignOpenPosition = async (room) => {
  const occupiedByPlayers = new Set(room.players.map((p) => p.position));

  // Prefer slots not currently reserved by active pending invitations
  const activeInvites = await Invitation.find({
    roomId: room._id,
    status: INVITATION_STATUS.PENDING,
    expiresAt: { $gt: new Date() },
  }).lean();

  const reservedByInvites = new Set(activeInvites.map((inv) => inv.invitedPosition));

  for (const pos of [1, 2, 3]) {
    if (!occupiedByPlayers.has(pos) && !reservedByInvites.has(pos)) {
      return pos;
    }
  }
  for (const pos of [1, 2, 3]) {
    if (!occupiedByPlayers.has(pos)) {
      return pos;
    }
  }
  return null;
};

const addPlayerToRoom = async (room, user, preferredPosition = null) => {
  const existingPlayer = room.players.find(
    (p) => p.userId.toString() === user._id.toString()
  );

  if (existingPlayer) {
    existingPlayer.isConnected = true;
    existingPlayer.username = user.username;
    existingPlayer.avatarColor = user.avatarColor;
    room.lastActivityAt = new Date();
    await room.save();
    await socketRegistry.joinUserSocketsToRoom(user._id, room._id);
    return { room, alreadyMember: true };
  }

  // Prevent being in multiple active rooms simultaneously
  const otherRoom = await Room.findOne({
    _id: { $ne: room._id },
    'players.userId': user._id,
    status: { $in: [ROOM_STATUS.WAITING, ROOM_STATUS.IN_GAME] },
  });
  if (otherRoom) {
    throw new ApiError(
      409,
      `You are already in active room ${otherRoom.roomCode}. Leave it first.`
    );
  }

  if (room.status === ROOM_STATUS.CANCELLED) {
    throw new ApiError(410, 'This room has been cancelled by the host.');
  }
  if (room.status !== ROOM_STATUS.WAITING || room.phase !== GAME_PHASE.LOBBY) {
    throw new ApiError(409, 'This game has already started. You cannot join right now.');
  }
  if (room.players.length >= GAME_RULES.MAX_PLAYERS) {
    throw new ApiError(409, 'Room is already full (4/4 players).');
  }

  let position = preferredPosition;
  const occupied = new Set(room.players.map((p) => p.position));
  if (
    position === null ||
    position === undefined ||
    position < 1 ||
    position > 3 ||
    occupied.has(position)
  ) {
    position = await assignOpenPosition(room);
  }

  if (position === null) {
    throw new ApiError(409, 'Room is already full (4/4 players).');
  }

  const isStarter = position === GAME_RULES.STARTER_POSITION;

  room.players.push({
    userId: user._id,
    username: user.username,
    avatarColor: user.avatarColor,
    position,
    isHost: false,
    isStarter,
    isReady: true,
    isConnected: true,
    sessionScore: 0,
  });

  if (isStarter) {
    room.starterId = user._id;
  }

  room.lastActivityAt = new Date();
  await room.save();
  await socketRegistry.joinUserSocketsToRoom(user._id, room._id);

  // Notify room players
  socketRegistry.emitToRoom(room._id, SOCKET_EVENTS.ROOM_PLAYER_JOINED, {
    roomId: room._id.toString(),
    roomCode: room.roomCode,
    player: {
      userId: user._id.toString(),
      username: user.username,
      position,
      isStarter,
    },
  });
  socketRegistry.emitToRoomPlayersPersonalized(
    room,
    SOCKET_EVENTS.ROOM_UPDATED,
    serializeRoomForUser
  );

  return { room, alreadyMember: false };
};

const joinRoomByCode = async (user, roomCodeOrId) => {
  const room = await findRoomByIdOrCode(roomCodeOrId);
  if (!room) {
    throw new ApiError(404, 'Room not found. Please check the room code.');
  }
  const { room: updated } = await addPlayerToRoom(room, user);
  return {
    room: updated,
    serialized: serializeRoomForUser(updated, user._id),
  };
};

const getRoomState = async (roomIdOrCode, userId) => {
  const room = await findRoomByIdOrCode(roomIdOrCode);
  if (!room) {
    throw new ApiError(404, 'Room not found.');
  }
  const isMember = room.players.some(
    (p) => p.userId.toString() === userId.toString()
  );
  if (!isMember) {
    throw new ApiError(403, 'You are not a member of this room.');
  }
  return {
    room,
    serialized: serializeRoomForUser(room, userId),
  };
};

const toggleReady = async (roomIdOrCode, userId, readyValue) => {
  const room = await findRoomByIdOrCode(roomIdOrCode);
  if (!room) throw new ApiError(404, 'Room not found.');
  if (room.phase !== GAME_PHASE.LOBBY) {
    throw new ApiError(409, 'Ready status can only be changed in the lobby.');
  }

  const player = room.players.find(
    (p) => p.userId.toString() === userId.toString()
  );
  if (!player) throw new ApiError(403, 'You are not a member of this room.');

  player.isReady =
    typeof readyValue === 'boolean' ? readyValue : !player.isReady;
  room.lastActivityAt = new Date();
  await room.save();

  socketRegistry.emitToRoomPlayersPersonalized(
    room,
    SOCKET_EVENTS.ROOM_UPDATED,
    serializeRoomForUser
  );
  return serializeRoomForUser(room, userId);
};

const cancelRoom = async (roomIdOrCode, userId, reason = 'Host cancelled the room.') => {
  const room = await findRoomByIdOrCode(roomIdOrCode);
  if (!room) throw new ApiError(404, 'Room not found.');

  if (room.hostId.toString() !== userId.toString()) {
    throw new ApiError(403, 'Only the room host can cancel the room.');
  }

  if (room.status === ROOM_STATUS.CANCELLED) {
    return serializeRoomForUser(room, userId);
  }

  // Clear any pending server guess timer via lazy require to avoid circular dep
  const { clearRoomTimer } = require('./gameService');
  clearRoomTimer(room._id.toString());

  room.status = ROOM_STATUS.CANCELLED;
  room.cancelledReason = reason;
  room.guessDeadline = null;
  room.lastActivityAt = new Date();
  await room.save();

  await Invitation.updateMany(
    { roomId: room._id, status: INVITATION_STATUS.PENDING },
    { $set: { status: INVITATION_STATUS.CANCELLED, respondedAt: new Date() } }
  );

  socketRegistry.emitToRoom(room._id, SOCKET_EVENTS.ROOM_CANCELLED, {
    roomId: room._id.toString(),
    roomCode: room.roomCode,
    reason,
  });

  for (const player of room.players) {
    await socketRegistry.leaveUserSocketsFromRoom(player.userId, room._id);
  }

  return serializeRoomForUser(room, userId);
};

const leaveRoom = async (roomIdOrCode, userId) => {
  const room = await findRoomByIdOrCode(roomIdOrCode);
  if (!room) throw new ApiError(404, 'Room not found.');

  const idx = room.players.findIndex(
    (p) => p.userId.toString() === userId.toString()
  );
  if (idx === -1) {
    throw new ApiError(403, 'You are not a member of this room.');
  }

  const leavingPlayer = room.players[idx];

  // If the host leaves during lobby or anyone leaves during active game -> cancel cleanly
  if (leavingPlayer.isHost && room.status !== ROOM_STATUS.CANCELLED) {
    await cancelRoom(room._id, userId, `Host ${leavingPlayer.username} closed the room.`);
    return { cancelled: true, reason: `Host ${leavingPlayer.username} closed the room.` };
  }

  if (
    room.status === ROOM_STATUS.IN_GAME &&
    room.phase !== GAME_PHASE.LOBBY &&
    room.phase !== GAME_PHASE.RESULT
  ) {
    const { clearRoomTimer } = require('./gameService');
    clearRoomTimer(room._id.toString());

    room.status = ROOM_STATUS.CANCELLED;
    room.cancelledReason = `${leavingPlayer.username} left during the game.`;
    room.guessDeadline = null;
    await room.save();

    socketRegistry.emitToRoom(room._id, SOCKET_EVENTS.ROOM_CANCELLED, {
      roomId: room._id.toString(),
      roomCode: room.roomCode,
      reason: room.cancelledReason,
    });

    for (const player of room.players) {
      await socketRegistry.leaveUserSocketsFromRoom(player.userId, room._id);
    }

    return { cancelled: true, reason: room.cancelledReason };
  }

  // In lobby or post-result: remove the leaving player
  room.players.splice(idx, 1);

  // If the starter explicitly leaves, DO NOT silently transfer start permission!
  if (leavingPlayer.isStarter) {
    room.starterId = null;
  }

  // Cancel any pending invites if room became empty (shouldn't since host triggers cancel above)
  room.lastActivityAt = new Date();
  await room.save();
  await socketRegistry.leaveUserSocketsFromRoom(userId, room._id);

  socketRegistry.emitToRoom(room._id, SOCKET_EVENTS.ROOM_PLAYER_LEFT, {
    roomId: room._id.toString(),
    roomCode: room.roomCode,
    userId: leavingPlayer.userId.toString(),
    username: leavingPlayer.username,
    wasStarter: leavingPlayer.isStarter,
  });
  socketRegistry.emitToRoomPlayersPersonalized(
    room,
    SOCKET_EVENTS.ROOM_UPDATED,
    serializeRoomForUser
  );

  return { cancelled: false, leftRoomCode: room.roomCode };
};

const handleUserConnectionChange = async (userId, isConnected) => {
  const rooms = await Room.find({
    'players.userId': userId,
    status: { $in: [ROOM_STATUS.WAITING, ROOM_STATUS.IN_GAME] },
  });

  for (const room of rooms) {
    const player = room.players.find(
      (p) => p.userId.toString() === userId.toString()
    );
    if (!player) continue;
    player.isConnected = isConnected;
    await room.save();

    if (isConnected) {
      await socketRegistry.joinUserSocketsToRoom(userId, room._id);
    }

    socketRegistry.emitToRoomPlayersPersonalized(
      room,
      SOCKET_EVENTS.ROOM_UPDATED,
      serializeRoomForUser
    );
  }
};

module.exports = {
  findRoomByIdOrCode,
  createRoom,
  addPlayerToRoom,
  joinRoomByCode,
  getRoomState,
  getActiveRoomForUser,
  toggleReady,
  cancelRoom,
  leaveRoom,
  handleUserConnectionChange,
};
