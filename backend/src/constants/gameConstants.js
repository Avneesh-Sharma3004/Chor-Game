const ROLES = Object.freeze({
  RAJA: 'Raja',
  MANTRI: 'Mantri',
  SIPAHI: 'Sipahi',
  CHOR: 'Chor',
});

const ROLE_LIST = Object.freeze([
  ROLES.RAJA,
  ROLES.MANTRI,
  ROLES.SIPAHI,
  ROLES.CHOR,
]);

const SCORING_CONFIG = Object.freeze({
  [ROLES.RAJA]: 100,
  [ROLES.MANTRI]: {
    correct: 80,
    incorrect: 0,
  },
  [ROLES.SIPAHI]: 50,
  [ROLES.CHOR]: 0,
});

const ROOM_STATUS = Object.freeze({
  WAITING: 'WAITING',
  IN_GAME: 'IN_GAME',
  FINISHED: 'FINISHED',
  CANCELLED: 'CANCELLED',
});

const GAME_PHASE = Object.freeze({
  LOBBY: 'LOBBY',
  PARCHI_SELECTION: 'PARCHI_SELECTION',
  GUESSING: 'GUESSING',
  RESULT: 'RESULT',
});

const INVITATION_STATUS = Object.freeze({
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
});

const GAME_RULES = Object.freeze({
  MAX_PLAYERS: 4,
  STARTER_POSITION: 3, // Position 0 is host; invited positions are 1, 2, 3. Position 3 MUST start.
  INVITATION_TTL_MS: 30 * 1000,
  GUESS_TIMER_MS: 30 * 1000,
});

module.exports = {
  ROLES,
  ROLE_LIST,
  SCORING_CONFIG,
  ROOM_STATUS,
  GAME_PHASE,
  INVITATION_STATUS,
  GAME_RULES,
};
