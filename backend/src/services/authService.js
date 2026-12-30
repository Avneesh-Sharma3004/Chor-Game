const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { env } = require('../config/env');
const ApiError = require('../utils/ApiError');

const AVATAR_COLORS = [
  '#7C5CFC',
  '#00C2FF',
  '#F5C451',
  '#22C55E',
  '#EC4899',
  '#F97316',
  '#14B8A6',
  '#6366F1',
];

const pickAvatarColor = (username) => {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const signToken = (userId) => {
  return jwt.sign({ id: userId.toString() }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN || '7d',
  });
};

const register = async ({ username, password }) => {
  const cleanUsername = username.trim();
  const existing = await User.findOne({
    usernameLower: cleanUsername.toLowerCase(),
  });

  if (existing) {
    throw new ApiError(409, 'Username is already taken. Please choose another one.');
  }

  const user = await User.create({
    username: cleanUsername,
    usernameLower: cleanUsername.toLowerCase(),
    password,
    avatarColor: pickAvatarColor(cleanUsername),
  });

  const token = signToken(user._id);
  return {
    token,
    user: user.toPublicProfile(),
  };
};

const login = async ({ username, password }) => {
  const cleanUsername = username.trim();
  const user = await User.findOne({
    usernameLower: cleanUsername.toLowerCase(),
  }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid username or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid username or password.');
  }

  const token = signToken(user._id);
  return {
    token,
    user: user.toPublicProfile(),
  };
};

const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return user.toPublicProfile();
};

module.exports = {
  signToken,
  register,
  login,
  getCurrentUser,
};
