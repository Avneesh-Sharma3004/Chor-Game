import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogIn } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { roomService } from '../services/roomService';
import { useGame } from '../context/GameContext';
import { notify } from '../components/common/Toast';
import { getErrorMessage } from '../utils/formatters';
import { gamePath, lobbyPath, resultPath } from '../constants/routes';

export default function JoinRoom() {
  const navigate = useNavigate();
  const { setCurrentRoom } = useGame();
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = roomCode.trim().toUpperCase();
    if (!trimmed) {
      setError('Please enter a room code.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await roomService.joinRoom({ roomCode: trimmed });
      const room = res.data.room;
      setCurrentRoom(room);
      notify.success(`Joined room ${room.roomCode}!`);
      if (room.phase === 'RESULT') navigate(resultPath(room.id));
      else if (room.phase === 'PARCHI_SELECTION' || room.phase === 'GUESSING') {
        navigate(gamePath(room.id));
      } else {
        navigate(lobbyPath(room.id));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer
      title="Join Room"
      subtitle="Enter the 6-character room code shared by your host."
    >
      <div className="max-w-md mx-auto">
        <form onSubmit={handleSubmit} className="glass-panel p-6 sm:p-8 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-danger/10 border border-danger/35 text-sm text-red-300">
              {error}
            </div>
          )}

          <Input
            label="Room Code"
            placeholder="e.g. AB7K9Q"
            icon={KeyRound}
            value={roomCode}
            onChange={(e) => {
              setRoomCode(e.target.value.toUpperCase());
              setError('');
            }}
            inputClassName="font-mono tracking-[0.25em] uppercase text-center text-lg"
            maxLength={12}
            autoFocus
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            icon={LogIn}
            fullWidth
            loading={loading}
          >
            Join Room
          </Button>
        </form>
      </div>
    </PageContainer>
  );
}
