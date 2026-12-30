import api from './api';

export const gameService = {
  startGame: (roomId) => api.post(`/games/${encodeURIComponent(roomId)}/start`),
  openParchi: (roomId, parchiSlot) =>
    api.post(`/games/${encodeURIComponent(roomId)}/open-parchi`, { parchiSlot }),
  submitGuess: (roomId, targetUserId) =>
    api.post(`/games/${encodeURIComponent(roomId)}/guess`, { targetUserId }),
  getResult: (roomId) => api.get(`/games/${encodeURIComponent(roomId)}/result`),
  playAgain: (roomId) =>
    api.post(`/games/${encodeURIComponent(roomId)}/play-again`),
};
