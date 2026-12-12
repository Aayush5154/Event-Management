import { Link, Outlet } from 'react-router-dom';

import Navbar from './Navbar.jsx';
import { CATEGORIES, CATEGORY_META } from '../constants.js';

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
        <Outlet />
      </main>

      <footer className="mt-8 border-t border-line bg-surface/50">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <p className="font-display text-xl text-ink">EventHub</p>
            <p className="mt-2 max-w-xs text-sm leading-6 text-muted">
              A ticket office for concerts, conferences, sport and theatre. Reserve your seats in a
              few considered steps.
            </p>
          </div>

          <div>
            <p className="meta-label">Navigate</p>
            <ul className="mt-3 space-y-2 text-sm text-ink-soft">
              <li>
                <Link to="/" className="hover:text-ink hover:underline">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-ink hover:underline">
                  Upcoming events
                </Link>
              </li>
              <li>
                <Link to="/bookings" className="hover:text-ink hover:underline">
                  My bookings
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-ink hover:underline">
                  Sign in
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="meta-label">Categories</p>
            <ul className="mt-3 space-y-2 text-sm text-ink-soft">
              {CATEGORIES.map((category) => (
                <li key={category}>
                  <Link to={`/categories/${category}`} className="hover:text-ink hover:underline">
                    {CATEGORY_META[category].label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="meta-label">About</p>
            <p className="mt-3 text-sm leading-6 text-muted">
              Built with React, Express and MongoDB. Seat counts are protected by database
              transactions, so a seat is never sold twice.
            </p>
          </div>
        </div>

        <div className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>© {new Date().getFullYear()} EventHub. Demonstration project.</p>
            <p>Photography via Unsplash.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
