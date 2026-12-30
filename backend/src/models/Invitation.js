const mongoose = require('mongoose');
const { INVITATION_STATUS } = require('../constants/gameConstants');

const invitationSchema = new mongoose.Schema(
  {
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
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    senderUsername: {
      type: String,
      required: true,
    },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipientUsername: {
      type: String,
      required: true,
    },
    invitedPosition: {
      type: Number,
      required: true,
      min: 1,
      max: 3, // Position 3 is assigned as Starter
    },
    status: {
      type: String,
      enum: Object.values(INVITATION_STATUS),
      default: INVITATION_STATUS.PENDING,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

invitationSchema.index({ roomId: 1, recipientId: 1, status: 1 });

module.exports = mongoose.model('Invitation', invitationSchema);
