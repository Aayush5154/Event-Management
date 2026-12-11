const VARIANTS = {
  primary:
    'bg-gold-400 text-ink-950 hover:bg-gold-300 disabled:bg-gold-400/40 disabled:text-ink-950/60',
  secondary:
    'border border-white/15 bg-white/5 text-slate-100 hover:border-white/30 hover:bg-white/10 disabled:opacity-50',
  danger:
    'border border-rose-400/30 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 disabled:opacity-50',
  ghost: 'text-slate-300 hover:bg-white/5 hover:text-white disabled:opacity-50',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3 text-base',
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
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null}
      {children}
    </button>
  );
}
