import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { STATUS_STYLES } from '../constants.js';
import { bookingsApi, getErrorMessage } from '../services/api.js';
import { formatCurrency, formatDate, formatDateTime, hasStarted } from '../utils/format.js';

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
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">Your tickets</p>
        <h1 className="mt-1 font-display text-3xl text-white sm:text-4xl">My bookings</h1>
        <p className="mt-2 text-sm text-slate-400">
          Cancel a confirmed booking before the event starts to free the seats.
        </p>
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
              className="rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-semibold text-ink-950 hover:bg-gold-300"
            >
              Browse events
            </Link>
          }
        />
      ) : null}

      {!loading && bookings.length > 0 ? (
        <ul className="space-y-4">
          {bookings.map((booking) => {
            const event = booking.event;
            const started = event ? hasStarted(event.dateTime) : true;
            const cancellable = booking.status === 'confirmed' && !started;

            return (
              <li key={booking.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                          STATUS_STYLES[booking.status] || 'border-white/15 text-slate-300'
                        }`}
                      >
                        {booking.status}
                      </span>
                      {started && booking.status === 'confirmed' ? (
                        <span className="text-xs text-slate-500">Event has started</span>
                      ) : null}
                    </div>

                    <h2 className="mt-2 font-display text-xl text-white">
                      {event ? event.name : 'Event no longer available'}
                    </h2>
                    <p className="text-sm text-slate-400">
                      {event ? `${event.venue} · ${formatDateTime(event.dateTime)}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Booked on {formatDate(booking.bookingDate)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm text-slate-400">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="font-display text-2xl text-gold-300">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                  {event ? (
                    <Link
                      to={`/events/${event.id}`}
                      className="text-sm font-semibold text-slate-300 hover:text-white"
                    >
                      View event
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
