import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, Lock, Search, Sparkles, Target, WifiOff } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Loader from '../components/common/Loader';
import ParchiCard from '../components/game/ParchiCard';
import CardReveal from '../components/game/CardReveal';
import GuessPlayerCard from '../components/game/GuessPlayerCard';
import GameTimer from '../components/game/GameTimer';
import GameStatus from '../components/game/GameStatus';
import PlayerAvatar from '../components/players/PlayerAvatar';
import RoomCode from '../components/lobby/RoomCode';
import { useAuth } from '../context/AuthContext';
import { useGame } from '../context/GameContext';
import { useSocket } from '../context/SocketContext';
import { useCountdown } from '../hooks/useCountdown';
import { roomService } from '../services/roomService';
import { gameService } from '../services/gameService';
import { SOCKET_EVENTS } from '../socket/socketEvents';
import { notify } from '../components/common/Toast';
import { getErrorMessage } from '../utils/formatters';
import { lobbyPath, resultPath, ROUTES } from '../constants/routes';

export default function Game() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();
  const { currentRoom, setCurrentRoom } = useGame();

  const [loading, setLoading] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [openingParchi, setOpeningParchi] = useState(false);
  const [selectedSuspectId, setSelectedSuspectId] = useState(null);
  const [submittingGuess, setSubmittingGuess] = useState(false);

  const room = currentRoom?.id === roomId ? currentRoom : null;
  const secondsLeft = useCountdown(room?.guessDeadline, room?.serverTime);

  const fetchRoom = useCallback(async () => {
    try {
      const res = await roomService.getRoom(roomId);
      const fetched = res.data.room;
      setCurrentRoom(fetched);

      if (socket) {
        socket.emit(SOCKET_EVENTS.ROOM_SYNC, { roomId: fetched.id });
      }

      if (fetched.phase === 'LOBBY') {
        navigate(lobbyPath(fetched.id), { replace: true });
      } else if (fetched.phase === 'RESULT') {
        navigate(resultPath(fetched.id), { replace: true });
      }
    } catch (err) {
      notify.error(getErrorMessage(err, 'Could not load active game.'));
      navigate(ROUTES.HOME, { replace: true });
    } finally {
      setLoading(false);
    }
  }, [roomId, setCurrentRoom, socket, navigate]);

  useEffect(() => {
    fetchRoom();
  }, [fetchRoom]);

  useEffect(() => {
    if (!room) return;
    if (room.phase === 'LOBBY') navigate(lobbyPath(room.id), { replace: true });
    else if (room.phase === 'RESULT') navigate(resultPath(room.id), { replace: true });
  }, [room, navigate]);

  if (loading || !room) {
    return <Loader message="Synchronizing royal table..." />;
  }

  const isParchiPhase = room.phase === 'PARCHI_SELECTION';
  const isGuessPhase = room.phase === 'GUESSING';
  const isMantri = room.mantriId === user?.id;
  const suspects = room.players.filter((p) => p.userId !== user?.id);

  const handleOpenParchi = async () => {
    if (selectedSlot === null) {
      notify.error('Please select one of the face-down parchis first!');
      return;
    }
    setOpeningParchi(true);
    try {
      const res = await gameService.openParchi(room.id, selectedSlot);
      setCurrentRoom(res.data.room);
      notify.gold(`You drew ${res.data.myRole}! Keep it secret.`);
    } catch (err) {
      notify.error(getErrorMessage(err));
    } finally {
      setOpeningParchi(false);
    }
  };

  const handleSubmitGuess = async () => {
    if (!selectedSuspectId) {
      notify.error('Select one player you believe is the Chor.');
      return;
    }
    setSubmittingGuess(true);
    try {
      const res = await gameService.submitGuess(room.id, selectedSuspectId);
      setCurrentRoom(res.data.room);
      navigate(resultPath(room.id));
    } catch (err) {
      notify.error(getErrorMessage(err));
    } finally {
      setSubmittingGuess(false);
    }
  };

  return (
    <PageContainer
      title={room.name}
      subtitle="Keep your role secret until the Mantri makes the final guess."
      action={
        <div className="flex items-center gap-3 flex-wrap">
          <GameStatus phase={room.phase} roundNumber={room.roundNumber} />
          <RoomCode code={room.roomCode} compact />
        </div>
      }
    >
      {/* Players progress strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {room.players.map((p) => {
          const isPlayerMantri = isGuessPhase && p.userId === room.mantriId;
          return (
            <div
              key={p.userId}
              className={`rounded-xl border p-3.5 flex items-center gap-3 transition-all ${
                isPlayerMantri
                  ? 'bg-primary/15 border-primary/45'
                  : p.isSelf
                  ? 'bg-gold/[0.08] border-gold/30'
                  : 'bg-surface/80 border-white/[0.08]'
              }`}
            >
              <PlayerAvatar
                username={p.username}
                color={p.avatarColor}
                isOnline={p.isConnected}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-text truncate">
                  {p.username} {p.isSelf && <span className="text-gold text-[10px]">(You)</span>}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5 text-[11px]">
                  {!p.isConnected ? (
                    <span className="inline-flex items-center gap-1 text-red-400">
                      <WifiOff className="w-3 h-3" /> Offline
                    </span>
                  ) : isPlayerMantri ? (
                    <span className="text-[#C4B5FD] font-semibold">Mantri • Guessing</span>
                  ) : p.hasOpenedParchi ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <Lock className="w-3 h-3" /> Opened
                    </span>
                  ) : (
                    <span className="text-muted">Choosing parchi...</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Phase 1: Parchi Selection */}
      {isParchiPhase && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-6 sm:p-8 space-y-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-text flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-gold" />
                {room.myHasOpenedParchi
                  ? 'Waiting for other players to open...'
                  : 'Select & Open Your Parchi'}
              </h2>
              <p className="text-sm text-muted mt-1">
                Other players can see that you opened your card, but your secret role stays hidden!
              </p>
            </div>
            <Badge variant="gold" icon={Eye}>
              {room.openedCount}/4 Opened
            </Badge>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 justify-items-center py-2">
            {[0, 1, 2, 3].map((slotIdx) => {
              const claimedBy = room.players.find(
                (p) => p.hasOpenedParchi && p.parchiSlot === slotIdx
              );
              return (
                <ParchiCard
                  key={slotIdx}
                  slotIndex={slotIdx}
                  claimedByPlayer={claimedBy}
                  selected={selectedSlot === slotIdx && !room.myHasOpenedParchi}
                  disabled={room.myHasOpenedParchi || openingParchi}
                  myRole={claimedBy?.isSelf ? room.myRole : null}
                  onSelect={(idx) => setSelectedSlot(idx)}
                />
              );
            })}
          </div>

          {!room.myHasOpenedParchi ? (
            <div className="flex justify-center pt-2">
              <Button
                variant="gold"
                size="lg"
                icon={Eye}
                disabled={selectedSlot === null}
                loading={openingParchi}
                onClick={handleOpenParchi}
              >
                {selectedSlot === null
                  ? 'Select a Parchi Above'
                  : `Open Parchi #${selectedSlot + 1}`}
              </Button>
            </div>
          ) : (
            <div className="pt-2">
              <CardReveal role={room.myRole} />
            </div>
          )}
        </motion.div>
      )}

      {/* Phase 2: Mantri Guessing */}
      {isGuessPhase && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="glass-panel p-6 sm:p-8 border-primary/35 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
              <div>
                <Badge variant="primary" icon={Search} className="mb-2">
                  Guessing Phase
                </Badge>
                <h2 className="font-display text-2xl font-bold text-text">
                  {isMantri ? (
                    <>You are the <span className="text-gold">Mantri</span>! Catch the Chor!</>
                  ) : (
                    <>
                      <span className="text-gold">{room.mantriUsername}</span> is the Mantri
                    </>
                  )}
                </h2>
                <p className="text-sm text-muted mt-1">
                  {isMantri
                    ? 'Select one of the other three players below. If the timer expires, the round is forfeited.'
                    : 'Hold your breath! Your secret role stays hidden until the Mantri decides.'}
                </p>
              </div>
              <GameTimer secondsLeft={secondsLeft} maxSeconds={30} />
            </div>

            {isMantri ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {suspects.map((suspect) => (
                    <GuessPlayerCard
                      key={suspect.userId}
                      player={suspect}
                      selected={selectedSuspectId === suspect.userId}
                      disabled={submittingGuess || secondsLeft <= 0}
                      onSelect={(p) => setSelectedSuspectId(p.userId)}
                    />
                  ))}
                </div>

                <div className="flex justify-center pt-2">
                  <Button
                    variant="gold"
                    size="lg"
                    icon={Target}
                    disabled={!selectedSuspectId || secondsLeft <= 0}
                    loading={submittingGuess}
                    onClick={handleSubmitGuess}
                  >
                    Accuse Selected Player as Chor
                  </Button>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center py-4">
                <CardReveal role={room.myRole} />
                <div className="text-center lg:text-left space-y-4 p-4">
                  <div className="w-14 h-14 rounded-2xl bg-primary/15 border border-primary/35 flex items-center justify-center text-[#C4B5FD] mx-auto lg:mx-0">
                    <Search className="w-7 h-7 animate-pulse" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-text">
                    Watching {room.mantriUsername}&apos;s Deliberation...
                  </h3>
                  <p className="text-sm text-muted max-w-md mx-auto lg:mx-0">
                    {room.myRole === 'Chor'
                      ? 'Stay calm! If the Mantri accuses the wrong player or runs out of time, you win this round!'
                      : room.myRole === 'Raja'
                      ? 'Sit back upon the throne — your 100 royal points are secured!'
                      : 'Guard the royal court — your 50 points are locked in for this round!'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </PageContainer>
  );
}
