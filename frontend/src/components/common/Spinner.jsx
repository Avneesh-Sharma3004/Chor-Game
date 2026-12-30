export default function Spinner({ size = 'md', className = '' }) {
  const dims = {
    sm: 'w-4 h-4 border-2',
    md: 'w-7 h-7 border-2',
    lg: 'w-11 h-11 border-[3px]',
  };
  return (
    <span
      className={`inline-block rounded-full border-primary/25 border-t-primary animate-spin ${
        dims[size] || dims.md
      } ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}
