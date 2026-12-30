const rateLimit = require('express-rate-limit');

const isTestEnv = process.env.NODE_ENV === 'test';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv ? 500 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many authentication attempts. Please try again shortly.',
  },
});

const invitationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isTestEnv ? 500 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many invitations sent. Please wait a moment.',
  },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isTestEnv ? 2000 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: 'Rate limit exceeded. Please slow down.',
  },
});

module.exports = { authLimiter, invitationLimiter, apiLimiter };
