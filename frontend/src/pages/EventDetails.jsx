import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { bookingsApi, eventsApi, getErrorMessage } from '../services/api.js';
import { formatCurrency, formatDateTime, hasStarted } from '../utils/format.js';
import { eventImage } from '../utils/images.js';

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
        <Link to="/events" className="text-sm font-semibold text-brass hover:text-brass-dark">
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
      <Link to="/events" className="text-sm font-semibold text-brass hover:text-brass-dark">
        ← Back to events
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <article className="space-y-8">
          <figure className="overflow-hidden rounded-xl border border-line bg-[#e9e4d8]">
            <img
              src={eventImage(event)}
              alt=""
              className="aspect-[16/9] w-full object-cover"
            />
          </figure>

          <header>
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow">{event.category}</span>
              <span aria-hidden="true" className="h-px w-8 bg-line" />
              <span className="text-xs text-muted">Ref. {event.eventCode}</span>
            </div>
            <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
              {event.name}
            </h1>
            <p className="mt-2 text-base text-muted">{event.venue}</p>
          </header>

          <dl className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2">
            <div className="bg-surface p-5">
              <dt className="meta-label">Date and time</dt>
              <dd className="mt-1.5 text-[15px] font-medium text-ink">
                {formatDateTime(event.dateTime)}
              </dd>
            </div>
            <div className="bg-surface p-5">
              <dt className="meta-label">Price per ticket</dt>
              <dd className="mt-1.5 text-[15px] font-medium text-ink">
                {formatCurrency(event.ticketPrice)}
              </dd>
            </div>
            <div className="bg-surface p-5">
              <dt className="meta-label">Seats available</dt>
              <dd className="mt-1.5 text-[15px] font-medium text-ink">{event.seatsAvailable}</dd>
            </div>
            <div className="bg-surface p-5">
              <dt className="meta-label">Category</dt>
              <dd className="mt-1.5 text-[15px] font-medium capitalize text-ink">{event.category}</dd>
            </div>
          </dl>

          <section className="card p-6">
            <h2 className="font-display text-2xl text-ink">Booking information</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-ink-soft">
              <li className="flex gap-3">
                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brass" />
                Seats are allocated from live availability, so the number shown is the number left.
              </li>
              <li className="flex gap-3">
                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brass" />
                The total is calculated and recorded when the booking is confirmed.
              </li>
              <li className="flex gap-3">
                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brass" />
                A confirmed booking can be cancelled from My bookings until the event begins.
              </li>
            </ul>
          </section>
        </article>

        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="font-display text-2xl text-ink">Book tickets</h2>
            <p className="text-sm text-muted">
              <span className="font-semibold text-ink">{formatCurrency(event.ticketPrice)}</span> / seat
            </p>
          </div>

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
            <div className="mt-5 space-y-4">
              <p className="text-sm leading-6 text-muted">
                Sign in to choose your seats. Your bookings and tickets are kept in one place.
              </p>
              <Link
                to="/login"
                state={{ from: `/events/${event.id}` }}
                className="inline-flex w-full items-center justify-center rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-paper transition hover:bg-ink/90"
              >
                Sign in to book
              </Link>
            </div>
          ) : null}

          {isAuthenticated && !started && !soldOut ? (
            <form onSubmit={handleBook} noValidate className="mt-5 space-y-4">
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
                <p className="mt-1.5 text-xs text-muted">
                  Whole numbers only, up to {event.seatsAvailable}.
                </p>
              </div>

              <dl className="space-y-2 rounded-md border border-line bg-paper/70 px-4 py-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Seats remaining</dt>
                  <dd className="font-medium text-ink">{event.seatsAvailable}</dd>
                </div>
                <div className="flex items-center justify-between border-t border-line pt-2">
                  <dt className="text-ink-soft">Estimated total</dt>
                  <dd className="font-semibold text-ink">
                    {formatCurrency(Number.isFinite(tickets) && tickets > 0 ? tickets * event.ticketPrice : 0)}
                  </dd>
                </div>
              </dl>
              <p className="text-xs leading-5 text-muted">
                The server confirms the final amount when the booking is saved.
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
