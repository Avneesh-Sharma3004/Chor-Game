import { Sparkles, Search, Trophy, Users } from 'lucide-react';

const PHASE_META = {
  LOBBY: {
    label: 'Lobby Waiting',
    color: 'text-secondary border-secondary/30 bg-secondary/10',
    icon: Users,
  },
  PARCHI_SELECTION: {
    label: 'Parchi Selection',
    color: 'text-gold border-gold/30 bg-gold/10',
    icon: Sparkles,
  },
  GUESSING: {
    label: 'Mantri Guessing',
    color: 'text-[#C4B5FD] border-primary/35 bg-primary/15',
    icon: Search,
  },
  RESULT: {
    label: 'Round Result',
    color: 'text-emerald-300 border-success/35 bg-success/10',
    icon: Trophy,
  },
};

export default function GameStatus({ phase, roundNumber = 1 }) {
  const meta = PHASE_META[phase] || PHASE_META.LOBBY;
  const Icon = meta.icon;

  return (
    <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold ${meta.color}`}>
      <Icon className="w-3.5 h-3.5" />
      <span>Round {roundNumber || 1}</span>
      <span className="opacity-50">•</span>
      <span>{meta.label}</span>
    </div>
  );
}
