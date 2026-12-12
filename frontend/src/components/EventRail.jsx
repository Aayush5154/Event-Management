import { useEffect, useRef, useState } from 'react';

import EventCard from './EventCard.jsx';
import { ArrowRight } from './icons.jsx';

const arrowClass =
  'absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface text-ink shadow-sm transition hover:border-ink/30 disabled:cursor-not-allowed disabled:opacity-30 sm:grid';

/**
 * A horizontal, snap-scrolling rail of event cards.
 * The arrows are a convenience; the rail also scrolls by touch, trackpad and
 * keyboard like any other scroll container.
 */
export default function EventRail({ events, label }) {
  const trackRef = useRef(null);
  const [canPrevious, setCanPrevious] = useState(false);
  const [canNext, setCanNext] = useState(false);

  function updateControls() {
    const track = trackRef.current;

    if (!track) {
      return;
    }

    setCanPrevious(track.scrollLeft > 4);
    setCanNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 4);
  }

  useEffect(() => {
    updateControls();
    window.addEventListener('resize', updateControls);

    return () => window.removeEventListener('resize', updateControls);
  }, [events]);

  function scrollBy(step) {
    const track = trackRef.current;

    if (track) {
      track.scrollBy({ left: step * track.clientWidth * 0.9, behavior: 'smooth' });
    }
  }

  return (
    <div className="relative">
      {canPrevious ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-paper to-transparent sm:hidden"
        />
      ) : null}

      <button
        type="button"
        aria-label={`Scroll ${label} left`}
        disabled={!canPrevious}
        onClick={() => scrollBy(-1)}
        className={`${arrowClass} -left-4`}
      >
        <ArrowRight className="h-4 w-4 rotate-180" />
      </button>

      <ul
        ref={trackRef}
        aria-label={`${label} events`}
        onScroll={updateControls}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {events.map((event) => (
          <li
            key={event.id}
            className="w-[280px] shrink-0 snap-start sm:w-[320px] lg:w-[calc((100%-2.5rem)/3)]"
          >
            <EventCard event={event} />
          </li>
        ))}
      </ul>

      {canNext ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-paper to-transparent sm:hidden"
        />
      ) : null}

      <button
        type="button"
        aria-label={`Scroll ${label} right`}
        disabled={!canNext}
        onClick={() => scrollBy(1)}
        className={`${arrowClass} -right-4`}
      >
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
