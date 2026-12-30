import { Timer } from 'lucide-react';

export default function GameTimer({ secondsLeft, maxSeconds = 30 }) {
  const safeSeconds = Math.max(0, secondsLeft);
  const pct = Math.min(100, (safeSeconds / maxSeconds) * 100);
  const urgent = safeSeconds <= 8;

  return (
    <div className="flex flex-col items-end gap-1.5 min-w-[140px]">
      <div
        className={`inline-flex items-center gap-1.5 font-mono text-lg font-bold ${
          urgent ? 'text-red-400 animate-pulse' : 'text-gold'
        }`}
      >
        <Timer className="w-5 h-5" />
        <span>{String(safeSeconds).padStart(2, '0')}s</span>
      </div>
      <div className="w-36 h-2 rounded-full bg-white/[0.08] overflow-hidden">
        <div
          style={{ width: `${pct}%` }}
          className={`h-full rounded-full transition-all duration-300 ${
            urgent ? 'bg-danger' : 'bg-gradient-to-r from-primary to-gold'
          }`}
        />
      </div>
    </div>
  );
}
