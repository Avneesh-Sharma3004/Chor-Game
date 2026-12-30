import PlayerAvatar from './PlayerAvatar';
import OnlineIndicator from './OnlineIndicator';
import Badge from '../common/Badge';
import { Crown, Trophy } from 'lucide-react';

export default function PlayerCard({
  player,
  action,
  subtitle,
  highlight = false,
  className = '',
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${
        highlight
          ? 'bg-primary/10 border-primary/40'
          : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.05]'
      } ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <PlayerAvatar
          username={player.username}
          color={player.avatarColor}
          isOnline={player.isOnline ?? player.isConnected}
          size="md"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-sm text-text truncate">
              {player.username}
            </p>
            {player.isHost && (
              <Badge variant="secondary" className="text-[10px] py-0.5 px-2">
                Host
              </Badge>
            )}
            {player.isStarter && (
              <Badge variant="gold" icon={Crown} className="text-[10px] py-0.5 px-2">
                Starter
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <OnlineIndicator
              isOnline={player.isOnline ?? player.isConnected}
              showLabel
            />
            {subtitle && (
              <span className="text-xs text-muted truncate">• {subtitle}</span>
            )}
            {player.stats?.totalPoints !== undefined && !subtitle && (
              <span className="inline-flex items-center gap-1 text-xs text-gold/90">
                <Trophy className="w-3 h-3" />
                {player.stats.totalPoints} pts
              </span>
            )}
          </div>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
