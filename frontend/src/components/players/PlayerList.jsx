import PlayerCard from './PlayerCard';
import EmptyState from '../common/EmptyState';
import { Users } from 'lucide-react';

export default function PlayerList({
  players = [],
  renderAction,
  emptyTitle = 'No players found',
  emptyDescription = 'Players will appear here once they come online.',
  className = '',
}) {
  if (!players.length) {
    return (
      <EmptyState
        icon={Users}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className={`space-y-2.5 ${className}`}>
      {players.map((player) => (
        <PlayerCard
          key={player.id || player.userId}
          player={player}
          action={renderAction ? renderAction(player) : null}
        />
      ))}
    </div>
  );
}
