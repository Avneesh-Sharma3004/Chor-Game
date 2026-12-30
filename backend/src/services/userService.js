const mongoose = require('mongoose');
const User = require('../models/User');
const GameHistory = require('../models/GameHistory');
const ApiError = require('../utils/ApiError');

const searchUsers = async (query, excludeUserId) => {
  const trimmed = (query || '').trim();
  const filter = {
    _id: { $ne: new mongoose.Types.ObjectId(excludeUserId) },
  };

  if (trimmed) {
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.usernameLower = { $regex: escaped.toLowerCase(), $options: 'i' };
  }

  const users = await User.find(filter)
    .sort({ isOnline: -1, username: 1 })
    .limit(25);

  return users.map((u) => u.toPublicProfile());
};

const getOnlineUsers = async (excludeUserId) => {
  const users = await User.find({
    _id: { $ne: new mongoose.Types.ObjectId(excludeUserId) },
    isOnline: true,
  })
    .sort({ username: 1 })
    .limit(50);

  return users.map((u) => u.toPublicProfile());
};

const getUserProfile = async (idOrCode) => {
  let user = null;
  if (mongoose.Types.ObjectId.isValid(idOrCode)) {
    user = await User.findById(idOrCode);
  }
  if (!user) {
    user = await User.findOne({ userCode: idOrCode.toUpperCase() });
  }
  if (!user) {
    user = await User.findOne({ usernameLower: idOrCode.toLowerCase() });
  }
  if (!user) {
    throw new ApiError(404, 'Player profile not found.');
  }

  const recentGames = await GameHistory.find({ 'players.userId': user._id })
    .sort({ completedAt: -1 })
    .limit(10)
    .lean();

  return {
    user: user.toPublicProfile(),
    recentGames: recentGames.map((game) => formatHistoryEntry(game, user._id.toString())),
  };
};

const formatHistoryEntry = (game, viewerId) => {
  const myEntry = game.players.find(
    (p) => p.userId.toString() === viewerId.toString()
  );
  return {
    id: game._id.toString(),
    roundKey: game.roundKey,
    roomCode: game.roomCode,
    roomName: game.roomName,
    roundNumber: game.roundNumber,
    mantriUsername: game.mantriUsername,
    guessedUsername: game.guessedUsername,
    actualChorUsername: game.actualChorUsername,
    isCorrect: game.isCorrect,
    isTimeout: game.isTimeout,
    winnerSide: game.winnerSide,
    completedAt: game.completedAt,
    myRole: myEntry ? myEntry.role : null,
    myPoints: myEntry ? myEntry.points : 0,
    myWon: myEntry ? myEntry.won : false,
    players: game.players.map((p) => ({
      userId: p.userId.toString(),
      username: p.username,
      avatarColor: p.avatarColor,
      position: p.position,
      role: p.role,
      points: p.points,
      won: p.won,
    })),
  };
};

const getUserStats = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found.');

  const recentGames = await GameHistory.find({ 'players.userId': user._id })
    .sort({ completedAt: -1 })
    .limit(5)
    .lean();

  const rank =
    (await User.countDocuments({
      'stats.totalPoints': { $gt: user.stats.totalPoints },
    })) + 1;

  return {
    user: user.toPublicProfile(),
    rank,
    stats: {
      ...user.stats.toObject(),
      winPercentage: user.winPercentage,
    },
    recentGames: recentGames.map((g) => formatHistoryEntry(g, userId)),
  };
};

const getLeaderboard = async (limit = 50) => {
  const users = await User.find({})
    .sort({ 'stats.totalPoints': -1, 'stats.totalWins': -1, username: 1 })
    .limit(Math.min(limit, 100));

  return users.map((user, index) => ({
    rank: index + 1,
    id: user._id.toString(),
    userCode: user.userCode,
    username: user.username,
    avatarColor: user.avatarColor,
    isOnline: user.isOnline,
    totalGames: user.stats.totalGames,
    totalWins: user.stats.totalWins,
    totalLosses: user.stats.totalLosses,
    totalPoints: user.stats.totalPoints,
    winPercentage: user.winPercentage,
    correctGuesses: user.stats.correctGuesses,
  }));
};

const getGameHistory = async (userId, { page = 1, limit = 20 } = {}) => {
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 50);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const filter = { 'players.userId': new mongoose.Types.ObjectId(userId) };
  const [games, total] = await Promise.all([
    GameHistory.find(filter)
      .sort({ completedAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    GameHistory.countDocuments(filter),
  ]);

  return {
    games: games.map((g) => formatHistoryEntry(g, userId)),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  };
};

module.exports = {
  searchUsers,
  getOnlineUsers,
  getUserProfile,
  getUserStats,
  getLeaderboard,
  getGameHistory,
};
