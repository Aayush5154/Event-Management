import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-lg p-10 text-center">
      <p className="font-display text-6xl text-gold-300">404</p>
      <h1 className="mt-3 font-display text-2xl text-white">Page not found</h1>
      <p className="mt-2 text-sm text-slate-400">
        The page you asked for does not exist or was moved.
      </p>
      <Link
        to="/events"
        className="mt-6 inline-flex rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-semibold text-ink-950 hover:bg-gold-300"
      >
        Back to events
      </Link>
    </div>
  );
}
