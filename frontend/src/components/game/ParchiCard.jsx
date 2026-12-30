import PlayingCard from './PlayingCard';
import Badge from '../common/Badge';
import { Lock, Eye } from 'lucide-react';

export default function ParchiCard({
  slotIndex,
  claimedByPlayer,
  selected,
  disabled,
  myRole,
  onSelect,
}) {
  const isClaimedByMe = Boolean(claimedByPlayer?.isSelf);
  const isClaimedByOther = Boolean(claimedByPlayer && !claimedByPlayer.isSelf);
  const isRevealed = isClaimedByMe && Boolean(myRole);

  return (
    <div className="flex flex-col items-center gap-3">
      <PlayingCard
        role={isRevealed ? myRole : null}
        revealed={isRevealed}
        selected={selected}
        disabled={disabled || isClaimedByOther || isClaimedByMe}
        label={`Parchi ${slotIndex + 1}`}
        onClick={() => onSelect && onSelect(slotIndex)}
      />

      <div className="h-7 flex items-center justify-center">
        {isClaimedByMe ? (
          <Badge variant="gold" icon={Eye}>
            Your Parchi
          </Badge>
        ) : isClaimedByOther ? (
          <Badge variant="success" icon={Lock}>
            {claimedByPlayer.username} Opened
          </Badge>
        ) : selected ? (
          <Badge variant="primary">Selected</Badge>
        ) : (
          <span className="text-xs text-muted">Available</span>
        )}
      </div>
    </div>
  );
}
