export default function Input({
  label,
  error,
  hint,
  icon: Icon,
  rightElement,
  className = '',
  inputClassName = '',
  id,
  ...props
}) {
  const inputId = id || props.name;
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-text/90"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <Icon className="w-4 h-4 text-muted absolute left-3.5 pointer-events-none" />
        )}
        <input
          id={inputId}
          className={`w-full bg-background/80 border rounded-xl py-2.5 text-sm text-text placeholder:text-muted/60 transition-colors focus:outline-none focus:ring-2 ${
            Icon ? 'pl-10' : 'pl-4'
          } ${rightElement ? 'pr-11' : 'pr-4'} ${
            error
              ? 'border-danger/60 focus:ring-danger/40'
              : 'border-white/[0.1] focus:border-primary/60 focus:ring-primary/30'
          } ${inputClassName}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-3 flex items-center">{rightElement}</div>
        )}
      </div>
      {error ? (
        <p className="text-xs text-red-400">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
