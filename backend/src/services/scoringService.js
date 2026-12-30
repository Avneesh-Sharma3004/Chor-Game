const User = require('../models/User');
const GameHistory = require('../models/GameHistory');
const { ROLES, SCORING_CONFIG } = require('../constants/gameConstants');

/**
 * Calculates role points from centralized backend SCORING_CONFIG.
 */
const calculatePointsForRole = (role, isMantriCorrect) => {
  switch (role) {
    case ROLES.RAJA:
      return SCORING_CONFIG[ROLES.RAJA];
    case ROLES.MANTRI:
      return isMantriCorrect
        ? SCORING_CONFIG[ROLES.MANTRI].correct
        : SCORING_CONFIG[ROLES.MANTRI].incorrect;
    case ROLES.SIPAHI:
      return SCORING_CONFIG[ROLES.SIPAHI];
    case ROLES.CHOR:
      return SCORING_CONFIG[ROLES.CHOR];
    default:
      return 0;
  }
};

/**
 * Determines win/loss for each role given Mantri's guess outcome.
 * - Correct guess (or Mantri wins): Raja, Mantri, Sipahi win; Chor loses.
 * - Incorrect guess / timeout (Chor escapes): Chor wins; Raja, Mantri, Sipahi lose?
 *   Wait: In the rules prompt, Mantri loses when wrong and Chor wins/escapes, while Raja & Sipahi
 *   still keep their points (100 & 50) on the royal team. Using a clean team split:
 *   - Correct guess -> MANTRI side wins (Raja, Mantri, Sipahi win; Chor loses)
 *   - Incorrect/timeout -> CHOR side wins (Chor wins; Mantri, Raja, Sipahi lose)
 */
const didPlayerWin = (role, isMantriCorrect) => {
  if (isMantriCorrect) {
    return role !== ROLES.CHOR;
  }
  return role === ROLES.CHOR;
};

const buildRoundResult = (room, guessedUserId, isTimeout = false) => {
  const mantriPlayer = room.players.find((p) => p.role === ROLES.MANTRI);
  const chorPlayer = room.players.find((p) => p.role === ROLES.CHOR);
  const guessedPlayer = guessedUserId
    ? room.players.find((p) => p.userId.toString() === guessedUserId.toString())
    : null;

  const isCorrect =
    !isTimeout &&
    Boolean(guessedPlayer) &&
    guessedPlayer.userId.toString() === chorPlayer.userId.toString();

  const winnerSide = isCorrect ? 'MANTRI' : 'CHOR';

  const playerResults = room.players
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((p) => {
      const points = calculatePointsForRole(p.role, isCorrect);
      const won = didPlayerWin(p.role, isCorrect);
      return {
        userId: p.userId.toString(),
        username: p.username,
        avatarColor: p.avatarColor,
        position: p.position,
        role: p.role,
        points,
        won,
        sessionScore: (p.sessionScore || 0) + points,
      };
    });

  return {
    roundKey: room.currentRoundKey,
    roundNumber: room.roundNumber,
    mantriId: mantriPlayer.userId,
    mantriUsername: mantriPlayer.username,
    guessedUserId: guessedPlayer ? guessedPlayer.userId : null,
    guessedUsername: guessedPlayer ? guessedPlayer.username : null,
    actualChorId: chorPlayer.userId,
    actualChorUsername: chorPlayer.username,
    isCorrect,
    isTimeout,
    winnerSide,
    results: playerResults,
    completedAt: new Date(),
  };
};

/**
 * Persists GameHistory (with unique roundKey guard) and increments User stats.
 * Returns false if this roundKey was already persisted (duplicate protection).
 */
const persistRoundHistoryAndStats = async (room, resultData) => {
  try {
    await GameHistory.create({
      roundKey: resultData.roundKey,
      roomId: room._id,
      roomCode: room.roomCode,
      roomName: room.name,
      roundNumber: resultData.roundNumber,
      mantriId: resultData.mantriId,
      mantriUsername: resultData.mantriUsername,
      guessedUserId: resultData.guessedUserId,
      guessedUsername: resultData.guessedUsername,
      actualChorId: resultData.actualChorId,
      actualChorUsername: resultData.actualChorUsername,
      isCorrect: resultData.isCorrect,
      isTimeout: resultData.isTimeout,
      winnerSide: resultData.winnerSide,
      players: resultData.results.map((r) => ({
        userId: r.userId,
        username: r.username,
        avatarColor: r.avatarColor,
        position: r.position,
        role: r.role,
        points: r.points,
        won: r.won,
      })),
      completedAt: resultData.completedAt,
    });
  } catch (err) {
    if (err.code === 11000) {
      return false; // Duplicate scoring prevented by unique roundKey index
    }
    throw err;
  }

  const bulkOps = resultData.results.map((r) => {
    const inc = {
      'stats.totalGames': 1,
      'stats.totalWins': r.won ? 1 : 0,
      'stats.totalLosses': r.won ? 0 : 1,
      'stats.totalPoints': r.points,
    };
    if (r.role === ROLES.RAJA) inc['stats.timesRaja'] = 1;
    if (r.role === ROLES.MANTRI) {
      inc['stats.timesMantri'] = 1;
      inc['stats.correctGuesses'] = resultData.isCorrect ? 1 : 0;
      inc['stats.incorrectGuesses'] = resultData.isCorrect ? 0 : 1;
    }
    if (r.role === ROLES.SIPAHI) inc['stats.timesSipahi'] = 1;
    if (r.role === ROLES.CHOR) inc['stats.timesChor'] = 1;

    return {
      updateOne: {
        filter: { _id: r.userId },
        update: { $inc: inc },
      },
    };
  });

  await User.bulkWrite(bulkOps);
  return true;
};

module.exports = {
  calculatePointsForRole,
  didPlayerWin,
  buildRoundResult,
  persistRoundHistoryAndStats,
  SCORING_CONFIG,
};
