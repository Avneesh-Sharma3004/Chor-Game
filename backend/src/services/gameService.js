const Room = require('../models/Room');
const {
  ROLE_LIST,
  ROLES,
  ROOM_STATUS,
  GAME_PHASE,
  GAME_RULES,
} = require('../constants/gameConstants');
const SOCKET_EVENTS = require('../constants/socketEvents');
const { secureShuffle } = require('../utils/cryptoRandom');
const { generateRoundKey } = require('../utils/codeGenerator');
const { serializeRoomForUser } = require('../utils/sanitizeRoom');
const ApiError = require('../utils/ApiError');
const { findRoomByIdOrCode } = require('./roomService');
const {
  buildRoundResult,
  persistRoundHistoryAndStats,
} = require('./scoringService');
const socketRegistry = require('./socketRegistry');
const logger = require('../utils/logger');

// Active 30-second guess countdown timers keyed by roomId
const guessTimers = new Map();

const clearRoomTimer = (roomId) => {
  const key = roomId.toString();
  const handle = guessTimers.get(key);
  if (handle) {
    clearTimeout(handle);
    guessTimers.delete(key);
  }
};

const scheduleGuessTimeout = (roomId, roundKey, deadlineMs) => {
  const key = roomId.toString();
  clearRoomTimer(key);

  const delay = Math.max(deadlineMs - Date.now(), 50);
  const timer = setTimeout(async () => {
    guessTimers.delete(key);
    try {
      await finalizeRound({
        roomId,
        expectedRoundKey: roundKey,
        guessedUserId: null,
        isTimeout: true,
      });
    } catch (err) {
      logger.error('Failed to finalize timed-out guess:', err.message);
    }
  }, delay);

  if (timer.unref) timer.unref();
  guessTimers.set(key, timer);
};

/**
 * Atomic round finalization used by both Mantri guess and 30s timeout.
 * Guarantees scoring and history write happen AT MOST ONCE.
 */
const finalizeRound = async ({
  roomId,
  expectedRoundKey,
  guessedUserId,
  isTimeout = false,
}) => {
  const room = await Room.findOne({
    _id: roomId,
    currentRoundKey: expectedRoundKey,
    phase: GAME_PHASE.GUESSING,
    guessSubmitted: false,
  });

  if (!room) return null;

  const resultData = buildRoundResult(room, guessedUserId, isTimeout);

  // Atomically claim transition GUESSING -> RESULT so duplicate guesses/timeouts cannot race
  const claimed = await Room.findOneAndUpdate(
    {
      _id: room._id,
      currentRoundKey: expectedRoundKey,
      phase: GAME_PHASE.GUESSING,
      guessSubmitted: false,
      scored: false,
    },
    {
      $set: {
        phase: GAME_PHASE.RESULT,
        status: ROOM_STATUS.FINISHED,
        guessSubmitted: true,
        scored: true,
        guessDeadline: null,
        lastResult: resultData,
        lastActivityAt: new Date(),
      },
    },
    { new: true }
  );

  if (!claimed) return null;

  clearRoomTimer(claimed._id);

  // Apply roundPoints, roundWon, and sessionScore on each player document
  for (const player of claimed.players) {
    const r = resultData.results.find(
      (item) => item.userId === player.userId.toString()
    );
    if (r) {
      player.roundPoints = r.points;
      player.roundWon = r.won;
      player.sessionScore = r.sessionScore;
      player.wantsPlayAgain = false;
    }
  }
  await claimed.save();

  // Persist history & update user stats (guarded by unique roundKey)
  await persistRoundHistoryAndStats(claimed, resultData);

  // Emit final result to all 4 players (all roles are now legitimately revealed)
  socketRegistry.emitToRoomPlayersPersonalized(
    claimed,
    SOCKET_EVENTS.GAME_RESULT,
    serializeRoomForUser
  );
  socketRegistry.emitToRoomPlayersPersonalized(
    claimed,
    SOCKET_EVENTS.ROOM_UPDATED,
    serializeRoomForUser
  );

  return claimed;
};

const startGame = async (roomIdOrCode, userId) => {
  const room = await findRoomByIdOrCode(roomIdOrCode);
  if (!room) throw new ApiError(404, 'Room not found.');

  if (room.status === ROOM_STATUS.CANCELLED) {
    throw new ApiError(410, 'This room has been cancelled.');
  }

  const requester = room.players.find(
    (p) => p.userId.toString() === userId.toString()
  );
  if (!requester) {
    throw new ApiError(403, 'You are not a member of this room.');
  }

  if (room.players.length !== GAME_RULES.MAX_PLAYERS) {
    throw new ApiError(
      409,
      `Need exactly 4 players to start the game (currently ${room.players.length}/4).`
    );
  }

  // Enforce the exact 3rd-invited-player starter rule!
  if (!room.starterId || room.starterId.toString() !== userId.toString()) {
    const starter = room.players.find((p) => p.isStarter);
    const starterName = starter ? starter.username : 'the 3rd invited player';
    throw new ApiError(
      403,
      `Only ${starterName} (position #3 starter) can start the game.`
    );
  }

  if (room.phase !== GAME_PHASE.LOBBY) {
    throw new ApiError(409, 'A game round is already in progress.');
  }

  // Secure Fisher-Yates shuffle on backend using crypto.randomInt
  const shuffledRoles = secureShuffle(ROLE_LIST);
  const nextRoundNumber = (room.roundNumber || 0) + 1;
  const roundKey = generateRoundKey(room.roomCode, nextRoundNumber);

  // Assign each player exactly one unique role
  let mantriId = null;
  room.players.forEach((player, idx) => {
    const assignedRole = shuffledRoles[idx];
    player.role = assignedRole;
    player.hasOpenedParchi = false;
    player.parchiSlot = null;
    player.roundPoints = 0;
    player.roundWon = null;
    player.wantsPlayAgain = false;
    if (assignedRole === ROLES.MANTRI) {
      mantriId = player.userId;
    }
  });

  room.status = ROOM_STATUS.IN_GAME;
  room.phase = GAME_PHASE.PARCHI_SELECTION;
  room.roundNumber = nextRoundNumber;
  room.currentRoundKey = roundKey;
  room.mantriId = mantriId;
  room.guessDeadline = null;
  room.guessSubmitted = false;
  room.scored = false;
  room.lastResult = null;
  room.lastActivityAt = new Date();

  await room.save();

  // Personalized payload: NO secret roles leaked to anyone yet
  socketRegistry.emitToRoomPlayersPersonalized(
    room,
    SOCKET_EVENTS.GAME_STARTED,
    serializeRoomForUser
  );
  socketRegistry.emitToRoomPlayersPersonalized(
    room,
    SOCKET_EVENTS.ROOM_UPDATED,
    serializeRoomForUser
  );

  return serializeRoomForUser(room, userId);
};

const openParchi = async (roomIdOrCode, userId, parchiSlot = null) => {
  const room = await findRoomByIdOrCode(roomIdOrCode);
  if (!room) throw new ApiError(404, 'Room not found.');

  if (room.phase !== GAME_PHASE.PARCHI_SELECTION) {
    throw new ApiError(409, 'Parchi selection phase is not active.');
  }

  const player = room.players.find(
    (p) => p.userId.toString() === userId.toString()
  );
  if (!player) {
    throw new ApiError(403, 'You are not a member of this room.');
  }

  if (player.hasOpenedParchi) {
    throw new ApiError(409, 'You have already opened your parchi and cannot change it.');
  }

  // Choose card slot 0..3 if provided; ensure unique slot per player
  const takenSlots = new Set(
    room.players
      .filter((p) => p.hasOpenedParchi && p.parchiSlot !== null)
      .map((p) => p.parchiSlot)
  );

  let chosenSlot = parchiSlot;
  if (
    chosenSlot !== null &&
    chosenSlot !== undefined &&
    Number.isInteger(Number(chosenSlot))
  ) {
    chosenSlot = Number(chosenSlot);
    if (chosenSlot < 0 || chosenSlot > 3) {
      throw new ApiError(400, 'Parchi slot must be between 0 and 3.');
    }
    if (takenSlots.has(chosenSlot)) {
      throw new ApiError(409, 'That parchi card has already been picked.');
    }
  } else {
    chosenSlot = [0, 1, 2, 3].find((s) => !takenSlots.has(s));
  }

  player.hasOpenedParchi = true;
  player.parchiSlot = chosenSlot;
  room.lastActivityAt = new Date();
  await room.save();

  // Notify room WITHOUT revealing the player's secret role
  socketRegistry.emitToRoom(room._id, SOCKET_EVENTS.GAME_PARCHI_REVEALED, {
    roomId: room._id.toString(),
    roomCode: room.roomCode,
    userId: player.userId.toString(),
    username: player.username,
    parchiSlot: chosenSlot,
    openedCount: room.players.filter((p) => p.hasOpenedParchi).length,
  });

  // Check if all 4 players have now opened their parchis -> transition to GUESSING
  const allOpened = room.players.every((p) => p.hasOpenedParchi);
  if (allOpened) {
    const deadlineDate = new Date(Date.now() + GAME_RULES.GUESS_TIMER_MS);
    const transitioned = await Room.findOneAndUpdate(
      {
        _id: room._id,
        currentRoundKey: room.currentRoundKey,
        phase: GAME_PHASE.PARCHI_SELECTION,
      },
      {
        $set: {
          phase: GAME_PHASE.GUESSING,
          guessDeadline: deadlineDate,
          lastActivityAt: new Date(),
        },
      },
      { new: true }
    );

    if (transitioned) {
      scheduleGuessTimeout(
        transitioned._id,
        transitioned.currentRoundKey,
        deadlineDate.getTime()
      );
      socketRegistry.emitToRoomPlayersPersonalized(
        transitioned,
        SOCKET_EVENTS.GAME_GUESS_PHASE,
        serializeRoomForUser
      );
      socketRegistry.emitToRoomPlayersPersonalized(
        transitioned,
        SOCKET_EVENTS.ROOM_UPDATED,
        serializeRoomForUser
      );
      return serializeRoomForUser(transitioned, userId);
    }
  }

  socketRegistry.emitToRoomPlayersPersonalized(
    room,
    SOCKET_EVENTS.ROOM_UPDATED,
    serializeRoomForUser
  );

  return serializeRoomForUser(room, userId);
};

const submitGuess = async (roomIdOrCode, userId, targetUserId) => {
  const room = await findRoomByIdOrCode(roomIdOrCode);
  if (!room) throw new ApiError(404, 'Room not found.');

  if (room.phase !== GAME_PHASE.GUESSING) {
    throw new ApiError(409, 'It is not the guessing phase right now.');
  }

  if (room.guessSubmitted) {
    throw new ApiError(409, 'A guess has already been submitted for this round.');
  }

  if (!room.mantriId || room.mantriId.toString() !== userId.toString()) {
    throw new ApiError(403, 'Only the Mantri can submit a guess.');
  }

  if (!targetUserId) {
    throw new ApiError(400, 'Please select a player to accuse as Chor.');
  }

  if (targetUserId.toString() === userId.toString()) {
    throw new ApiError(400, 'The Mantri cannot select themselves.');
  }

  const targetPlayer = room.players.find(
    (p) => p.userId.toString() === targetUserId.toString()
  );
  if (!targetPlayer) {
    throw new ApiError(404, 'Selected player is not in this room.');
  }

  if (
    room.guessDeadline &&
    Date.now() > new Date(room.guessDeadline).getTime() + 1500
  ) {
    await finalizeRound({
      roomId: room._id,
      expectedRoundKey: room.currentRoundKey,
      guessedUserId: null,
      isTimeout: true,
    });
    throw new ApiError(409, 'Time ran out! The guess window has closed.');
  }

  const finalized = await finalizeRound({
    roomId: room._id,
    expectedRoundKey: room.currentRoundKey,
    guessedUserId: targetPlayer.userId,
    isTimeout: false,
  });

  if (!finalized) {
    throw new ApiError(409, 'Guess could not be recorded (already submitted or expired).');
  }

  return serializeRoomForUser(finalized, userId);
};

const getResult = async (roomIdOrCode, userId) => {
  const room = await findRoomByIdOrCode(roomIdOrCode);
  if (!room) throw new ApiError(404, 'Room not found.');

  const isMember = room.players.some(
    (p) => p.userId.toString() === userId.toString()
  );
  if (!isMember) {
    throw new ApiError(403, 'You are not a member of this room.');
  }

  if (room.phase !== GAME_PHASE.RESULT || !room.lastResult) {
    throw new ApiError(409, 'Round result is not available yet.');
  }

  return serializeRoomForUser(room, userId);
};

const playAgain = async (roomIdOrCode, userId) => {
  const room = await findRoomByIdOrCode(roomIdOrCode);
  if (!room) throw new ApiError(404, 'Room not found.');

  const player = room.players.find(
    (p) => p.userId.toString() === userId.toString()
  );
  if (!player) {
    throw new ApiError(403, 'You are not a member of this room.');
  }

  if (room.status === ROOM_STATUS.CANCELLED) {
    throw new ApiError(410, 'This room has been cancelled.');
  }

  if (room.phase === GAME_PHASE.LOBBY) {
    return serializeRoomForUser(room, userId);
  }

  if (room.phase !== GAME_PHASE.RESULT) {
    throw new ApiError(409, 'Cannot start a new round while the current round is active.');
  }

  // Return room to LOBBY preserving positions, host, starterId, and cumulative sessionScore
  room.status = ROOM_STATUS.WAITING;
  room.phase = GAME_PHASE.LOBBY;
  room.mantriId = null;
  room.guessDeadline = null;
  room.guessSubmitted = false;
  room.scored = false;
  room.players.forEach((p) => {
    p.role = null;
    p.hasOpenedParchi = false;
    p.parchiSlot = null;
    p.roundPoints = 0;
    p.roundWon = null;
    p.isReady = true;
    p.wantsPlayAgain = p.userId.toString() === userId.toString();
  });
  room.lastActivityAt = new Date();
  await room.save();

  socketRegistry.emitToRoomPlayersPersonalized(
    room,
    SOCKET_EVENTS.GAME_PLAY_AGAIN,
    serializeRoomForUser
  );
  socketRegistry.emitToRoomPlayersPersonalized(
    room,
    SOCKET_EVENTS.ROOM_UPDATED,
    serializeRoomForUser
  );

  return serializeRoomForUser(room, userId);
};

module.exports = {
  startGame,
  openParchi,
  submitGuess,
  getResult,
  playAgain,
  clearRoomTimer,
  finalizeRound,
};
