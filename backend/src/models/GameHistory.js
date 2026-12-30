const mongoose = require('mongoose');
const { ROLE_LIST } = require('../constants/gameConstants');

const gameHistoryPlayerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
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
    },
    role: {
      type: String,
      enum: ROLE_LIST,
      required: true,
    },
    points: {
      type: Number,
      required: true,
    },
    won: {
      type: Boolean,
      required: true,
    },
  },
  { _id: false }
);

const gameHistorySchema = new mongoose.Schema(
  {
    roundKey: {
      type: String,
      required: true,
      unique: true, // Prevents duplicate scoring/history entries
      index: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      index: true,
    },
    roomCode: {
      type: String,
      required: true,
    },
    roomName: {
      type: String,
      default: 'Royal Court',
    },
    roundNumber: {
      type: Number,
      required: true,
    },
    mantriId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mantriUsername: String,
    guessedUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    guessedUsername: {
      type: String,
      default: null,
    },
    actualChorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actualChorUsername: String,
    isCorrect: {
      type: Boolean,
      required: true,
    },
    isTimeout: {
      type: Boolean,
      default: false,
    },
    winnerSide: {
      type: String,
      enum: ['MANTRI', 'CHOR'],
      required: true,
    },
    players: {
      type: [gameHistoryPlayerSchema],
      required: true,
      validate: [(arr) => arr.length === 4, 'A game must contain exactly 4 players'],
    },
    completedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('GameHistory', gameHistorySchema);
