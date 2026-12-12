import { useEffect, useState } from 'react';

import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import CategoryNav from '../components/CategoryNav.jsx';
import EmptyState from '../components/EmptyState.jsx';
import EventCard from '../components/EventCard.jsx';
import Field, { SelectField } from '../components/Field.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { CATEGORIES } from '../constants.js';
import { eventsApi, getErrorMessage } from '../services/api.js';
import { HERO_IMAGE } from '../utils/images.js';

const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

const PAGE_SIZE = 9;

/** Only filled filters are sent, so the URL stays short and readable. */
function buildParams(filters, page) {
  const params = { page, limit: PAGE_SIZE };

  Object.entries(filters).forEach(([key, value]) => {
    if (value) {
      params[key] = value;
    }
  });

  return params;
}

const categoryOptions = [
  { value: '', label: 'All categories' },
  ...CATEGORIES.map((category) => ({ value: category, label: category })),
];

export default function Events() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ events: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      const params = buildParams(applied, page);
      const usesSearch = Object.values(applied).some(Boolean);

      try {
        const data = usesSearch
          ? await eventsApi.search(params)
          : await eventsApi.list(params);

        if (active) {
          setResult(data);
        }
      } catch (requestError) {
        if (active) {
          setError(getErrorMessage(requestError, 'Could not load events'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [applied, page]);

  function update(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setApplied(filters);
  }

  function handleClear() {
    setFilters(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setPage(1);
  }

  const { events, pagination } = result;
  const hasFilters = Object.values(applied).some(Boolean);
  const totalPages = pagination?.totalPages || 0;

  return (
    <div className="space-y-10">
      <section className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="eyebrow">Season programme</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl">
            Upcoming events
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-7 text-muted">
            Browse the season, compare venues and reserve your seats. Every booking is confirmed
            against live availability.
          </p>

          <dl className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-5">
            <div>
              <dt className="meta-label">Events</dt>
              <dd className="mt-1 font-display text-xl text-ink">
                {pagination ? pagination.total : '—'}
              </dd>
            </div>
            <div>
              <dt className="meta-label">Venues</dt>
              <dd className="mt-1 font-display text-xl text-ink">Verified</dd>
            </div>
            <div>
              <dt className="meta-label">Booking</dt>
              <dd className="mt-1 font-display text-xl text-ink">Secured</dd>
            </div>
          </dl>
        </div>

        <figure className="relative overflow-hidden rounded-xl border border-line bg-[#e9e4d8]">
          <img
            src={HERO_IMAGE}
            alt="Audience seated in a grand, ornate theatre"
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
          <figcaption className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 text-white">
            <span className="font-display text-lg leading-snug">The season at a glance</span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80">
              Season 2027
            </span>
          </figcaption>
        </figure>
      </section>

      <div className="flex flex-col gap-3 border-y border-line py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="meta-label">Browse by category</p>
        <CategoryNav active={applied.category} />
      </div>

      <form onSubmit={handleSearch} className="card space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-4">
          <h2 className="font-display text-xl text-ink">Search the programme</h2>
          {!loading && pagination ? (
            <p className="text-xs text-muted">
              {pagination.total} {pagination.total === 1 ? 'event' : 'events'} found
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            label="Search by name"
            name="name"
            placeholder="e.g. Rock Night"
            value={filters.name}
            onChange={(event) => update('name', event.target.value)}
            className="lg:col-span-2"
          />
          <Field
            label="Venue"
            name="venue"
            placeholder="e.g. Hyderabad"
            value={filters.venue}
            onChange={(event) => update('venue', event.target.value)}
          />
          <SelectField
            label="Category"
            name="category"
            options={categoryOptions}
            value={filters.category}
            onChange={(event) => update('category', event.target.value)}
          />
          <Field
            label="From date"
            type="date"
            name="startDate"
            value={filters.startDate}
            onChange={(event) => update('startDate', event.target.value)}
          />
          <Field
            label="To date"
            type="date"
            name="endDate"
            value={filters.endDate}
            onChange={(event) => update('endDate', event.target.value)}
          />
          <Field
            label="Min price"
            type="number"
            min="0"
            name="minPrice"
            placeholder="0"
            value={filters.minPrice}
            onChange={(event) => update('minPrice', event.target.value)}
          />
          <Field
            label="Max price"
            type="number"
            min="0"
            name="maxPrice"
            placeholder="5000"
            value={filters.maxPrice}
            onChange={(event) => update('maxPrice', event.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <Button type="submit">Search events</Button>
          <Button type="button" variant="secondary" onClick={handleClear}>
            Clear filters
          </Button>
        </div>
      </form>

      {error ? (
        <Alert type="error">
          {error}
          <button
            type="button"
            onClick={() => setApplied({ ...applied })}
            className="ml-2 font-semibold underline"
          >
            Try again
          </button>
        </Alert>
      ) : null}

      {loading ? <PageLoader label="Loading events…" /> : null}

      {!loading && !error && events.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No events match your filters' : 'No upcoming events yet'}
          message={
            hasFilters
              ? 'Try a different name, venue, category, date or price range.'
              : 'Check back soon. New events will appear here.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={handleClear}>
                Clear filters
              </Button>
            ) : null
          }
        />
      ) : null}

      {!loading && events.length > 0 ? (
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
    </div>
  );
}
