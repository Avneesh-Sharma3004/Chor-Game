import { Crown, Shield, UserPlus, WifiOff } from 'lucide-react';
import PlayerAvatar from './PlayerAvatar';
import Badge from '../common/Badge';
import ReadyIndicator from '../lobby/ReadyIndicator';
import { POSITION_LABELS } from '../../constants/gameConstants';

export default function PlayerSlot({
  position,
  player,
  onInviteClick,
  canInvite = false,
}) {
  const isStarterSlot = position === 3;
  const label = POSITION_LABELS[position] || `Slot ${position + 1}`;

  if (!player) {
    return (
      <div
        className={`rounded-2xl border border-dashed p-5 flex flex-col items-center justify-center text-center min-h-[172px] transition-colors ${
          isStarterSlot
            ? 'border-gold/40 bg-gold/[0.03]'
            : 'border-white/[0.14] bg-white/[0.02]'
        }`}
      >
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 border ${
            isStarterSlot
              ? 'bg-gold/10 border-gold/30 text-gold'
              : 'bg-white/[0.04] border-white/[0.1] text-muted'
          }`}
        >
          {isStarterSlot ? <Crown className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
        </div>
        <p className={`text-xs font-semibold uppercase tracking-wider ${isStarterSlot ? 'text-gold' : 'text-muted'}`}>
          {label}
        </p>
        <p className="text-xs text-muted mt-1">
          {isStarterSlot
            ? '3rd invited player starts the game'
            : 'Waiting for player...'}
        </p>
        {canInvite && onInviteClick && (
          <button
            type="button"
            onClick={onInviteClick}
            className="mt-3 text-xs font-semibold text-secondary hover:text-secondary/80 transition-colors"
          >
            + Invite Player
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border p-5 flex flex-col justify-between min-h-[172px] relative overflow-hidden transition-all ${
        player.isStarter
          ? 'bg-gradient-to-br from-gold/[0.11] via-surface to-surface border-gold/45 shadow-gold'
          : player.isHost
          ? 'bg-gradient-to-br from-secondary/[0.08] via-surface to-surface border-secondary/35'
          : 'bg-surface/90 border-white/[0.1]'
      } ${!player.isConnected ? 'opacity-75' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`text-[10px] font-bold uppercase tracking-wider ${
            player.isStarter ? 'text-gold' : player.isHost ? 'text-secondary' : 'text-muted'
          }`}
        >
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {player.isStarter && (
            <Badge variant="gold" icon={Crown} className="text-[10px] py-0.5 px-2">
              Starter
            </Badge>
          )}
          {player.isHost && (
            <Badge variant="secondary" icon={Shield} className="text-[10px] py-0.5 px-2">
              Host
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center text-center my-2">
        <PlayerAvatar
          username={player.username}
          color={player.avatarColor}
          isOnline={player.isConnected}
          size="lg"
        />
        <p className="font-bold text-text mt-2.5 flex items-center gap-1.5">
          <span className="truncate max-w-[160px]">{player.username}</span>
          {player.isSelf && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/25 text-[#C4B5FD]">
              You
            </span>
          )}
        </p>
        {player.sessionScore > 0 && (
          <p className="text-xs text-gold mt-0.5 font-mono">
            Session: {player.sessionScore} pts
          </p>
        )}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs">
        {player.isConnected ? (
          <ReadyIndicator isReady={player.isReady} />
        ) : (
          <span className="inline-flex items-center gap-1 text-red-400 font-medium">
            <WifiOff className="w-3.5 h-3.5" />
            Reconnecting...
          </span>
        )}
        <span className="text-[11px] text-muted">
          {player.isConnected ? 'Online' : 'Offline'}
        </span>
      </div>
    </div>
  );
}
