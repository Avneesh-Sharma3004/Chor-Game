const VARIANTS = {
  default: 'bg-white/[0.08] text-text border-white/[0.12]',
  primary: 'bg-primary/15 text-[#B7A5FF] border-primary/35',
  secondary: 'bg-secondary/15 text-secondary border-secondary/35',
  gold: 'bg-gold/15 text-gold border-gold/40',
  success: 'bg-success/15 text-emerald-300 border-success/35',
  danger: 'bg-danger/15 text-red-300 border-danger/35',
  muted: 'bg-white/[0.05] text-muted border-white/[0.08]',
};

export default function Badge({
  children,
  variant = 'default',
  icon: Icon,
  className = '',
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${
        VARIANTS[variant] || VARIANTS.default
      } ${className}`}
    >
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      {children}
    </span>
  );
}
