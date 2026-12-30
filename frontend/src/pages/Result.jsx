import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Home,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Loader from '../components/common/Loader';
import ResultCard from '../components/game/ResultCard';
import ScoreBoard from '../components/game/ScoreBoard';
import RoomCode from '../components/lobby/RoomCode';
import { useGame } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';
import { gameService } from '../services/gameService';
import { roomService } from '../services/roomService';
import { notify } from '../components/common/Toast';
import { getErrorMessage } from '../utils/formatters';
import { gamePath, lobbyPath, ROUTES } from '../constants/routes';

export default function Result() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { currentRoom, setCurrentRoom } = useGame();

  const [loading, setLoading] = useState(true);
  const [restarting, setRestarting] = useState(false);

  const room = currentRoom?.id === roomId ? currentRoom : null;

  const loadResult = useCallback(async () => {
    try {
      const res = await roomService.getRoom(roomId);
      const fetched = res.data.room;
      setCurrentRoom(fetched);
      if (fetched.phase === 'LOBBY') {
        navigate(lobbyPath(fetched.id), { replace: true });
      } else if (fetched.phase !== 'RESULT') {
        navigate(gamePath(fetched.id), { replace: true });
      }
      refreshUser();
    } catch (err) {
      notify.error(getErrorMessage(err, 'Could not load game result.'));
      navigate(ROUTES.HOME, { replace: true });
    } finally {
      setLoading(false);
    }
  }, [roomId, setCurrentRoom, navigate, refreshUser]);

  useEffect(() => {
    loadResult();
  }, [loadResult]);

  if (loading || !room || !room.lastResult) {
    return <Loader message="Revealing round results..." />;
  }

  const result = room.lastResult;
  const myEntry = result.results.find((r) => r.userId === user?.id);
  const mantriWon = result.isCorrect;

  const handlePlayAgain = async () => {
    setRestarting(true);
    try {
      const res = await gameService.playAgain(room.id);
      setCurrentRoom(res.data.room);
      navigate(lobbyPath(room.id));
    } catch (err) {
      notify.error(getErrorMessage(err));
    } finally {
      setRestarting(false);
    }
  };

  const handleBackHome = () => {
    navigate(ROUTES.HOME);
  };

  return (
    <PageContainer
      title={`Round ${result.roundNumber} Result`}
      subtitle="All four secret roles have been revealed!"
      action={<RoomCode code={room.roomCode} compact />}
    >
      {/* Hero Win/Lose Banner */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, type: 'spring' }}
        className={`glass-panel p-8 text-center space-y-4 border-2 ${
          mantriWon
            ? 'border-success/50 bg-gradient-to-br from-success/15 via-surface to-surface shadow-[0_0_40px_rgba(34,197,94,0.2)]'
            : 'border-danger/50 bg-gradient-to-br from-danger/15 via-surface to-surface shadow-[0_0_40px_rgba(239,68,68,0.2)]'
        }`}
      >
        <div
          className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center border ${
            mantriWon
              ? 'bg-success/20 border-success/45 text-emerald-300'
              : 'bg-danger/20 border-danger/45 text-red-300'
          }`}
        >
          {result.isTimeout ? (
            <Clock className="w-9 h-9" />
          ) : mantriWon ? (
            <CheckCircle2 className="w-9 h-9" />
          ) : (
            <XCircle className="w-9 h-9" />
          )}
        </div>

        <h2
          className={`font-display text-3xl sm:text-4xl font-extrabold tracking-wide ${
            mantriWon ? 'text-emerald-300' : 'text-red-300'
          }`}
        >
          {result.isTimeout
            ? "Time's Up — Mantri Loses!"
            : mantriWon
            ? 'Correct Guess — Mantri Wins!'
            : 'Wrong Guess — Chor Escapes!'}
        </h2>

        <p className="text-sm sm:text-base text-text/85 max-w-xl mx-auto">
          Mantri <strong className="text-gold">{result.mantriUsername}</strong>{' '}
          {result.isTimeout ? (
            'ran out of time before making a guess.'
          ) : (
            <>
              guessed{' '}
              <strong className={mantriWon ? 'text-emerald-300' : 'text-red-300'}>
                {result.guessedUsername}
              </strong>
              .
            </>
          )}{' '}
          The actual Chor was{' '}
          <strong className="text-danger">{result.actualChorUsername}</strong>!
        </p>

        {myEntry && (
          <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
            <Badge variant={myEntry.won ? 'success' : 'danger'} icon={Trophy}>
              You {myEntry.won ? 'WON' : 'LOST'} as {myEntry.role}
            </Badge>
            <Badge variant="gold">+{myEntry.points} Points Earned</Badge>
          </div>
        )}
      </motion.div>

      {/* All 4 Player Reveal Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {result.results.map((entry) => (
          <ResultCard
            key={entry.userId}
            entry={entry}
            isMantriGuess={
              result.guessedUserId &&
              entry.userId === result.guessedUserId.toString()
            }
            isActualChor={
              result.actualChorId &&
              entry.userId === result.actualChorId.toString()
            }
          />
        ))}
      </div>

      {/* Cumulative Session Standings */}
      <ScoreBoard players={room.players} title="Session Standings" />

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        <Button
          variant="gold"
          size="lg"
          icon={RotateCcw}
          loading={restarting}
          onClick={handlePlayAgain}
        >
          Play Again
        </Button>
        <Button
          variant="ghost"
          size="lg"
          icon={Home}
          onClick={handleBackHome}
        >
          Back to Home
        </Button>
      </div>
    </PageContainer>
  );
}
