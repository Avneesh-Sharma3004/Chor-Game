import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';
import { SOCKET_EVENTS } from '../socket/socketEvents';
import { invitationService } from '../services/invitationService';
import { roomService } from '../services/roomService';
import { notify } from '../components/common/Toast';
import { gamePath, lobbyPath, resultPath, ROUTES } from '../constants/routes';

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const { socket, connected } = useSocket();
  const { isAuthenticated, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [currentRoom, setCurrentRoom] = useState(null);
  const [incomingInvitations, setIncomingInvitations] = useState([]);
  const [sentInvitations, setSentInvitations] = useState([]);
  const [onlineVersion, setOnlineVersion] = useState(0);

  const loadInvitations = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await invitationService.getInvitations();
      setIncomingInvitations(res.data.incoming || []);
      setSentInvitations(res.data.sent || []);
    } catch {
      // Ignore transient failures
    }
  }, [isAuthenticated]);

  const loadActiveRoom = useCallback(async () => {
    if (!isAuthenticated) return null;
    try {
      const res = await roomService.getMyActiveRoom();
      setCurrentRoom(res.data.room || null);
      return res.data.room || null;
    } catch {
      return null;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      loadInvitations();
      loadActiveRoom();
    } else {
      setCurrentRoom(null);
      setIncomingInvitations([]);
      setSentInvitations([]);
    }
  }, [isAuthenticated, loadInvitations, loadActiveRoom]);

  // Periodically prune expired invitations locally
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setIncomingInvitations((prev) =>
        prev.filter((inv) => new Date(inv.expiresAt).getTime() > now)
      );
      setSentInvitations((prev) =>
        prev.filter((inv) => new Date(inv.expiresAt).getTime() > now)
      );
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Re-sync room state whenever socket reconnects
  useEffect(() => {
    if (connected && currentRoom?.id && socket) {
      socket.emit(SOCKET_EVENTS.ROOM_SYNC, { roomId: currentRoom.id }, (res) => {
        if (res?.success && res.room) {
          setCurrentRoom(res.room);
        }
      });
    }
  }, [connected, socket, currentRoom?.id]);

  // Real-time event subscriptions
  useEffect(() => {
    if (!socket) return undefined;

    const onUserPresence = () => setOnlineVersion((v) => v + 1);

    const onInvitationReceived = (inv) => {
      setIncomingInvitations((prev) => {
        if (prev.some((i) => i.id === inv.id)) return prev;
        return [inv, ...prev];
      });
      notify.gold(`${inv.senderUsername} invited you to room ${inv.roomCode}!`);
    };

    const onInvitationUpdated = (inv) => {
      if (inv.status !== 'PENDING') {
        setIncomingInvitations((prev) => prev.filter((i) => i.id !== inv.id));
        setSentInvitations((prev) => prev.filter((i) => i.id !== inv.id));
      } else {
        setSentInvitations((prev) => {
          if (prev.some((i) => i.id === inv.id)) return prev;
          return [inv, ...prev];
        });
      }
    };

    const onInvitationExpired = (inv) => {
      setIncomingInvitations((prev) => prev.filter((i) => i.id !== inv.id));
      setSentInvitations((prev) => prev.filter((i) => i.id !== inv.id));
    };

    const onRoomUpdated = (room) => {
      if (!room) return;
      setCurrentRoom(room);
    };

    const onPlayerJoined = (payload) => {
      notify.success(`${payload.player?.username} joined the room!`);
    };

    const onPlayerLeft = (payload) => {
      notify.info(
        `${payload.username} left the room${payload.wasStarter ? ' (Starter slot is now open)' : ''}.`
      );
    };

    const onRoomCancelled = (payload) => {
      setCurrentRoom(null);
      notify.error(payload?.reason || 'The room has been closed.');
      const path = window.location.pathname;
      if (
        path.startsWith('/lobby/') ||
        path.startsWith('/game/') ||
        path.startsWith('/result/')
      ) {
        navigate(ROUTES.HOME);
      }
    };

    const onGameStarted = (room) => {
      setCurrentRoom(room);
      notify.gold(`Round ${room.roundNumber} started! Pick your parchi.`);
      navigate(gamePath(room.id));
    };

    const onGuessPhase = (room) => {
      setCurrentRoom(room);
      notify.info(`All parchis opened! ${room.mantriUsername} is guessing the Chor.`);
    };

    const onGameResult = (room) => {
      setCurrentRoom(room);
      refreshUser();
      navigate(resultPath(room.id));
    };

    const onPlayAgain = (room) => {
      setCurrentRoom(room);
      notify.info('Returned to lobby for the next round!');
      navigate(lobbyPath(room.id));
    };

    socket.on(SOCKET_EVENTS.USER_ONLINE, onUserPresence);
    socket.on(SOCKET_EVENTS.USER_OFFLINE, onUserPresence);
    socket.on(SOCKET_EVENTS.INVITATION_RECEIVED, onInvitationReceived);
    socket.on(SOCKET_EVENTS.INVITATION_UPDATED, onInvitationUpdated);
    socket.on(SOCKET_EVENTS.INVITATION_EXPIRED, onInvitationExpired);
    socket.on(SOCKET_EVENTS.ROOM_UPDATED, onRoomUpdated);
    socket.on(SOCKET_EVENTS.ROOM_PLAYER_JOINED, onPlayerJoined);
    socket.on(SOCKET_EVENTS.ROOM_PLAYER_LEFT, onPlayerLeft);
    socket.on(SOCKET_EVENTS.ROOM_CANCELLED, onRoomCancelled);
    socket.on(SOCKET_EVENTS.GAME_STARTED, onGameStarted);
    socket.on(SOCKET_EVENTS.GAME_GUESS_PHASE, onGuessPhase);
    socket.on(SOCKET_EVENTS.GAME_RESULT, onGameResult);
    socket.on(SOCKET_EVENTS.GAME_PLAY_AGAIN, onPlayAgain);

    return () => {
      socket.off(SOCKET_EVENTS.USER_ONLINE, onUserPresence);
      socket.off(SOCKET_EVENTS.USER_OFFLINE, onUserPresence);
      socket.off(SOCKET_EVENTS.INVITATION_RECEIVED, onInvitationReceived);
      socket.off(SOCKET_EVENTS.INVITATION_UPDATED, onInvitationUpdated);
      socket.off(SOCKET_EVENTS.INVITATION_EXPIRED, onInvitationExpired);
      socket.off(SOCKET_EVENTS.ROOM_UPDATED, onRoomUpdated);
      socket.off(SOCKET_EVENTS.ROOM_PLAYER_JOINED, onPlayerJoined);
      socket.off(SOCKET_EVENTS.ROOM_PLAYER_LEFT, onPlayerLeft);
      socket.off(SOCKET_EVENTS.ROOM_CANCELLED, onRoomCancelled);
      socket.off(SOCKET_EVENTS.GAME_STARTED, onGameStarted);
      socket.off(SOCKET_EVENTS.GAME_GUESS_PHASE, onGuessPhase);
      socket.off(SOCKET_EVENTS.GAME_RESULT, onGameResult);
      socket.off(SOCKET_EVENTS.GAME_PLAY_AGAIN, onPlayAgain);
    };
  }, [socket, navigate, refreshUser]);

  const value = {
    currentRoom,
    setCurrentRoom,
    incomingInvitations,
    setIncomingInvitations,
    sentInvitations,
    onlineVersion,
    loadInvitations,
    loadActiveRoom,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export const useGame = () => {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
};
