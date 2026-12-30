const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { env } = require('../config/env');
const socketRegistry = require('../services/socketRegistry');
const roomService = require('../services/roomService');
const SOCKET_EVENTS = require('../constants/socketEvents');
const registerRoomSockets = require('./roomSocket');
const registerInvitationSockets = require('./invitationSocket');
const registerGameSockets = require('./gameSocket');
const logger = require('../utils/logger');

const initializeSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/$/, '');
        if (
          env.CLIENT_URLS.includes('*') ||
          env.CLIENT_URLS.includes(normalized) ||
          (env.NODE_ENV !== 'production' &&
            /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized))
        ) {
          return callback(null, true);
        }
        return callback(new Error('Socket CORS origin denied'));
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
    pingInterval: 20000,
    pingTimeout: 25000,
  });

  socketRegistry.setIO(io);

  // JWT authentication middleware for every Socket.IO connection
  io.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

      if (!rawToken) {
        return next(new Error('Authentication token required.'));
      }

      const decoded = jwt.verify(rawToken, env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) {
        return next(new Error('User not found.'));
      }

      socket.user = user;
      socket.userId = user._id.toString();
      return next();
    } catch (err) {
      return next(new Error('Invalid or expired socket authentication token.'));
    }
  });

  io.on('connection', async (socket) => {
    const user = socket.user;
    const userId = socket.userId;

    // Personal channel for direct events (invitations, personalized room state)
    socket.join(`user:${userId}`);

    const wasOffline = socketRegistry.addSocket(userId, socket.id);
    logger.debug(`Socket connected: ${user.username} (${socket.id})`);

    if (wasOffline) {
      try {
        await User.findByIdAndUpdate(userId, {
          $set: { isOnline: true, lastSeen: new Date() },
        });
        io.emit(SOCKET_EVENTS.USER_ONLINE, {
          userId,
          username: user.username,
          avatarColor: user.avatarColor,
          isOnline: true,
        });
        await roomService.handleUserConnectionChange(userId, true);
      } catch (err) {
        logger.error('Error marking user online:', err.message);
      }
    } else {
      // Secondary browser tab: still make sure it joins active room channel
      try {
        const activeRoom = await roomService.getActiveRoomForUser(userId);
        if (activeRoom) {
          socket.join(`room:${activeRoom.id}`);
          socket.emit(SOCKET_EVENTS.ROOM_UPDATED, activeRoom);
        }
      } catch (err) {
        logger.error('Error syncing secondary tab:', err.message);
      }
    }

    registerRoomSockets(io, socket);
    registerInvitationSockets(io, socket);
    registerGameSockets(io, socket);

    socket.on('disconnect', async () => {
      const wentOffline = socketRegistry.removeSocket(userId, socket.id);
      logger.debug(`Socket disconnected: ${user.username} (${socket.id})`);

      if (wentOffline) {
        try {
          await User.findByIdAndUpdate(userId, {
            $set: { isOnline: false, lastSeen: new Date() },
          });
          io.emit(SOCKET_EVENTS.USER_OFFLINE, {
            userId,
            username: user.username,
            isOnline: false,
            lastSeen: new Date().toISOString(),
          });
          // Mark player disconnected in active rooms WITHOUT transferring starter role
          await roomService.handleUserConnectionChange(userId, false);
        } catch (err) {
          logger.error('Error marking user offline:', err.message);
        }
      }
    });
  });

  return io;
};

module.exports = initializeSocket;
