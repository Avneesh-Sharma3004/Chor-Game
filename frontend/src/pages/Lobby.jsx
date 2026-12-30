import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Crown,
  LogOut,
  Play,
  Trash2,
  UserPlus,
  Users,
  WifiOff,
} from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Loader from '../components/common/Loader';
import ConfirmDialog from '../components/common/ConfirmDialog';
import RoomCode from '../components/lobby/RoomCode';
import InvitePlayerModal from '../components/lobby/InvitePlayerModal';
import PlayerSlot from '../components/players/PlayerSlot';
import ScoreBoard from '../components/game/ScoreBoard';
import { useAuth } from '../context/AuthContext';
import { useGame } from '../context/GameContext';
import { useSocket } from '../context/SocketContext';
import { roomService } from '../services/roomService';
import { gameService } from '../services/gameService';
import { SOCKET_EVENTS } from '../socket/socketEvents';
import { notify } from '../components/common/Toast';
import { getErrorMessage } from '../utils/formatters';
import { gamePath, resultPath, ROUTES } from '../constants/routes';

export default function Lobby() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();
  const { currentRoom, setCurrentRoom } = useGame();

  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const room = currentRoom?.id === roomId ? currentRoom : null;

  const fetchRoom = useCallback(async () => {
    try {
      const res = await roomService.getRoom(roomId);
      const fetched = res.data.room;
      setCurrentRoom(fetched);

      if (socket) {
        socket.emit(SOCKET_EVENTS.ROOM_SYNC, { roomId: fetched.id });
      }

      if (fetched.phase === 'PARCHI_SELECTION' || fetched.phase === 'GUESSING') {
        navigate(gamePath(fetched.id), { replace: true });
      } else if (fetched.phase === 'RESULT') {
        navigate(resultPath(fetched.id), { replace: true });
      }
    } catch (err) {
      notify.error(getErrorMessage(err, 'Could not load room.'));
      navigate(ROUTES.HOME, { replace: true });
    } finally {
      setLoading(false);
    }
  }, [roomId, setCurrentRoom, socket, navigate]);

  useEffect(() => {
    fetchRoom();
  }, [fetchRoom]);

  // Also react when room transitions phase
  useEffect(() => {
    if (!room) return;
    if (room.phase === 'PARCHI_SELECTION' || room.phase === 'GUESSING') {
      navigate(gamePath(room.id), { replace: true });
    } else if (room.phase === 'RESULT') {
      navigate(resultPath(room.id), { replace: true });
    }
  }, [room, navigate]);

  if (loading || !room) {
    return <Loader message="Entering royal lobby..." />;
  }

  const isHost = room.hostId === user?.id;
  const isStarter = room.starterId === user?.id;
  const hasSessionScores = room.players.some((p) => (p.sessionScore || 0) > 0);
  const starterPlayer = room.players.find((p) => p.isStarter);

  const slots = [0, 1, 2, 3].map((pos) =>
    room.players.find((p) => p.position === pos) || null
  );

  const handleStartGame = async () => {
    setStarting(true);
    try {
      const res = await gameService.startGame(room.id);
      setCurrentRoom(res.data.room);
      navigate(gamePath(room.id));
    } catch (err) {
      notify.error(getErrorMessage(err));
    } finally {
      setStarting(false);
    }
  };

  const handleLeave = async () => {
    setActionBusy(true);
    try {
      await roomService.leaveRoom(room.id);
      setCurrentRoom(null);
      notify.info('You left the room.');
      navigate(ROUTES.HOME);
    } catch (err) {
      notify.error(getErrorMessage(err));
    } finally {
      setActionBusy(false);
      setLeaveConfirm(false);
    }
  };

  const handleCancel = async () => {
    setActionBusy(true);
    try {
      await roomService.cancelRoom(room.id, 'Host cancelled the room.');
      setCurrentRoom(null);
      notify.info('Room cancelled.');
      navigate(ROUTES.HOME);
    } catch (err) {
      notify.error(getErrorMessage(err));
    } finally {
      setActionBusy(false);
      setCancelConfirm(false);
    }
  };

  return (
    <PageContainer
      title={room.name}
      subtitle={`Round ${(room.roundNumber || 0) + 1} • Waiting for 4 players`}
      action={<RoomCode code={room.roomCode} />}
    >
      {/* Status Banner */}
      <div className="glass-panel p-4 sm:p-5 border-gold/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {room.isFull && starterPlayer && !starterPlayer.isConnected ? (
            <WifiOff className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          ) : room.isFull && !starterPlayer ? (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <Crown className="w-5 h-5 text-gold shrink-0 mt-0.5" />
          )}

          <div className="text-sm">
            {room.isFull ? (
              starterPlayer ? (
                starterPlayer.isConnected ? (
                  isStarter ? (
                    <p className="text-gold font-semibold">
                      All 4 players joined! You are the Position #3 Starter — click Start Game to begin!
                    </p>
                  ) : (
                    <p className="text-text">
                      All 4 players are ready! Waiting for{' '}
                      <strong className="text-gold">{starterPlayer.username}</strong>{' '}
                      (Position #3 Starter) to start the game.
                    </p>
                  )
                ) : (
                  <p className="text-red-300">
                    Starter <strong className="text-text">{starterPlayer.username}</strong> disconnected.
                    Start permission is never transferred — waiting for reconnection{isHost ? ' or you may cancel the room.' : '.'}
                  </p>
                )
              ) : (
                <p className="text-amber-300">
                  The starter slot (#3) is currently unassigned. Host can cancel and recreate if needed.
                </p>
              )
            ) : (
              <p className="text-muted">
                Need <strong className="text-text">{4 - room.playerCount}</strong> more player
                {4 - room.playerCount === 1 ? '' : 's'} to begin. Share the room code or send direct invitations!
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge variant={room.isFull ? 'success' : 'secondary'} icon={Users}>
            {room.playerCount}/4 Players
          </Badge>
        </div>
      </div>

      {/* 4 Player Slots */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {slots.map((player, pos) => (
          <PlayerSlot
            key={pos}
            position={pos}
            player={player}
            canInvite={!room.isFull}
            onInviteClick={() => setInviteOpen(true)}
          />
        ))}
      </div>

      {/* Action Bar */}
      <div className="glass-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {!room.isFull && (
            <Button
              variant="secondary"
              icon={UserPlus}
              onClick={() => setInviteOpen(true)}
            >
              Invite Players
            </Button>
          )}
          {isHost ? (
            <Button
              variant="danger"
              icon={Trash2}
              onClick={() => setCancelConfirm(true)}
            >
              Cancel Room
            </Button>
          ) : (
            <Button
              variant="ghost"
              icon={LogOut}
              onClick={() => setLeaveConfirm(true)}
            >
              Leave Room
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="gold"
            size="lg"
            icon={Play}
            loading={starting}
            disabled={!room.canStart}
            onClick={handleStartGame}
          >
            {isStarter
              ? room.isFull
                ? 'Start Game'
                : `Waiting (${room.playerCount}/4)`
              : 'Starter Only'}
          </Button>
        </div>
      </div>

      {/* Session scoreboard if multiple rounds have been played */}
      {hasSessionScores && <ScoreBoard players={room.players} />}

      <InvitePlayerModal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        room={room}
      />

      <ConfirmDialog
        isOpen={leaveConfirm}
        onClose={() => setLeaveConfirm(false)}
        onConfirm={handleLeave}
        loading={actionBusy}
        title="Leave this room?"
        description="You will be removed from the lobby and your slot will open up for another player."
        confirmLabel="Leave Room"
      />

      <ConfirmDialog
        isOpen={cancelConfirm}
        onClose={() => setCancelConfirm(false)}
        onConfirm={handleCancel}
        loading={actionBusy}
        title="Cancel this room?"
        description="Closing the room will remove all players and cancel all pending invitations."
        confirmLabel="Cancel Room"
      />
    </PageContainer>
  );
}
