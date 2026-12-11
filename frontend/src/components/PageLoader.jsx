export default function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-400" role="status">
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-gold-400" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
