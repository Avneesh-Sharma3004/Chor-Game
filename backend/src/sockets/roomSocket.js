const roomService = require('../services/roomService');
const SOCKET_EVENTS = require('../constants/socketEvents');

const registerRoomSockets = (io, socket) => {
  const user = socket.user;
  const userId = socket.userId;

  const reply = (ack, err, data) => {
    if (err) {
      const payload = {
        success: false,
        message: err.message || 'Room action failed.',
        statusCode: err.statusCode || 400,
      };
      if (typeof ack === 'function') ack(payload);
      else socket.emit(SOCKET_EVENTS.SOCKET_ERROR, payload);
      return;
    }
    const payload = { success: true, ...data };
    if (typeof ack === 'function') ack(payload);
  };

  socket.on(SOCKET_EVENTS.ROOM_CREATE, async (payload = {}, ack) => {
    try {
      const { serialized } = await roomService.createRoom(user, {
        name: payload.name,
      });
      reply(ack, null, { room: serialized });
    } catch (err) {
      reply(ack, err);
    }
  });

  socket.on(SOCKET_EVENTS.ROOM_JOIN, async (payload = {}, ack) => {
    try {
      const identifier = payload.roomCode || payload.roomId;
      const { room, serialized } = await roomService.joinRoomByCode(
        user,
        identifier
      );
      socket.join(`room:${room._id.toString()}`);
      reply(ack, null, { room: serialized });
    } catch (err) {
      reply(ack, err);
    }
  });

  socket.on(SOCKET_EVENTS.ROOM_SYNC, async (payload = {}, ack) => {
    try {
      const identifier = payload.roomId || payload.roomCode;
      const { room, serialized } = await roomService.getRoomState(
        identifier,
        userId
      );
      socket.join(`room:${room._id.toString()}`);
      reply(ack, null, { room: serialized });
    } catch (err) {
      reply(ack, err);
    }
  });

  socket.on(SOCKET_EVENTS.ROOM_LEAVE, async (payload = {}, ack) => {
    try {
      const identifier = payload.roomId || payload.roomCode;
      const result = await roomService.leaveRoom(identifier, userId);
      reply(ack, null, result);
    } catch (err) {
      reply(ack, err);
    }
  });

  socket.on(SOCKET_EVENTS.ROOM_CANCEL, async (payload = {}, ack) => {
    try {
      const identifier = payload.roomId || payload.roomCode;
      const room = await roomService.cancelRoom(
        identifier,
        userId,
        payload.reason
      );
      reply(ack, null, { room });
    } catch (err) {
      reply(ack, err);
    }
  });

  socket.on(SOCKET_EVENTS.ROOM_READY, async (payload = {}, ack) => {
    try {
      const identifier = payload.roomId || payload.roomCode;
      const room = await roomService.toggleReady(
        identifier,
        userId,
        payload.isReady
      );
      reply(ack, null, { room });
    } catch (err) {
      reply(ack, err);
    }
  });
};

module.exports = registerRoomSockets;
