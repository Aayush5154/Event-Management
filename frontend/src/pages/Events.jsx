import { useEffect, useState } from 'react';

import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import EventCard from '../components/EventCard.jsx';
import Field, { SelectField } from '../components/Field.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { CATEGORIES } from '../constants.js';
import { eventsApi, getErrorMessage } from '../services/api.js';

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
    <div className="space-y-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">
            Discover
          </p>
          <h1 className="mt-1 font-display text-3xl text-white sm:text-4xl">Upcoming events</h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Find a show, pick your seats and book in a few clicks.
          </p>
        </div>
        {!loading && pagination ? (
          <p className="text-sm text-slate-400">
            {pagination.total} {pagination.total === 1 ? 'event' : 'events'} found
          </p>
        ) : null}
      </header>

      <form onSubmit={handleSearch} className="card space-y-4 p-5">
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

        <div className="flex flex-wrap gap-2">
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
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-slate-400">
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
