import { Link, NavLink } from 'react-router-dom';

import { useAuth } from '../hooks/useAuth.js';

const linkClass = ({ isActive }) =>
  `flex h-16 items-center border-b-2 px-1 text-sm font-medium transition ${
    isActive
      ? 'border-brass text-ink'
      : 'border-transparent text-muted hover:border-line hover:text-ink'
  }`;

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 place-items-center rounded-md bg-ink font-display text-lg font-semibold text-paper"
          >
            E
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-[22px] font-medium tracking-tight text-ink">
              EventHub
            </span>
            <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.26em] text-muted">
              Ticket Office
            </span>
          </span>
        </Link>

        <div className="ml-4 hidden items-center gap-6 sm:flex">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>

          <NavLink to="/events" className={linkClass}>
            Events
          </NavLink>

          {isAuthenticated ? (
            <NavLink to="/bookings" className={linkClass}>
              My bookings
            </NavLink>
          ) : null}

          {isAdmin ? (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          ) : null}
        </div>

        <div className="ml-auto flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <span className="hidden text-sm text-ink-soft sm:inline">{user.name}</span>
              <button
                type="button"
                onClick={logout}
                className="rounded-md border border-line bg-surface px-3 py-2 text-xs font-semibold tracking-wide text-ink-soft transition hover:border-ink/25 hover:text-ink"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="hidden rounded-md px-3 py-2 text-sm font-medium text-ink-soft transition hover:text-ink sm:inline-flex"
              >
                Sign in
              </NavLink>
              <Link
                to="/register"
                className="rounded-md bg-ink px-3.5 py-2 text-xs font-semibold tracking-wide text-paper transition hover:bg-ink/90"
              >
                Join
              </Link>
            </>
          )}
        </div>
      </nav>

      <nav className="flex gap-6 border-t border-line px-4 sm:hidden">
        <NavLink to="/" end className={linkClass}>
          Home
        </NavLink>
        <NavLink to="/events" className={linkClass}>
          Events
        </NavLink>
        {isAuthenticated ? (
          <NavLink to="/bookings" className={linkClass}>
            My bookings
          </NavLink>
        ) : null}
        {isAdmin ? (
          <NavLink to="/admin" className={linkClass}>
            Admin
          </NavLink>
        ) : null}
      </nav>
    </header>
  );
}
