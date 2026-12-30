const dotenv = require('dotenv');

dotenv.config();

const parseClientUrls = (raw) => {
  if (!raw) return ['http://localhost:5173'];
  return raw
    .split(',')
    .map((u) => u.trim().replace(/\/$/, ''))
    .filter(Boolean);
};

const env = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || '',
  JWT_SECRET: process.env.JWT_SECRET || '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  CLIENT_URLS: parseClientUrls(process.env.CLIENT_URL),
};

const validateEnv = () => {
  const missing = [];
  if (!env.MONGODB_URI || !env.MONGODB_URI.trim()) {
    missing.push('MONGODB_URI');
  }
  if (!env.JWT_SECRET || !env.JWT_SECRET.trim()) {
    missing.push('JWT_SECRET');
  }
  if (missing.length > 0) {
    const message =
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
      'Please copy backend/.env.example to backend/.env and configure all required values.';
    const error = new Error(message);
    error.code = 'ENV_CONFIG_ERROR';
    throw error;
  }
};

module.exports = { env, validateEnv };
