import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-primary hover:bg-primary-hover text-white shadow-primary border border-primary/40',
  secondary:
    'bg-secondary/15 hover:bg-secondary/25 text-secondary border border-secondary/35',
  gold:
    'bg-gradient-to-r from-[#F5C451] to-[#E2A829] hover:from-[#FFD166] hover:to-[#F0B63A] text-[#090B16] font-bold shadow-gold border border-gold/50',
  success:
    'bg-success/90 hover:bg-success text-white border border-success/40',
  danger:
    'bg-danger/15 hover:bg-danger/25 text-red-300 border border-danger/40',
  ghost:
    'bg-white/[0.04] hover:bg-white/[0.09] text-text border border-white/[0.08]',
  outline:
    'bg-transparent hover:bg-white/[0.06] text-text border border-white/[0.18]',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-xs rounded-lg gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3.5 text-base rounded-xl gap-2.5',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon: Icon,
  iconRight: IconRight,
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/60 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : Icon ? (
        <Icon className="w-4 h-4 shrink-0" />
      ) : null}
      <span>{children}</span>
      {!loading && IconRight ? <IconRight className="w-4 h-4 shrink-0" /> : null}
    </button>
  );
}
