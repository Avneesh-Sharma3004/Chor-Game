const express = require('express');
const mongoose = require('mongoose');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

router.get('/health', (_req, res) => {
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const dbStatus = dbStateMap[mongoose.connection.readyState] || 'unknown';
  return sendSuccess(res, 200, 'Chor-Sipahi API is running', {
    status: 'ok',
    uptime: Math.round(process.uptime()),
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
