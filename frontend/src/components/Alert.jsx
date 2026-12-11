const STYLES = {
  error: 'border-rose-400/30 bg-rose-500/10 text-rose-100',
  success: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100',
  info: 'border-sky-400/30 bg-sky-500/10 text-sky-100',
};

export default function Alert({ type = 'info', children, className = '' }) {
  if (!children) {
    return null;
  }

  return (
    <div
      className={`rounded-xl border px-4 py-3 text-sm ${STYLES[type]} ${className}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  );
}
