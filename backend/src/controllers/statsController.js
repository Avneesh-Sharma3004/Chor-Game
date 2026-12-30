const userService = require('../services/userService');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getMyStats = asyncHandler(async (req, res) => {
  const stats = await userService.getUserStats(req.userId);
  return sendSuccess(res, 200, 'Statistics fetched.', stats);
});

const getLeaderboard = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit || '50', 10);
  const leaderboard = await userService.getLeaderboard(limit);
  return sendSuccess(res, 200, 'Leaderboard fetched.', { leaderboard });
});

const getHistory = asyncHandler(async (req, res) => {
  const data = await userService.getGameHistory(req.userId, {
    page: req.query.page,
    limit: req.query.limit,
  });
  return sendSuccess(res, 200, 'Game history fetched.', data);
});

module.exports = { getMyStats, getLeaderboard, getHistory };
