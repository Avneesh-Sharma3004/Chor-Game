const authService = require('../services/authService');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const result = await authService.register({ username, password });
  return sendSuccess(res, 201, 'Account created successfully.', result);
});

const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const result = await authService.login({ username, password });
  return sendSuccess(res, 200, 'Logged in successfully.', result);
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.userId);
  return sendSuccess(res, 200, 'Current user fetched.', { user });
});

module.exports = { register, login, getMe };
