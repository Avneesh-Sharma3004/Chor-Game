import { CheckCircle2, Clock } from 'lucide-react';

export default function ReadyIndicator({ isReady = false }) {
  return isReady ? (
    <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
      <CheckCircle2 className="w-3.5 h-3.5" />
      Ready
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
      <Clock className="w-3.5 h-3.5" />
      Waiting
    </span>
  );
}
