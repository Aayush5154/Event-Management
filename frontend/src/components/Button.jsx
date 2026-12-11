const VARIANTS = {
  primary: 'bg-ink text-paper hover:bg-ink/90 disabled:bg-ink/40',
  secondary:
    'border border-line bg-surface text-ink-soft hover:border-ink/25 hover:bg-paper disabled:opacity-50',
  danger: 'border border-red-200 bg-red-50 text-red-800 hover:bg-red-100 disabled:opacity-50',
  ghost: 'text-ink-soft hover:bg-paper hover:text-ink disabled:opacity-50',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3 text-sm',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  loading = false,
  disabled = false,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-semibold tracking-wide transition disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null}
      {children}
    </button>
  );
}
