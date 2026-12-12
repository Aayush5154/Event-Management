import { NavLink } from 'react-router-dom';

import { CATEGORIES, CATEGORY_META } from '../constants.js';

const baseClass =
  'rounded-full border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition';

function linkClass(isActive) {
  return `${baseClass} ${
    isActive
      ? 'border-ink bg-ink text-paper'
      : 'border-line bg-surface text-ink-soft hover:border-ink/30 hover:text-ink'
  }`;
}

/**
 * A compact category switcher.
 * Pass the active category, or an empty string to highlight "All events".
 * Omit `active` on pages where no category is selected.
 */
export default function CategoryNav({ active }) {
  return (
    <nav aria-label="Event categories" className="flex flex-wrap items-center gap-2">
      <NavLink to="/events" className={() => linkClass(active === '')}>
        All events
      </NavLink>

      {CATEGORIES.map((category) => (
        <NavLink
          key={category}
          to={`/categories/${category}`}
          className={() => linkClass(active === category)}
        >
          {CATEGORY_META[category].label}
        </NavLink>
      ))}
    </nav>
  );
}
