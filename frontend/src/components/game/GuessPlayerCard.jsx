import PlayerAvatar from '../players/PlayerAvatar';
import { Target } from 'lucide-react';

export default function GuessPlayerCard({
  player,
  selected = false,
  disabled = false,
  onSelect,
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect && onSelect(player)}
      className={`w-full rounded-2xl border-2 p-5 text-center flex flex-col items-center gap-3 transition-all duration-200 focus:outline-none disabled:cursor-default ${
        selected
          ? 'border-danger bg-danger/15 shadow-[0_0_24px_rgba(239,68,68,0.28)] scale-[1.02]'
          : 'border-white/[0.1] bg-white/[0.03] hover:border-danger/50 hover:bg-white/[0.06]'
      }`}
    >
      <PlayerAvatar
        username={player.username}
        color={player.avatarColor}
        isOnline={player.isConnected}
        size="lg"
      />
      <div>
        <p className="font-bold text-text text-base">{player.username}</p>
        <p className="text-xs text-muted mt-0.5">
          Position #{player.position + 1}
        </p>
      </div>
      <div
        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full ${
          selected
            ? 'bg-danger text-white'
            : 'bg-white/[0.06] text-muted'
        }`}
      >
        <Target className="w-3.5 h-3.5" />
        {selected ? 'Accused as Chor' : 'Select as Chor'}
      </div>
    </button>
  );
}
