import { Link, NavLink } from 'react-router-dom';

import { useAuth } from '../hooks/useAuth.js';

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
  }`;

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/80 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
        <Link to="/events" className="mr-2 flex items-center gap-2">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 place-items-center rounded-xl bg-gold-400 font-display text-lg font-semibold text-ink-950"
          >
            E
          </span>
          <span className="font-display text-xl text-white">EventHub</span>
        </Link>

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

        <div className="ml-auto flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <span className="hidden text-sm text-slate-400 sm:inline">{user.name}</span>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-white/15 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/5"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Sign in
              </NavLink>
              <Link
                to="/register"
                className="rounded-xl bg-gold-400 px-3.5 py-2 text-sm font-semibold text-ink-950 hover:bg-gold-300"
              >
                Join
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
