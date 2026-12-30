import { Crown, Users, ArrowRight } from 'lucide-react';
import RoomCode from './RoomCode';
import Button from '../common/Button';
import Badge from '../common/Badge';

export default function RoomCard({ room, onResume }) {
  return (
    <div className="glass-panel p-5 border-gold/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-display font-bold text-lg text-text">
            {room.name}
          </span>
          <Badge variant={room.phase === 'LOBBY' ? 'secondary' : 'gold'} icon={Crown}>
            {room.phase === 'LOBBY' ? 'In Lobby' : room.phase.replace('_', ' ')}
          </Badge>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-secondary" />
            {room.playerCount}/4 Players
          </span>
          <RoomCode code={room.roomCode} compact />
        </div>
      </div>
      <Button variant="gold" iconRight={ArrowRight} onClick={() => onResume(room)}>
        Resume Room
      </Button>
    </div>
  );
}
