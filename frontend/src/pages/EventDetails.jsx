import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { bookingsApi, eventsApi, getErrorMessage } from '../services/api.js';
import { formatCurrency, formatDateTime, hasStarted } from '../utils/format.js';

export default function EventDetails() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [quantity, setQuantity] = useState('1');
  const [bookingError, setBookingError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    try {
      setEvent(await eventsApi.get(id));
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Could not load this event'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  if (loading) {
    return <PageLoader label="Loading event details…" />;
  }

  if (loadError) {
    return (
      <div className="space-y-4">
        <Alert type="error">{loadError}</Alert>
        <Link to="/events" className="text-sm font-semibold text-gold-300 hover:text-gold-400">
          ← Back to events
        </Link>
      </div>
    );
  }

  if (!event) {
    return null;
  }

  const started = hasStarted(event.dateTime);
  const soldOut = event.seatsAvailable === 0;
  const tickets = Number(quantity);
  const ticketsValid = Number.isInteger(tickets) && tickets >= 1 && tickets <= event.seatsAvailable;

  async function handleBook(submitEvent) {
    submitEvent.preventDefault();
    setBookingError('');
    setConfirmation(null);

    if (!Number.isInteger(tickets) || tickets < 1) {
      setBookingError('Enter a whole number of at least 1 ticket.');
      return;
    }

    if (tickets > event.seatsAvailable) {
      setBookingError(`Only ${event.seatsAvailable} seats are available.`);
      return;
    }

    setSubmitting(true);

    try {
      const booking = await bookingsApi.book(event.id, tickets);
      setConfirmation(booking);
      setQuantity('1');
      // Reload, so the seat count on this page matches the server.
      await loadEvent();
    } catch (error) {
      setBookingError(getErrorMessage(error, 'Could not complete your booking'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link to="/events" className="text-sm font-semibold text-gold-300 hover:text-gold-400">
        ← Back to events
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <article className="card overflow-hidden">
          <div className="bg-gradient-to-br from-gold-400/20 via-white/5 to-transparent p-6 sm:p-8">
            <span className="rounded-full border border-white/15 bg-black/25 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-200">
              {event.category}
            </span>
            <h1 className="mt-4 font-display text-3xl text-white sm:text-4xl">{event.name}</h1>
            <p className="mt-2 text-slate-300">{event.venue}</p>
          </div>

          <dl className="grid gap-4 border-t border-white/10 p-6 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500">Date and time</dt>
              <dd className="mt-1 font-medium text-slate-100">{formatDateTime(event.dateTime)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500">Price per ticket</dt>
              <dd className="mt-1 font-medium text-slate-100">{formatCurrency(event.ticketPrice)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500">Seats available</dt>
              <dd className="mt-1 font-medium text-slate-100">{event.seatsAvailable}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500">Event code</dt>
              <dd className="mt-1 font-medium text-slate-100">{event.eventCode}</dd>
            </div>
          </dl>
        </article>

        <aside className="card h-fit p-6">
          <h2 className="font-display text-2xl text-white">Book tickets</h2>

          {started ? (
            <Alert type="error" className="mt-4">
              This event has already started, so tickets cannot be booked.
            </Alert>
          ) : null}

          {!started && soldOut ? (
            <Alert type="error" className="mt-4">
              This event is sold out.
            </Alert>
          ) : null}

          {!isAuthenticated ? (
            <div className="mt-4 space-y-3">
              <p className="text-sm text-slate-400">Sign in to choose your seats.</p>
              <Link
                to="/login"
                state={{ from: `/events/${event.id}` }}
                className="inline-flex w-full items-center justify-center rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-semibold text-ink-950 hover:bg-gold-300"
              >
                Sign in to book
              </Link>
            </div>
          ) : null}

          {isAuthenticated && !started && !soldOut ? (
            <form onSubmit={handleBook} noValidate className="mt-4 space-y-4">
              <Alert type="error">{bookingError}</Alert>
              <Alert type="success">
                {confirmation
                  ? `Booked ${confirmation.tickets} ticket(s) for ${formatCurrency(
                      confirmation.totalPrice
                    )}. Your booking is confirmed.`
                  : ''}
              </Alert>

              <div>
                <label htmlFor="tickets" className="field-label">
                  Number of tickets
                </label>
                <input
                  id="tickets"
                  name="tickets"
                  type="number"
                  min="1"
                  max={event.seatsAvailable}
                  step="1"
                  className="field-input"
                  value={quantity}
                  onChange={(inputEvent) => setQuantity(inputEvent.target.value)}
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  Whole numbers only, up to {event.seatsAvailable}.
                </p>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <span className="text-sm text-slate-300">Estimated total</span>
                <span className="font-semibold text-white">
                  {formatCurrency(Number.isFinite(tickets) && tickets > 0 ? tickets * event.ticketPrice : 0)}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                The server calculates the final amount when the booking is saved.
              </p>

              <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={!ticketsValid}>
                Confirm booking
              </Button>
            </form>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
