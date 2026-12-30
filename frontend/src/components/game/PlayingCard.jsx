import { getRoleIcon, getRoleMeta } from '../../utils/roleHelpers';
import { Crown } from 'lucide-react';

export default function PlayingCard({
  role,
  revealed = false,
  selected = false,
  disabled = false,
  label = 'Royal Parchi',
  onClick,
  size = 'md',
}) {
  const meta = getRoleMeta(role);
  const Icon = role ? getRoleIcon(role) : Crown;

  const sizeClasses =
    size === 'sm'
      ? 'w-36 h-48'
      : size === 'lg'
      ? 'w-52 h-72'
      : 'w-44 h-60';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`perspective-1200 ${sizeClasses} group focus:outline-none disabled:cursor-default transition-transform duration-300 ${
        !disabled && !revealed ? 'hover:-translate-y-2 cursor-pointer' : ''
      } ${selected && !revealed ? '-translate-y-2 scale-[1.03]' : ''}`}
    >
      <div
        className={`relative w-full h-full preserve-3d transition-transform duration-700 ${
          revealed ? 'rotate-y-180' : ''
        }`}
      >
        {/* Face-down royal parchi */}
        <div
          className={`absolute inset-0 backface-hidden rounded-2xl card-pattern border-2 p-4 flex flex-col items-center justify-between transition-all ${
            selected
              ? 'border-gold shadow-gold'
              : 'border-white/[0.15] group-hover:border-primary/60 shadow-glass'
          }`}
        >
          <div className="w-full flex justify-between text-gold/60 text-xs font-display">
            <span>❖</span>
            <span>❖</span>
          </div>

          <div className="flex flex-col items-center gap-3">
            <div
              className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-colors ${
                selected
                  ? 'bg-gold/20 border-gold/60 text-gold'
                  : 'bg-primary/15 border-primary/40 text-[#B7A5FF]'
              }`}
            >
              <Crown className="w-7 h-7" />
            </div>
            <p className="font-display text-sm font-bold tracking-widest uppercase text-gold/90">
              {label}
            </p>
          </div>

          <div className="w-full flex justify-between text-gold/60 text-xs font-display">
            <span>❖</span>
            <span>❖</span>
          </div>
        </div>

        {/* Revealed role face */}
        <div
          className={`absolute inset-0 backface-hidden rotate-y-180 rounded-2xl bg-gradient-to-br border-2 p-4 flex flex-col items-center justify-between ${
            meta ? `${meta.cardBg} ${meta.cardBorder} ${meta.glow}` : 'from-surface to-background border-white/20'
          }`}
        >
          <div className="w-full flex items-center justify-between text-[11px] font-mono text-muted">
            <span>{meta ? `${meta.points} PTS` : ''}</span>
            <span className="uppercase tracking-widest text-[10px]">Revealed</span>
          </div>

          <div className="flex flex-col items-center text-center">
            <div
              style={{ color: meta?.color || '#F5C451' }}
              className="w-16 h-16 rounded-2xl bg-black/30 border border-white/10 flex items-center justify-center mb-3"
            >
              <Icon className="w-9 h-9" />
            </div>
            <h4
              style={{ color: meta?.color || '#F8FAFC' }}
              className="font-display text-2xl font-extrabold tracking-wide"
            >
              {meta?.label || '???'}
            </h4>
            <p className="text-[11px] text-muted mt-1">{meta?.subtitle || ''}</p>
          </div>

          <div className="w-full pt-2 border-t border-white/[0.08] text-center">
            <p className="text-[10px] text-muted leading-tight">
              {meta?.description || ''}
            </p>
          </div>
        </div>
      </div>
    </button>
  );
}
