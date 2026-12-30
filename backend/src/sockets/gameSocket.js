const gameService = require('../services/gameService');
const SOCKET_EVENTS = require('../constants/socketEvents');

const registerGameSockets = (_io, socket) => {
  const userId = socket.userId;

  const reply = (ack, err, data) => {
    if (err) {
      const payload = {
        success: false,
        message: err.message || 'Game action failed.',
        statusCode: err.statusCode || 400,
      };
      if (typeof ack === 'function') ack(payload);
      else socket.emit(SOCKET_EVENTS.SOCKET_ERROR, payload);
      return;
    }
    const payload = { success: true, ...data };
    if (typeof ack === 'function') ack(payload);
  };

  socket.on(SOCKET_EVENTS.GAME_START, async (payload = {}, ack) => {
    try {
      const room = await gameService.startGame(
        payload.roomId || payload.roomCode,
        userId
      );
      reply(ack, null, { room });
    } catch (err) {
      reply(ack, err);
    }
  });

  socket.on(SOCKET_EVENTS.GAME_PARCHI_OPEN, async (payload = {}, ack) => {
    try {
      const room = await gameService.openParchi(
        payload.roomId || payload.roomCode,
        userId,
        payload.parchiSlot
      );
      reply(ack, null, { room, myRole: room.myRole });
    } catch (err) {
      reply(ack, err);
    }
  });

  socket.on(SOCKET_EVENTS.GAME_GUESS, async (payload = {}, ack) => {
    try {
      const room = await gameService.submitGuess(
        payload.roomId || payload.roomCode,
        userId,
        payload.targetUserId || payload.guessedUserId
      );
      reply(ack, null, { room });
    } catch (err) {
      reply(ack, err);
    }
  });

  socket.on(SOCKET_EVENTS.GAME_PLAY_AGAIN, async (payload = {}, ack) => {
    try {
      const room = await gameService.playAgain(
        payload.roomId || payload.roomCode,
        userId
      );
      reply(ack, null, { room });
    } catch (err) {
      reply(ack, err);
    }
  });
};

module.exports = registerGameSockets;
