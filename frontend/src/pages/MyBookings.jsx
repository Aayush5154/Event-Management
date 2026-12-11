import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { ArrowRight } from '../components/icons.jsx';
import { STATUS_STYLES } from '../constants.js';
import { bookingsApi, getErrorMessage } from '../services/api.js';
import { formatCurrency, formatDate, formatDateTime, hasStarted } from '../utils/format.js';
import { eventImage } from '../utils/images.js';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setBookings(await bookingsApi.mine());
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load your bookings'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function handleCancel(bookingId) {
    setNotice('');
    setError('');
    setCancellingId(bookingId);

    try {
      await bookingsApi.cancel(bookingId);
      setNotice('Your booking is cancelled and the seats are free again.');
      // Reload, so the status shown is the one saved on the server.
      await loadBookings();
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not cancel this booking'));
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Your tickets</p>
          <h1 className="mt-2 font-display text-4xl text-ink sm:text-5xl">My bookings</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
            Review your reservations. A confirmed booking can be cancelled before the event starts
            to free the seats.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-sm font-semibold text-brass hover:text-brass-dark"
        >
          Browse events <ArrowRight />
        </Link>
      </header>

      <Alert type="error">{error}</Alert>
      <Alert type="success">{notice}</Alert>

      {loading ? <PageLoader label="Loading your bookings…" /> : null}

      {!loading && !error && bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          message="Find an event you like and book your first seats."
          action={
            <Link
              to="/events"
              className="rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-paper transition hover:bg-ink/90"
            >
              Browse events
            </Link>
          }
        />
      ) : null}

      {!loading && bookings.length > 0 ? (
        <ul className="space-y-5">
          {bookings.map((booking) => {
            const event = booking.event;
            const started = event ? hasStarted(event.dateTime) : true;
            const cancellable = booking.status === 'confirmed' && !started;

            return (
              <li key={booking.id} className="card overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-stretch sm:p-5">
                  <div className="h-36 w-full shrink-0 overflow-hidden rounded-md bg-[#e9e4d8] sm:h-auto sm:w-48">
                    <img
                      src={eventImage(event)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 py-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-sm border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${
                          STATUS_STYLES[booking.status] || 'border-line text-ink-soft'
                        }`}
                      >
                        {booking.status}
                      </span>
                      {started && booking.status === 'confirmed' ? (
                        <span className="text-xs text-muted">Event has started</span>
                      ) : null}
                    </div>

                    <h2 className="mt-2.5 font-display text-2xl leading-snug text-ink">
                      {event ? event.name : 'Event no longer available'}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {event ? `${event.venue} · ${formatDateTime(event.dateTime)}` : ''}
                    </p>
                    <p className="mt-2 text-xs text-muted">
                      Booked on {formatDate(booking.bookingDate)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-row items-end justify-between gap-4 border-t border-line pt-3 sm:w-44 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                    <p className="text-sm text-muted">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="font-display text-2xl text-ink">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 border-t border-line bg-paper/60 px-4 py-3 sm:px-5">
                  {event ? (
                    <Link
                      to={`/events/${event.id}`}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-brass hover:text-brass-dark"
                    >
                      View event <ArrowRight />
                    </Link>
                  ) : null}

                  <Button
                    variant="danger"
                    size="sm"
                    className="ml-auto"
                    onClick={() => handleCancel(booking.id)}
                    loading={cancellingId === booking.id}
                    disabled={!cancellable}
                  >
                    {booking.status === 'cancelled' ? 'Cancelled' : 'Cancel booking'}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
