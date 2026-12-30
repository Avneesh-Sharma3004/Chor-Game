import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Send, Users } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import Spinner from '../components/common/Spinner';
import PlayerCard from '../components/players/PlayerCard';
import EmptyState from '../components/common/EmptyState';
import { userService } from '../services/userService';
import { invitationService } from '../services/invitationService';
import { useGame } from '../context/GameContext';
import { useDebounce } from '../hooks/useDebounce';
import { notify } from '../components/common/Toast';
import { getErrorMessage } from '../utils/formatters';
import { playerProfilePath } from '../constants/routes';

export default function SearchPlayers() {
  const { currentRoom, onlineVersion } = useGame();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [invitingId, setInvitingId] = useState(null);

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await userService.searchUsers(debouncedQuery);
        if (!cancelled) setUsers(res.data.users || []);
      } catch (err) {
        if (!cancelled) notify.error(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, onlineVersion]);

  const canInviteToActiveRoom =
    currentRoom &&
    currentRoom.phase === 'LOBBY' &&
    !currentRoom.isFull;

  const memberIds = new Set((currentRoom?.players || []).map((p) => p.userId));

  const handleInvite = async (targetUser) => {
    if (!currentRoom) return;
    setInvitingId(targetUser.id);
    try {
      const res = await invitationService.sendInvitation({
        roomId: currentRoom.id,
        recipientId: targetUser.id,
      });
      const inv = res.data.invitation;
      notify.success(
        `Invited ${targetUser.username} to ${currentRoom.roomCode} (Slot #${inv.invitedPosition}${
          inv.isStarterSlot ? ' — Starter' : ''
        })`
      );
    } catch (err) {
      notify.error(getErrorMessage(err));
    } finally {
      setInvitingId(null);
    }
  };

  return (
    <PageContainer
      title="Find Players"
      subtitle="Search registered players by their unique username and invite them to your room."
    >
      <div className="glass-panel p-5 space-y-5">
        <Input
          placeholder="Type a username to search..."
          icon={Search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {canInviteToActiveRoom && (
          <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/30 text-xs text-text/90 flex items-center justify-between gap-2">
            <span>
              Active Room: <strong className="font-mono text-gold">{currentRoom.roomCode}</strong> ({currentRoom.playerCount}/4 players)
            </span>
            <Link to={`/lobby/${currentRoom.id}`} className="text-secondary font-semibold hover:underline">
              Back to Lobby
            </Link>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No players matched"
            description="Check the spelling or ask your friend to register an account."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {users.map((u) => {
              const inRoom = memberIds.has(u.id);
              return (
                <PlayerCard
                  key={u.id}
                  player={u}
                  subtitle={`${u.stats?.totalPoints || 0} pts • ${u.userCode}`}
                  action={
                    <div className="flex items-center gap-2">
                      {canInviteToActiveRoom && !inRoom && (
                        <Button
                          size="sm"
                          variant="gold"
                          icon={Send}
                          loading={invitingId === u.id}
                          onClick={() => handleInvite(u)}
                        >
                          Invite
                        </Button>
                      )}
                      {inRoom && (
                        <span className="text-xs text-emerald-400 font-semibold px-2">
                          In Room
                        </span>
                      )}
                      <Link to={playerProfilePath(u.id)}>
                        <Button size="sm" variant="ghost">
                          View
                        </Button>
                      </Link>
                    </div>
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
