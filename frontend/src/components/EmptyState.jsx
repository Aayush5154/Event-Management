export default function EmptyState({ title, message, action }) {
  return (
    <div className="card flex flex-col items-center gap-4 px-6 py-16 text-center">
      <span
        aria-hidden="true"
        className="grid h-12 w-12 place-items-center rounded-full border border-line bg-paper text-brass"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M3 9a2 2 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a2 2 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v3Z" />
          <path d="M13 5v2M13 11v2M13 17v2" strokeDasharray="1 2" />
        </svg>
      </span>
      <h2 className="font-display text-xl text-ink">{title}</h2>
      {message ? <p className="max-w-md text-sm leading-6 text-muted">{message}</p> : null}
      {action}
    </div>
  );
}
