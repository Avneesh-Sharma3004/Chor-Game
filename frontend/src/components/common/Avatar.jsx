import { getInitials } from '../../utils/formatters';

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-2xl',
};

export default function Avatar({
  username,
  color = '#7C5CFC',
  size = 'md',
  className = '',
}) {
  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${color}, ${color}99)`,
      }}
      className={`rounded-full font-bold text-white flex items-center justify-center shrink-0 select-none border border-white/20 shadow-inner ${
        SIZE_MAP[size] || SIZE_MAP.md
      } ${className}`}
    >
      {getInitials(username)}
    </div>
  );
}
