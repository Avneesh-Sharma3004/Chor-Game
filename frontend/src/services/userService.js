import api from './api';

export const userService = {
  searchUsers: (query = '') =>
    api.get('/users/search', { params: { q: query } }),
  getOnlineUsers: () => api.get('/users/online'),
  getProfile: (id) => api.get(`/users/profile/${encodeURIComponent(id)}`),
};
