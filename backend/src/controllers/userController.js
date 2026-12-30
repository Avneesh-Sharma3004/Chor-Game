const userService = require('../services/userService');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const searchUsers = asyncHandler(async (req, res) => {
  const query = req.query.q || req.query.username || '';
  const users = await userService.searchUsers(query, req.userId);
  return sendSuccess(res, 200, 'Users fetched.', { users });
});

const getOnlineUsers = asyncHandler(async (req, res) => {
  const users = await userService.getOnlineUsers(req.userId);
  return sendSuccess(res, 200, 'Online users fetched.', { users });
});

const getProfile = asyncHandler(async (req, res) => {
  const profile = await userService.getUserProfile(req.params.id);
  return sendSuccess(res, 200, 'Profile fetched.', profile);
});

module.exports = { searchUsers, getOnlineUsers, getProfile };
