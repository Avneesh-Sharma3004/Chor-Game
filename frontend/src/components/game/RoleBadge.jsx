import { getRoleIcon, getRoleMeta } from '../../utils/roleHelpers';

export default function RoleBadge({ role, size = 'md' }) {
  const meta = getRoleMeta(role);
  if (!meta) return null;
  const Icon = getRoleIcon(role);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-display font-bold tracking-wide ${
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      } ${meta.badgeClass}`}
    >
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      {meta.label}
    </span>
  );
}
