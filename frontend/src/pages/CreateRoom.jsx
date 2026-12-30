import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Plus, ShieldCheck, Users } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { roomService } from '../services/roomService';
import { useGame } from '../context/GameContext';
import { notify } from '../components/common/Toast';
import { getErrorMessage } from '../utils/formatters';
import { lobbyPath } from '../constants/routes';

export default function CreateRoom() {
  const navigate = useNavigate();
  const { setCurrentRoom } = useGame();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await roomService.createRoom({ name: name.trim() || undefined });
      const room = res.data.room;
      setCurrentRoom(room);
      notify.gold(`Room ${room.roomCode} created! Invite 3 friends to begin.`);
      navigate(lobbyPath(room.id));
    } catch (err) {
      notify.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer
      title="Create Room"
      subtitle="Start a private 4-player royal table and invite three friends."
    >
      <div className="max-w-xl mx-auto space-y-6">
        <form onSubmit={handleSubmit} className="glass-panel p-6 sm:p-8 space-y-6">
          <Input
            label="Room Name (Optional)"
            placeholder="e.g. Friday Night Court"
            hint="Leave blank to use your default royal court name."
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <Users className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
              <p className="text-muted">
                A game requires <strong className="text-text">exactly 4 players</strong>: Host (Position 1) + 3 invited friends.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Crown className="w-5 h-5 text-gold shrink-0 mt-0.5" />
              <p className="text-muted">
                The player invited at <strong className="text-gold">Position #3</strong> becomes the <strong className="text-gold">Game Starter</strong> and is the only player who can start the game.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-muted">
                All four roles are shuffled securely on the server with strict secret-role protection.
              </p>
            </div>
          </div>

          <Button
            type="submit"
            variant="gold"
            size="lg"
            icon={Plus}
            fullWidth
            loading={loading}
          >
            Create Room & Open Lobby
          </Button>
        </form>
      </div>
    </PageContainer>
  );
}
