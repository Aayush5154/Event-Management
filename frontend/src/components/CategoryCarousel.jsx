import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { ArrowRight } from './icons.jsx';

const AUTOPLAY_MS = 6500;

function pad(value) {
  return String(value).padStart(2, '0');
}

/**
 * A formal category carousel.
 *
 * The category photographs cross-fade while the caption and link follow the
 * active slide. It advances on its own, stops while the reader hovers or
 * focuses inside it, and honours prefers-reduced-motion.
 */
export default function CategoryCarousel({ categories }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);
  const count = categories.length;

  useEffect(() => {
    setActive(0);
  }, [count]);

  useEffect(() => {
    if (paused || count < 2) {
      return undefined;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % count);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(timer);
  }, [paused, count]);

  if (count === 0) {
    return null;
  }

  const current = categories[active];

  function go(step) {
    setActive((index) => (index + step + count) % count);
  }

  function handleTouchStart(event) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
    setPaused(true);
  }

  function handleTouchEnd(event) {
    const start = touchStartX.current;
    const end = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    setPaused(false);

    if (start === null || end === undefined) {
      return;
    }

    const distance = end - start;

    if (Math.abs(distance) > 40) {
      go(distance < 0 ? 1 : -1);
    }
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Browse the programme by category"
      className="card relative touch-pan-y overflow-hidden bg-ink"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative min-h-[380px] sm:min-h-[420px]">
        {categories.map((category, index) => (
          <img
            key={category.category}
            src={category.image}
            alt=""
            aria-hidden="true"
            loading={index === 0 ? 'eager' : 'lazy'}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              index === active ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}

        <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/55 to-ink/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />

        <div className="relative flex min-h-[380px] flex-col justify-between p-6 sm:min-h-[420px] sm:p-9">
          <div className="flex items-start justify-between gap-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-white/70">
              Four programmes
            </p>
            <p className="font-display text-sm text-white/80">
              {pad(active + 1)} <span className="text-white/40">/ {pad(count)}</span>
            </p>
          </div>

          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brass-soft">
              {typeof current.total === 'number'
                ? `${current.total} upcoming ${current.total === 1 ? 'event' : 'events'}`
                : 'Category'}
            </p>
            <h2 className="mt-3 font-display text-4xl leading-tight text-white sm:text-5xl">
              {current.label}
            </h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-white/75">{current.blurb}</p>

            <Link
              to={`/categories/${current.category}`}
              className="mt-6 inline-flex items-center gap-2 rounded-md border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm transition hover:border-white/60 hover:bg-white/20"
            >
              Explore {current.label.toLowerCase()}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2" role="tablist" aria-label="Choose a category">
              {categories.map((category, index) => (
                <button
                  key={category.category}
                  type="button"
                  role="tab"
                  aria-selected={index === active}
                  aria-label={`Show ${category.label}`}
                  onClick={() => setActive(index)}
                  className={`h-1.5 rounded-full transition-all ${
                    index === active ? 'w-8 bg-brass-soft' : 'w-3 bg-white/35 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous category"
                onClick={() => go(-1)}
                className="grid h-10 w-10 place-items-center rounded-full border border-white/30 text-white transition hover:border-white/60 hover:bg-white/10"
              >
                <ArrowRight className="h-4 w-4 rotate-180" />
              </button>
              <button
                type="button"
                aria-label="Next category"
                onClick={() => go(1)}
                className="grid h-10 w-10 place-items-center rounded-full border border-white/30 text-white transition hover:border-white/60 hover:bg-white/10"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
