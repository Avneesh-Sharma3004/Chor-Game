import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { notify } from '../common/Toast';

export default function RoomCode({ code, compact = false }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      notify.success('Room code copied!');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      notify.error('Could not copy room code.');
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-background/80 border border-white/[0.12] font-mono text-xs font-semibold text-gold hover:border-gold/40 transition-colors"
      >
        {code}
        {copied ? (
          <Check className="w-3.5 h-3.5 text-success" />
        ) : (
          <Copy className="w-3.5 h-3.5 text-muted" />
        )}
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-background/80 border border-gold/30">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-muted font-semibold">
          Room Code
        </p>
        <p className="font-mono text-xl font-bold tracking-[0.22em] text-gold leading-tight">
          {code}
        </p>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copy room code"
        className="p-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-text transition-colors"
      >
        {copied ? (
          <Check className="w-4 h-4 text-success" />
        ) : (
          <Copy className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}
