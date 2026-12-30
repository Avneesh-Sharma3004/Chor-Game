const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { generateUserCode } = require('../utils/codeGenerator');

const userSchema = new mongoose.Schema(
  {
    userCode: {
      type: String,
      unique: true,
      index: true,
      default: generateUserCode,
    },
    username: {
      type: String,
      required: [true, 'Username is required'],
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [20, 'Username cannot exceed 20 characters'],
      match: [
        /^[a-zA-Z0-9_]+$/,
        'Username may only contain letters, numbers, and underscores',
      ],
    },
    usernameLower: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    avatarColor: {
      type: String,
      default: '#7C5CFC',
    },
    isOnline: {
      type: Boolean,
      default: false,
      index: true,
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    stats: {
      totalGames: { type: Number, default: 0 },
      totalWins: { type: Number, default: 0 },
      totalLosses: { type: Number, default: 0 },
      totalPoints: { type: Number, default: 0 },
      timesRaja: { type: Number, default: 0 },
      timesMantri: { type: Number, default: 0 },
      timesSipahi: { type: Number, default: 0 },
      timesChor: { type: Number, default: 0 },
      correctGuesses: { type: Number, default: 0 },
      incorrectGuesses: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

userSchema.virtual('winPercentage').get(function () {
  const total = this.stats?.totalGames || 0;
  if (total === 0) return 0;
  return Math.round(((this.stats?.totalWins || 0) / total) * 1000) / 10;
});

userSchema.pre('validate', function (next) {
  if (this.username) {
    this.usernameLower = this.username.toLowerCase();
  }
  next();
});

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toPublicProfile = function () {
  return {
    id: this._id.toString(),
    _id: this._id.toString(),
    userCode: this.userCode,
    username: this.username,
    avatarColor: this.avatarColor,
    isOnline: this.isOnline,
    lastSeen: this.lastSeen,
    stats: this.stats,
    winPercentage: this.winPercentage,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
