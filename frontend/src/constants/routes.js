export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  SEARCH: '/search',
  CREATE_ROOM: '/rooms/create',
  JOIN_ROOM: '/rooms/join',
  LOBBY: '/lobby/:roomId',
  GAME: '/game/:roomId',
  RESULT: '/result/:roomId',
  PROFILE: '/profile',
  PLAYER_PROFILE: '/profile/:id',
  LEADERBOARD: '/leaderboard',
  HISTORY: '/history',
};

export const lobbyPath = (roomId) => `/lobby/${roomId}`;
export const gamePath = (roomId) => `/game/${roomId}`;
export const resultPath = (roomId) => `/result/${roomId}`;
export const playerProfilePath = (id) => `/profile/${id}`;
