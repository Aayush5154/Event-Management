import { Link, useNavigate } from 'react-router-dom';

import Button from './Button.jsx';
import { ArrowRight } from './icons.jsx';
import { eventImage } from '../utils/images.js';
import { formatCurrency, formatDate, hasStarted } from '../utils/format.js';

export default function EventCard({ event }) {
  const navigate = useNavigate();
  const soldOut = event.seatsAvailable === 0;
  const started = hasStarted(event.dateTime);
  const unavailable = soldOut || started;

  const bookLabel = soldOut ? 'Sold out' : started ? 'Started' : 'Book';

  return (
    <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative bg-[#e9e4d8]">
        <img
          src={eventImage(event)}
          alt=""
          loading="lazy"
          className="h-48 w-full object-cover transition duration-500 group-hover:scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-ink/5 to-transparent" />

        <span className="absolute left-4 top-4 rounded-sm border border-white/40 bg-ink/45 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-sm">
          {event.category}
        </span>

        {unavailable ? (
          <span className="absolute right-4 top-4 rounded-sm border border-white/50 bg-paper/95 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
            {soldOut ? 'Sold out' : 'Started'}
          </span>
        ) : null}

        <p className="absolute bottom-4 left-4 text-xs font-medium tracking-wide text-white/90">
          {formatDate(event.dateTime)}
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h3 className="font-display text-xl leading-snug text-ink">{event.name}</h3>
          <p className="mt-1 text-sm text-muted">{event.venue}</p>
        </div>

        <dl className="mt-auto grid grid-cols-2 gap-3 border-t border-line pt-4">
          <div>
            <dt className="meta-label">Price</dt>
            <dd className="mt-1 text-sm font-semibold text-ink">{formatCurrency(event.ticketPrice)}</dd>
          </div>
          <div>
            <dt className="meta-label">Seats</dt>
            <dd className="mt-1 text-sm font-semibold text-ink">
              {event.seatsAvailable > 0 ? `${event.seatsAvailable} left` : 'None left'}
            </dd>
          </div>
        </dl>

        <div className="space-y-2">
          <Button
            className="w-full"
            disabled={unavailable}
            onClick={() => navigate(`/events/${event.id}`)}
          >
            {bookLabel}
          </Button>
          <Link
            to={`/events/${event.id}`}
            className="inline-flex w-full items-center justify-between rounded-md border border-line bg-paper/60 px-3.5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink transition hover:border-ink/30 hover:bg-paper"
          >
            View details
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
