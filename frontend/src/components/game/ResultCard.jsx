import PlayerAvatar from '../players/PlayerAvatar';
import RoleBadge from './RoleBadge';
import Badge from '../common/Badge';
import { CheckCircle2, XCircle } from 'lucide-react';

export default function ResultCard({ entry, isMantriGuess, isActualChor }) {
  return (
    <div
      className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
        entry.won
          ? 'bg-success/[0.08] border-success/35'
          : 'bg-danger/[0.07] border-danger/30'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <RoleBadge role={entry.role} size="sm" />
        <Badge
          variant={entry.won ? 'success' : 'danger'}
          icon={entry.won ? CheckCircle2 : XCircle}
          className="text-[10px] py-0.5 px-2"
        >
          {entry.won ? 'WIN' : 'LOSE'}
        </Badge>
      </div>

      <div className="flex items-center gap-3">
        <PlayerAvatar username={entry.username} color={entry.avatarColor} size="md" />
        <div className="min-w-0">
          <p className="font-bold text-text truncate">{entry.username}</p>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {isMantriGuess && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/25 text-[#C4B5FD] font-semibold">
                Mantri&apos;s Guess
              </span>
            )}
            {isActualChor && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-danger/25 text-red-300 font-semibold">
                Actual Chor
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2.5 border-t border-white/[0.08] text-xs">
        <span className="text-muted">Round Points</span>
        <span className="font-mono font-bold text-gold text-sm">
          +{entry.points} pts
        </span>
      </div>
    </div>
  );
}
