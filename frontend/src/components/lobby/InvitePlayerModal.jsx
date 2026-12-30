import { useEffect, useState } from 'react';
import { Search, Send, Crown } from 'lucide-react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Button from '../common/Button';
import Spinner from '../common/Spinner';
import PlayerCard from '../players/PlayerCard';
import EmptyState from '../common/EmptyState';
import { userService } from '../../services/userService';
import { invitationService } from '../../services/invitationService';
import { notify } from '../common/Toast';
import { getErrorMessage } from '../../utils/formatters';
import { useDebounce } from '../../hooks/useDebounce';

export default function InvitePlayerModal({
  isOpen,
  onClose,
  room,
  onInvited,
}) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState(null);
  const [invitedIds, setInvitedIds] = useState(new Set());

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, debouncedQuery]);

  const memberIds = new Set((room?.players || []).map((p) => p.userId));
  const nextSlot = [1, 2, 3].find(
    (pos) => !(room?.players || []).some((p) => p.position === pos)
  );

  const handleInvite = async (targetUser) => {
    setSendingId(targetUser.id);
    try {
      const res = await invitationService.sendInvitation({
        roomId: room.id,
        recipientId: targetUser.id,
      });
      const inv = res.data.invitation;
      setInvitedIds((prev) => new Set(prev).add(targetUser.id));
      notify.success(
        `Invited ${targetUser.username} (Slot #${inv.invitedPosition}${
          inv.isStarterSlot ? ' — Starter' : ''
        })`
      );
      if (onInvited) onInvited(inv);
    } catch (err) {
      notify.error(getErrorMessage(err));
    } finally {
      setSendingId(null);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Invite Players"
      subtitle={`Room ${room?.roomCode || ''} • ${room?.playerCount || 0}/4 joined`}
    >
      <div className="space-y-4">
        {nextSlot === 3 && (
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-gold/10 border border-gold/30 text-xs text-gold">
            <Crown className="w-4 h-4 shrink-0" />
            <span>
              The player invited into Slot #3 becomes the <strong>Game Starter</strong>.
            </span>
          </div>
        )}

        <Input
          placeholder="Search registered players by username..."
          icon={Search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />

        <div className="max-h-80 overflow-y-auto pr-1 space-y-2">
          {loading ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching players"
              description="Try another username or ask your friend to register first."
            />
          ) : (
            users.map((u) => {
              const inRoom = memberIds.has(u.id);
              const sent = invitedIds.has(u.id);
              return (
                <PlayerCard
                  key={u.id}
                  player={u}
                  subtitle={u.userCode}
                  action={
                    inRoom ? (
                      <span className="text-xs font-semibold text-emerald-400 px-2">
                        In Room
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant={sent ? 'ghost' : 'primary'}
                        icon={Send}
                        loading={sendingId === u.id}
                        disabled={room?.isFull}
                        onClick={() => handleInvite(u)}
                      >
                        {sent ? 'Resend' : 'Invite'}
                      </Button>
                    )
                  }
                />
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
}
