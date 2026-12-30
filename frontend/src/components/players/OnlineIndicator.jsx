export default function OnlineIndicator({ isOnline = false, showLabel = false, size = 'sm' }) {
  const dotSize = size === 'md' ? 'w-3 h-3' : 'w-2.5 h-2.5';
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`${dotSize} rounded-full shrink-0 border-2 border-surface ${
          isOnline
            ? 'bg-success shadow-[0_0_8px_rgba(34,197,94,0.65)]'
            : 'bg-slate-500'
        }`}
        aria-label={isOnline ? 'Online' : 'Offline'}
      />
      {showLabel && (
        <span className={`text-xs font-medium ${isOnline ? 'text-emerald-400' : 'text-muted'}`}>
          {isOnline ? 'Online' : 'Offline'}
        </span>
      )}
    </span>
  );
}
