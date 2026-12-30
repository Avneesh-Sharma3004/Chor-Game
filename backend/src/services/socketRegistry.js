/**
 * Tracks online users with multiple tabs/sockets cleanly.
 * Also holds reference to the Socket.IO server instance for emitting from REST services.
 */
class SocketRegistry {
  constructor() {
    this.io = null;
    this.userSockets = new Map(); // userId -> Set<socketId>
  }

  setIO(io) {
    this.io = io;
  }

  getIO() {
    return this.io;
  }

  addSocket(userId, socketId) {
    const id = userId.toString();
    if (!this.userSockets.has(id)) {
      this.userSockets.set(id, new Set());
    }
    const set = this.userSockets.get(id);
    const wasOffline = set.size === 0;
    set.add(socketId);
    return wasOffline;
  }

  removeSocket(userId, socketId) {
    const id = userId.toString();
    const set = this.userSockets.get(id);
    if (!set) return false;
    set.delete(socketId);
    if (set.size === 0) {
      this.userSockets.delete(id);
      return true; // user went completely offline
    }
    return false;
  }

  isUserOnline(userId) {
    const set = this.userSockets.get(userId.toString());
    return Boolean(set && set.size > 0);
  }

  getSocketIds(userId) {
    const set = this.userSockets.get(userId.toString());
    return set ? Array.from(set) : [];
  }

  getOnlineUserIds() {
    return Array.from(this.userSockets.keys());
  }

  emitToUser(userId, event, payload) {
    if (!this.io) return;
    this.io.to(`user:${userId.toString()}`).emit(event, payload);
  }

  emitToRoom(roomId, event, payload) {
    if (!this.io) return;
    this.io.to(`room:${roomId.toString()}`).emit(event, payload);
  }

  emitToRoomPlayersPersonalized(room, event, serializer) {
    if (!this.io) return;
    for (const player of room.players || []) {
      const uid = player.userId.toString();
      this.io.to(`user:${uid}`).emit(event, serializer(room, uid));
    }
  }

  async joinUserSocketsToRoom(userId, roomId) {
    if (!this.io) return;
    const roomChannel = `room:${roomId.toString()}`;
    const socketIds = this.getSocketIds(userId);
    for (const sid of socketIds) {
      const s = this.io.sockets.sockets.get(sid);
      if (s) s.join(roomChannel);
    }
  }

  async leaveUserSocketsFromRoom(userId, roomId) {
    if (!this.io) return;
    const roomChannel = `room:${roomId.toString()}`;
    const socketIds = this.getSocketIds(userId);
    for (const sid of socketIds) {
      const s = this.io.sockets.sockets.get(sid);
      if (s) s.leave(roomChannel);
    }
  }
}

module.exports = new SocketRegistry();
