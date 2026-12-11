import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-lg p-10 text-center">
      <p className="eyebrow">Error 404</p>
      <p className="mt-3 font-display text-6xl text-brass">404</p>
      <h1 className="mt-3 font-display text-2xl text-ink">Page not found</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        The page you asked for does not exist or was moved.
      </p>
      <Link
        to="/events"
        className="mt-6 inline-flex rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-paper transition hover:bg-ink/90"
      >
        Back to events
      </Link>
    </div>
  );
}
