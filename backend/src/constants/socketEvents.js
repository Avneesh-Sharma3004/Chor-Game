const SOCKET_EVENTS = Object.freeze({
  // Connection & Presence
  USER_ONLINE: 'user:online',
  USER_OFFLINE: 'user:offline',
  SOCKET_ERROR: 'socket:error',

  // Invitations
  INVITATION_SEND: 'invitation:send',
  INVITATION_RECEIVED: 'invitation:received',
  INVITATION_ACCEPT: 'invitation:accept',
  INVITATION_REJECT: 'invitation:reject',
  INVITATION_EXPIRED: 'invitation:expired',
  INVITATION_UPDATED: 'invitation:updated',

  // Rooms
  ROOM_CREATE: 'room:create',
  ROOM_JOIN: 'room:join',
  ROOM_LEAVE: 'room:leave',
  ROOM_CANCEL: 'room:cancel',
  ROOM_CANCELLED: 'room:cancelled',
  ROOM_UPDATED: 'room:updated',
  ROOM_PLAYER_JOINED: 'room:playerJoined',
  ROOM_PLAYER_LEFT: 'room:playerLeft',
  ROOM_READY: 'room:ready',
  ROOM_SYNC: 'room:sync',

  // Game
  GAME_START: 'game:start',
  GAME_STARTED: 'game:started',
  GAME_PARCHI_OPEN: 'game:parchi:open',
  GAME_PARCHI_REVEALED: 'game:parchi:revealed',
  GAME_GUESS_PHASE: 'game:guessPhase',
  GAME_GUESS: 'game:guess',
  GAME_RESULT: 'game:result',
  GAME_PLAY_AGAIN: 'game:playAgain',
  GAME_STATE: 'game:state',
});

module.exports = SOCKET_EVENTS;
