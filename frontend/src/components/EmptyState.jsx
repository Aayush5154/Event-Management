export default function EmptyState({ title, message, action }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
      <span aria-hidden="true" className="text-4xl">
        🎟️
      </span>
      <h2 className="font-display text-xl text-white">{title}</h2>
      {message ? <p className="max-w-md text-sm text-slate-400">{message}</p> : null}
      {action}
    </div>
  );
}
