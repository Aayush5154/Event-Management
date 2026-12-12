import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import CategoryNav from '../components/CategoryNav.jsx';
import EmptyState from '../components/EmptyState.jsx';
import EventCard from '../components/EventCard.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { CATEGORY_META } from '../constants.js';
import { eventsApi, getErrorMessage } from '../services/api.js';
import { categoryImage } from '../utils/images.js';

const PAGE_SIZE = 9;

export default function CategoryEvents() {
  const { category } = useParams();
  const meta = CATEGORY_META[category];

  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ events: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setPage(1);
  }, [category]);

  useEffect(() => {
    if (!meta) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError('');

    eventsApi
      .search({ category, page, limit: PAGE_SIZE })
      .then((data) => {
        if (active) {
          setResult(data);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getErrorMessage(requestError, 'Could not load this category'));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [category, meta, page, attempt]);

  if (!meta) {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center sm:p-10">
        <p className="eyebrow">Unknown category</p>
        <h1 className="mt-3 font-display text-3xl text-ink">Category not found</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          The programme is arranged into concerts, conferences, sport and theatre. Choose one of
          those categories to continue.
        </p>
        <div className="mt-6 flex justify-center">
          <CategoryNav />
        </div>
        <Link
          to="/"
          className="mt-6 inline-flex text-xs font-semibold uppercase tracking-[0.14em] text-brass hover:text-brass-dark"
        >
          ← Back to home
        </Link>
      </div>
    );
  }

  const { events, pagination } = result;
  const totalPages = pagination?.totalPages || 0;

  return (
    <div className="space-y-10">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link to="/" className="hover:text-ink hover:underline">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link to="/events" className="hover:text-ink hover:underline">
          Events
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{meta.label}</span>
      </nav>

      <section className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="eyebrow">Category programme</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl">
            {meta.label}
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-7 text-muted">{meta.blurb}</p>
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
            {loading ? '—' : pagination?.total ?? 0} upcoming{' '}
            {pagination?.total === 1 ? 'event' : 'events'}
          </p>

          <div className="mt-6">
            <CategoryNav active={category} />
          </div>
        </div>

        <figure className="relative overflow-hidden rounded-xl border border-line bg-[#e9e4d8]">
          <img
            src={categoryImage(category)}
            alt={`${meta.label} at EventHub`}
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
          <figcaption className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 text-white">
            <span className="font-display text-lg leading-snug">{meta.label} programme</span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80">
              Season 2027
            </span>
          </figcaption>
        </figure>
      </section>

      {error ? (
        <Alert type="error">
          {error}
          <button
            type="button"
            onClick={() => setAttempt((current) => current + 1)}
            className="ml-2 font-semibold underline"
          >
            Try again
          </button>
        </Alert>
      ) : null}

      {loading ? <PageLoader label={`Loading ${meta.label.toLowerCase()}…`} /> : null}

      {!loading && !error && events.length === 0 ? (
        <EmptyState
          title={`No upcoming ${meta.label.toLowerCase()} events`}
          message="New dates are added through the season. Search the full programme in the meantime."
          action={
            <Link
              to="/events"
              className="inline-flex rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-paper transition hover:bg-ink/90"
            >
              Browse all events
            </Link>
          }
        />
      ) : null}

      {!loading && !error && events.length > 0 ? (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-center gap-4">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </Button>
              <span className="text-xs uppercase tracking-[0.14em] text-muted">
                Page {pagination.page} of {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      ) : null}

      <div className="border-t border-line pt-6">
        <Link
          to="/events"
          className="text-xs font-semibold uppercase tracking-[0.14em] text-brass hover:text-brass-dark"
        >
          ← Search the full programme
        </Link>
      </div>
    </div>
  );
}
