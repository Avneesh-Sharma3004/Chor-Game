import api from './api';

export const statsService = {
  getMyStats: () => api.get('/stats/me'),
  getLeaderboard: (limit = 50) => api.get('/leaderboard', { params: { limit } }),
  getHistory: (page = 1, limit = 20) =>
    api.get('/history', { params: { page, limit } }),
};
