const STYLES = {
  error: 'border-red-200 border-l-red-500 bg-red-50 text-red-800',
  success: 'border-emerald-200 border-l-emerald-500 bg-emerald-50 text-emerald-800',
  info: 'border-sky-200 border-l-sky-500 bg-sky-50 text-sky-800',
};

export default function Alert({ type = 'info', children, className = '' }) {
  if (!children) {
    return null;
  }

  return (
    <div
      className={`rounded-md border border-l-4 px-4 py-3 text-sm ${STYLES[type]} ${className}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  );
}
