import { Link } from 'react-router-dom';

import { formatCurrency, formatDate, hasStarted } from '../utils/format.js';

const CATEGORY_GRADIENTS = {
  concert: 'from-fuchsia-500/30 via-purple-500/10 to-transparent',
  conference: 'from-sky-500/30 via-cyan-500/10 to-transparent',
  sports: 'from-emerald-500/30 via-lime-500/10 to-transparent',
  theatre: 'from-amber-500/30 via-orange-500/10 to-transparent',
};

export default function EventCard({ event }) {
  const soldOut = event.seatsAvailable === 0;
  const started = hasStarted(event.dateTime);
  const unavailable = soldOut || started;

  return (
    <article className="card group flex flex-col overflow-hidden transition hover:border-white/20 hover:shadow-xl hover:shadow-black/30">
      <div
        className={`relative flex h-24 items-end bg-gradient-to-br ${
          CATEGORY_GRADIENTS[event.category] || 'from-white/10 to-transparent'
        } p-4`}
      >
        <span className="rounded-full border border-white/15 bg-black/30 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-200">
          {event.category}
        </span>
        {unavailable ? (
          <span className="ml-auto rounded-full border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-rose-100">
            {soldOut ? 'Sold out' : 'Started'}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gold-300">
            {formatDate(event.dateTime)}
          </p>
          <h3 className="mt-1 font-display text-xl leading-snug text-white">{event.name}</h3>
          <p className="mt-1 text-sm text-slate-400">{event.venue}</p>
        </div>

        <dl className="mt-auto grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-sm">
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-500">Price</dt>
            <dd className="font-semibold text-slate-100">{formatCurrency(event.ticketPrice)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-500">Seats</dt>
            <dd className="font-semibold text-slate-100">
              {event.seatsAvailable > 0 ? `${event.seatsAvailable} left` : 'None left'}
            </dd>
          </div>
        </dl>

        <Link
          to={`/events/${event.id}`}
          className={`inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            unavailable
              ? 'border border-white/10 bg-white/5 text-slate-400'
              : 'bg-gold-400 text-ink-950 hover:bg-gold-300'
          }`}
        >
          {started ? 'View details' : soldOut ? 'View details' : 'Book tickets'}
        </Link>
      </div>
    </article>
  );
}
