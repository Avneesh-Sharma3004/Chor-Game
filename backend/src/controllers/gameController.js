const gameService = require('../services/gameService');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const startGame = asyncHandler(async (req, res) => {
  const room = await gameService.startGame(req.params.roomId, req.userId);
  return sendSuccess(res, 200, 'Game started! Pick your parchi.', { room });
});

const openParchi = asyncHandler(async (req, res) => {
  const room = await gameService.openParchi(
    req.params.roomId,
    req.userId,
    req.body.parchiSlot
  );
  return sendSuccess(res, 200, 'Parchi opened.', {
    room,
    myRole: room.myRole,
  });
});

const submitGuess = asyncHandler(async (req, res) => {
  const targetUserId = req.body.targetUserId || req.body.guessedUserId;
  const room = await gameService.submitGuess(
    req.params.roomId,
    req.userId,
    targetUserId
  );
  return sendSuccess(res, 200, 'Guess submitted.', { room });
});

const getResult = asyncHandler(async (req, res) => {
  const room = await gameService.getResult(req.params.roomId, req.userId);
  return sendSuccess(res, 200, 'Game result fetched.', {
    room,
    result: room.lastResult,
  });
});

const playAgain = asyncHandler(async (req, res) => {
  const room = await gameService.playAgain(req.params.roomId, req.userId);
  return sendSuccess(res, 200, 'Room reset for the next round.', { room });
});

module.exports = {
  startGame,
  openParchi,
  submitGuess,
  getResult,
  playAgain,
};
