import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import CategoryCarousel from '../components/CategoryCarousel.jsx';
import CategoryNav from '../components/CategoryNav.jsx';
import EventRail from '../components/EventRail.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { CATEGORIES, CATEGORY_META } from '../constants.js';
import { eventsApi, getErrorMessage } from '../services/api.js';
import { categoryImage } from '../utils/images.js';

const RAIL_SIZE = 6;

export default function Home() {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const results = await Promise.all(
        CATEGORIES.map((category) =>
          eventsApi.search({ category, page: 1, limit: RAIL_SIZE })
        )
      );

      setSections(
        CATEGORIES.map((category, index) => ({
          category,
          ...CATEGORY_META[category],
          events: results[index].events,
          total: results[index].pagination.total,
        }))
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load the programme'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totalEvents = sections.reduce((sum, section) => sum + section.total, 0);

  const carouselCategories = CATEGORIES.map((category) => {
    const section = sections.find((item) => item.category === category);

    return {
      category,
      ...CATEGORY_META[category],
      image: categoryImage(category),
      total: section?.total,
    };
  });

  return (
    <div className="space-y-14">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Season 2027 · Ticket office</p>
            <h1 className="mt-2 max-w-2xl font-display text-4xl leading-tight text-ink sm:text-5xl">
              A season arranged by category
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-7 text-muted">
              Four programmes — concerts, conferences, sport and theatre — each collected on its
              own page, with live seat counts and a single considered booking flow.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/events"
              className="inline-flex items-center justify-center rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-paper transition hover:bg-ink/90"
            >
              Browse all events
            </Link>
            <CategoryNav />
          </div>
        </div>

        <dl className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-5">
          <div>
            <dt className="meta-label">Events</dt>
            <dd className="mt-1 font-display text-xl text-ink">
              {loading ? '—' : totalEvents}
            </dd>
          </div>
          <div>
            <dt className="meta-label">Categories</dt>
            <dd className="mt-1 font-display text-xl text-ink">{CATEGORIES.length}</dd>
          </div>
          <div>
            <dt className="meta-label">Booking</dt>
            <dd className="mt-1 font-display text-xl text-ink">Secured</dd>
          </div>
        </dl>
      </section>

      <CategoryCarousel categories={carouselCategories} />

      {error ? (
        <Alert type="error">
          {error}
          <button type="button" onClick={load} className="ml-2 font-semibold underline">
            Try again
          </button>
        </Alert>
      ) : null}

      {loading ? <PageLoader label="Loading the programme…" /> : null}

      {!loading && !error ? (
        <div className="space-y-14">
          {sections.map((section, index) => (
            <section
              key={section.category}
              aria-labelledby={`category-${section.category}-heading`}
              className={index > 0 ? 'border-t border-line pt-12' : ''}
            >
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">
                    {String(index + 1).padStart(2, '0')} · {section.total}{' '}
                    {section.total === 1 ? 'event' : 'events'}
                  </p>
                  <h2
                    id={`category-${section.category}-heading`}
                    className="mt-2 font-display text-3xl text-ink"
                  >
                    {section.label} programme
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-muted">{section.blurb}</p>
                </div>

                <Link
                  to={`/categories/${section.category}`}
                  className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-brass transition hover:text-brass-dark"
                >
                  View all {section.label.toLowerCase()}
                  <span aria-hidden="true">→</span>
                </Link>
              </div>

              {section.events.length > 0 ? (
                <div className="mt-6">
                  <EventRail events={section.events} label={section.label.toLowerCase()} />
                </div>
              ) : (
                <div className="mt-6 rounded-lg border border-dashed border-line bg-surface/60 px-6 py-10 text-center">
                  <p className="text-sm text-muted">
                    No upcoming {section.label.toLowerCase()} events are listed yet.
                  </p>
                  <Link
                    to="/events"
                    className="mt-3 inline-flex text-xs font-semibold uppercase tracking-[0.14em] text-brass hover:text-brass-dark"
                  >
                    Search the full programme
                  </Link>
                </div>
              )}
            </section>
          ))}
        </div>
      ) : null}

      <section className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="eyebrow">Complete programme</p>
          <h2 className="mt-2 font-display text-2xl text-ink">Looking for something specific?</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Search every category by name, venue, date or price, and filter the season in one
            place.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex shrink-0 items-center justify-center rounded-md border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-ink/30 hover:bg-paper"
        >
          Search all events
        </Link>
      </section>
    </div>
  );
}
