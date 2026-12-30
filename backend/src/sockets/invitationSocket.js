const invitationService = require('../services/invitationService');
const SOCKET_EVENTS = require('../constants/socketEvents');

const registerInvitationSockets = (_io, socket) => {
  const user = socket.user;

  const reply = (ack, err, data) => {
    if (err) {
      const payload = {
        success: false,
        message: err.message || 'Invitation action failed.',
        statusCode: err.statusCode || 400,
      };
      if (typeof ack === 'function') ack(payload);
      else socket.emit(SOCKET_EVENTS.SOCKET_ERROR, payload);
      return;
    }
    const payload = { success: true, ...data };
    if (typeof ack === 'function') ack(payload);
  };

  socket.on(SOCKET_EVENTS.INVITATION_SEND, async (payload = {}, ack) => {
    try {
      const invitation = await invitationService.sendInvitation(user, {
        roomId: payload.roomId,
        roomCode: payload.roomCode,
        recipientId: payload.recipientId,
        recipientUsername: payload.recipientUsername,
      });
      reply(ack, null, { invitation });
    } catch (err) {
      reply(ack, err);
    }
  });

  socket.on(SOCKET_EVENTS.INVITATION_ACCEPT, async (payload = {}, ack) => {
    try {
      const result = await invitationService.respondToInvitation(
        user,
        payload.invitationId || payload.id,
        'accept'
      );
      reply(ack, null, result);
    } catch (err) {
      reply(ack, err);
    }
  });

  socket.on(SOCKET_EVENTS.INVITATION_REJECT, async (payload = {}, ack) => {
    try {
      const result = await invitationService.respondToInvitation(
        user,
        payload.invitationId || payload.id,
        'reject'
      );
      reply(ack, null, result);
    } catch (err) {
      reply(ack, err);
    }
  });
};

module.exports = registerInvitationSockets;
