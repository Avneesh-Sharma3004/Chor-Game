import { Trophy } from 'lucide-react';
import PlayerAvatar from '../players/PlayerAvatar';

export default function ScoreBoard({ players = [], title = 'Session Standings' }) {
  const sorted = [...players].sort(
    (a, b) => (b.sessionScore || 0) - (a.sessionScore || 0)
  );

  return (
    <div className="glass-panel p-5">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="w-4 h-4 text-gold" />
        <h3 className="font-display font-bold text-sm tracking-wide text-text">
          {title}
        </h3>
      </div>
      <div className="space-y-2.5">
        {sorted.map((p, idx) => (
          <div
            key={p.userId}
            className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-6 text-center font-mono text-xs font-bold ${
                  idx === 0 ? 'text-gold' : 'text-muted'
                }`}
              >
                #{idx + 1}
              </span>
              <PlayerAvatar
                username={p.username}
                color={p.avatarColor}
                size="xs"
              />
              <span className="text-sm font-medium text-text truncate">
                {p.username}
              </span>
            </div>
            <span className="font-mono text-sm font-bold text-gold shrink-0">
              {p.sessionScore || 0} pts
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
