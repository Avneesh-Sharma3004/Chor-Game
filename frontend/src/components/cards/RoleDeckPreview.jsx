import PlayingCard from '../game/PlayingCard';

export function RoleDeckPreview() {
  const roles = ['Raja', 'Mantri', 'Sipahi', 'Chor'];
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      {roles.map((role) => (
        <PlayingCard key={role} role={role} revealed disabled size="sm" />
      ))}
    </div>
  );
}
