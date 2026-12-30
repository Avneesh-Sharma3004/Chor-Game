import { useEffect, useState } from 'react';
import { Check, Crown, Timer, X } from 'lucide-react';
import Button from '../common/Button';
import Badge from '../common/Badge';

export default function InvitationCard({
  invitation,
  onAccept,
  onReject,
  loadingId,
}) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.ceil((new Date(invitation.expiresAt).getTime() - Date.now()) / 1000))
  );

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((new Date(invitation.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);
    }, 500);
    return () => clearInterval(interval);
  }, [invitation.expiresAt]);

  const isExpired = secondsLeft <= 0 || invitation.status === 'EXPIRED';
  const busy = loadingId === invitation.id;

  return (
    <div className="rounded-xl border border-primary/30 bg-primary/[0.06] p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-text">
            <span className="text-gold">{invitation.senderUsername}</span> invited you
          </p>
          <p className="text-xs text-muted mt-0.5">
            Room <span className="font-mono text-text/90">{invitation.roomCode}</span> •{' '}
            {invitation.roomName}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span
            className={`inline-flex items-center gap-1 text-xs font-mono font-semibold ${
              secondsLeft <= 8 ? 'text-red-400' : 'text-secondary'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            {isExpired ? 'Expired' : `${secondsLeft}s`}
          </span>
          {invitation.isStarterSlot && (
            <Badge variant="gold" icon={Crown} className="text-[10px] py-0.5 px-2">
              Starter Slot
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="success"
          icon={Check}
          disabled={isExpired || busy}
          loading={busy}
          onClick={() => onAccept(invitation)}
          fullWidth
        >
          Accept
        </Button>
        <Button
          size="sm"
          variant="danger"
          icon={X}
          disabled={isExpired || busy}
          onClick={() => onReject(invitation)}
          fullWidth
        >
          Reject
        </Button>
      </div>
    </div>
  );
}
