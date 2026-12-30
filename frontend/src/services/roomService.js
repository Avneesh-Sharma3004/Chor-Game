import api from './api';

export const roomService = {
  createRoom: (payload = {}) => api.post('/rooms', payload),
  joinRoom: (payload) => api.post('/rooms/join', payload),
  getRoom: (roomId) => api.get(`/rooms/${encodeURIComponent(roomId)}`),
  getMyActiveRoom: () => api.get('/rooms/my/active'),
  leaveRoom: (roomId) => api.post(`/rooms/${encodeURIComponent(roomId)}/leave`),
  cancelRoom: (roomId, reason) =>
    api.post(`/rooms/${encodeURIComponent(roomId)}/cancel`, { reason }),
  toggleReady: (roomId, isReady) =>
    api.post(`/rooms/${encodeURIComponent(roomId)}/ready`, { isReady }),
};
