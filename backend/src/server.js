const http = require('http');
const createApp = require('./app');
const { env, validateEnv } = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const initializeSocket = require('./sockets/socketHandler');
const User = require('./models/User');
const logger = require('./utils/logger');

const startServer = async () => {
  try {
    validateEnv();
    await connectDatabase(env.MONGODB_URI);

    // Reset stale online flags after server restart
    await User.updateMany({ isOnline: true }, { $set: { isOnline: false } });

    const app = createApp();
    const httpServer = http.createServer(app);
    initializeSocket(httpServer);

    httpServer.listen(env.PORT, () => {
      logger.info(
        `Chor-Sipahi server running on port ${env.PORT} (${env.NODE_ENV})`
      );
      logger.info(`Allowed client origins: ${env.CLIENT_URLS.join(', ')}`);
    });

    const shutdown = async (signal) => {
      logger.info(`${signal} received. Closing server gracefully...`);
      httpServer.close(async () => {
        await disconnectDatabase();
        logger.info('Server closed.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    logger.error('Failed to start Chor-Sipahi server:', err.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
