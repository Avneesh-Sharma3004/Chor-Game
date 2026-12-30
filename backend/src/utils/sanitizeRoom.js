const { GAME_PHASE } = require('../constants/gameConstants');

/**
 * Sanitizes a Room document specifically for one viewing user.
 * SECURITY GUARANTEE: Never leaks another player's role before GAME_PHASE.RESULT.
 * Never leaks even the viewer's own role until they have opened their parchi.
 */
const serializeRoomForUser = (room, viewerId) => {
  const viewer = viewerId ? viewerId.toString() : null;
  const isResult = room.phase === GAME_PHASE.RESULT;
  const isGuessing = room.phase === GAME_PHASE.GUESSING;

  const sortedPlayers = [...(room.players || [])].sort(
    (a, b) => a.position - b.position
  );

  const players = sortedPlayers.map((p) => {
    const pid = p.userId.toString();
    const isSelf = viewer && pid === viewer;
    const isMantriRevealed =
      (isGuessing || isResult) &&
      room.mantriId &&
      room.mantriId.toString() === pid;

    let visibleRole = null;
    if (isResult) {
      visibleRole = p.role;
    } else if (isSelf && p.hasOpenedParchi) {
      visibleRole = p.role;
    } else if (isMantriRevealed) {
      visibleRole = 'Mantri';
    }

    return {
      userId: pid,
      username: p.username,
      avatarColor: p.avatarColor,
      position: p.position,
      isHost: p.isHost,
      isStarter: p.isStarter,
      isReady: p.isReady,
      isConnected: p.isConnected,
      sessionScore: p.sessionScore || 0,
      hasOpenedParchi: Boolean(p.hasOpenedParchi),
      parchiSlot: p.parchiSlot !== undefined ? p.parchiSlot : null,
      wantsPlayAgain: Boolean(p.wantsPlayAgain),
      role: visibleRole,
      roundPoints: isResult ? p.roundPoints : null,
      roundWon: isResult ? p.roundWon : null,
      isSelf,
    };
  });

  const starterPlayer = sortedPlayers.find((p) => p.isStarter);
  const mantriPlayer = room.mantriId
    ? sortedPlayers.find((p) => p.userId.toString() === room.mantriId.toString())
    : null;

  const openedCount = sortedPlayers.filter((p) => p.hasOpenedParchi).length;
  const selfPlayer = players.find((p) => p.isSelf) || null;

  return {
    id: room._id.toString(),
    _id: room._id.toString(),
    roomCode: room.roomCode,
    name: room.name,
    hostId: room.hostId.toString(),
    starterId: room.starterId ? room.starterId.toString() : null,
    starterUsername: starterPlayer ? starterPlayer.username : null,
    starterConnected: starterPlayer ? starterPlayer.isConnected : false,
    status: room.status,
    phase: room.phase,
    roundNumber: room.roundNumber || 0,
    currentRoundKey: room.currentRoundKey,
    playerCount: players.length,
    maxPlayers: 4,
    isFull: players.length === 4,
    openedCount,
    canStart:
      players.length === 4 &&
      room.phase === GAME_PHASE.LOBBY &&
      Boolean(room.starterId) &&
      viewer === room.starterId.toString(),
    mantriId:
      (isGuessing || isResult) && room.mantriId
        ? room.mantriId.toString()
        : null,
    mantriUsername:
      (isGuessing || isResult) && mantriPlayer ? mantriPlayer.username : null,
    guessDeadline:
      isGuessing && room.guessDeadline
        ? new Date(room.guessDeadline).toISOString()
        : null,
    serverTime: new Date().toISOString(),
    guessSubmitted: Boolean(room.guessSubmitted),
    myRole: selfPlayer && selfPlayer.hasOpenedParchi ? selfPlayer.role : null,
    myHasOpenedParchi: selfPlayer ? selfPlayer.hasOpenedParchi : false,
    players,
    lastResult: isResult ? room.lastResult : null,
    cancelledReason: room.cancelledReason || null,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
};

module.exports = { serializeRoomForUser };
