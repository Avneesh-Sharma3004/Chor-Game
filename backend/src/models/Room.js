const mongoose = require('mongoose');
const {
  ROOM_STATUS,
  GAME_PHASE,
  ROLE_LIST,
} = require('../constants/gameConstants');

const roomPlayerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
    },
    avatarColor: {
      type: String,
      default: '#7C5CFC',
    },
    position: {
      type: Number,
      required: true,
      min: 0,
      max: 3, // 0 = Host, 1 = Invited #1, 2 = Invited #2, 3 = Invited #3 (Starter)
    },
    isHost: {
      type: Boolean,
      default: false,
    },
    isStarter: {
      type: Boolean,
      default: false,
    },
    isReady: {
      type: Boolean,
      default: false,
    },
    isConnected: {
      type: Boolean,
      default: true,
    },
    sessionScore: {
      type: Number,
      default: 0,
    },
    // Secret game fields — NEVER broadcast raw to other players before RESULT phase!
    role: {
      type: String,
      enum: [...ROLE_LIST, null],
      default: null,
    },
    hasOpenedParchi: {
      type: Boolean,
      default: false,
    },
    parchiSlot: {
      type: Number,
      min: 0,
      max: 3,
      default: null,
    },
    roundPoints: {
      type: Number,
      default: 0,
    },
    roundWon: {
      type: Boolean,
      default: null,
    },
    wantsPlayAgain: {
      type: Boolean,
      default: false,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const lastResultSchema = new mongoose.Schema(
  {
    roundKey: String,
    roundNumber: Number,
    mantriId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    mantriUsername: String,
    guessedUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    guessedUsername: { type: String, default: null },
    actualChorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actualChorUsername: String,
    isCorrect: Boolean,
    isTimeout: { type: Boolean, default: false },
    winnerSide: { type: String, enum: ['MANTRI', 'CHOR'] },
    results: [
      {
        userId: String,
        username: String,
        avatarColor: String,
        position: Number,
        role: String,
        points: Number,
        won: Boolean,
        sessionScore: Number,
      },
    ],
    completedAt: Date,
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      trim: true,
      maxlength: 40,
      default: 'Royal Court',
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    starterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: Object.values(ROOM_STATUS),
      default: ROOM_STATUS.WAITING,
      index: true,
    },
    phase: {
      type: String,
      enum: Object.values(GAME_PHASE),
      default: GAME_PHASE.LOBBY,
    },
    players: {
      type: [roomPlayerSchema],
      default: [],
    },
    roundNumber: {
      type: Number,
      default: 0,
    },
    currentRoundKey: {
      type: String,
      default: null,
    },
    mantriId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    guessDeadline: {
      type: Date,
      default: null,
    },
    guessSubmitted: {
      type: Boolean,
      default: false,
    },
    scored: {
      type: Boolean,
      default: false,
    },
    lastResult: {
      type: lastResultSchema,
      default: null,
    },
    cancelledReason: {
      type: String,
      default: null,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

roomSchema.index({ 'players.userId': 1, status: 1 });

module.exports = mongoose.model('Room', roomSchema);
