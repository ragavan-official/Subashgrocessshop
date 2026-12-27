import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { getImageUrl } from '../../utils/format';

const AUTO_INTERVAL_MS = 4000;

function isSafeInternalLink(url) {
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//');
}

function isSafeExternalLink(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

function PosterCardWrapper({ link, className, tabIndex, ariaHidden, children }) {
  if (isSafeInternalLink(link)) {
    return (
      <Link
        to={link}
        tabIndex={tabIndex}
        aria-hidden={ariaHidden}
        className={className}
      >
        {children}
      </Link>
    );
  }
  if (isSafeExternalLink(link)) {
    return (
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={tabIndex}
        aria-hidden={ariaHidden}
        className={className}
      >
        {children}
      </a>
    );
  }
  return (
    <div aria-hidden={ariaHidden} className={className}>
      {children}
    </div>
  );
}

export default function DiscountPosterSection({ posters = [], loading = false }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);
  const touchDeltaX = useRef(0);

  const total = posters.length;

  useEffect(() => {
    setActive((cur) => (cur >= total ? 0 : cur));
  }, [total]);

  const goTo = useCallback(
    (idx) => {
      if (total <= 1) return;
      setActive(((idx % total) + total) % total);
    },
    [total]
  );

  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  useEffect(() => {
    if (paused || total <= 1) return undefined;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const timer = window.setInterval(() => {
      setActive((cur) => (cur + 1) % total);
    }, AUTO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, total]);

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    touchDeltaX.current = 0;
    setPaused(true);
  };

  const onTouchMove = (e) => {
    if (touchStartX.current === null) return;
    touchDeltaX.current = (e.touches[0]?.clientX ?? 0) - touchStartX.current;
  };

  const onTouchEnd = () => {
    if (touchStartX.current !== null && Math.abs(touchDeltaX.current) > 45) {
      if (touchDeltaX.current < 0) next();
      else prev();
    }
    touchStartX.current = null;
    touchDeltaX.current = 0;
    setPaused(false);
  };

  return (
    <section
      aria-label="Store heading and discount posters"
      className="w-full"
    >
      {/* Slim semantic H1 header bar preserving SEO without the bulky hero card */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-0.5 sm:mb-4">
        <h1 className="text-base font-extrabold tracking-tight text-[#123524] sm:text-xl md:text-2xl">
          Fresh Groceries Delivered Fast in Melapalayam
        </h1>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200/80 bg-white px-3 py-1 text-[11px] font-bold text-brand-700 shadow-sm sm:text-xs">
          <Zap className="h-3.5 w-3.5 text-accent-500" />
          Min order Rs.100 · Free delivery above Rs.499
        </span>
      </div>

      {/* Discount Poster Display */}
      {loading ? null : total === 1 ? (
        <PosterCardWrapper
          link={posters[0].link}
          className="group block overflow-hidden rounded-2xl border border-white/90 bg-white shadow-[0_10px_28px_rgba(18,53,36,0.10)] transition-shadow hover:shadow-[0_16px_36px_rgba(22,163,74,0.16)] sm:rounded-3xl"
        >
          <div className="flex w-full items-center justify-center bg-white">
            <img
              src={getImageUrl(posters[0].imageUrl)}
              alt={posters[0].title || 'Discount offer at Subash Groceries Shop'}
              loading="eager"
              decoding="async"
              draggable={false}
              className="mx-auto block max-h-[460px] w-full select-none object-contain transition-transform duration-500 group-hover:scale-[1.01]"
            />
          </div>
          {posters[0].subtitle && (
            <div className="border-t border-brand-100 bg-[#F7FDF3] px-4 py-2 text-center text-xs font-bold text-[#123524] sm:text-sm">
              {posters[0].subtitle}
            </div>
          )}
        </PosterCardWrapper>
      ) : total > 1 ? (
        <div
          aria-roledescription="carousel"
          aria-label="Discount offer posters"
          className="relative"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="overflow-hidden rounded-2xl border border-white/90 bg-white shadow-[0_10px_28px_rgba(18,53,36,0.10)] sm:rounded-3xl">
            <div
              className="flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
              style={{ transform: `translate3d(-${active * 100}%, 0, 0)` }}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            >
              {posters.map((poster, idx) => (
                <div key={poster._id} className="w-full shrink-0">
                  <PosterCardWrapper
                    link={poster.link}
                    tabIndex={idx === active ? 0 : -1}
                    ariaHidden={idx !== active}
                    className="group block w-full focus:outline-none"
                  >
                    <div className="flex aspect-[16/8] max-h-[420px] w-full items-center justify-center bg-white sm:aspect-[21/9]">
                      <img
                        src={getImageUrl(poster.imageUrl)}
                        alt={poster.title || 'Discount offer at Subash Groceries Shop'}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                        draggable={false}
                        className="h-full w-full select-none object-contain transition-transform duration-500 group-hover:scale-[1.01]"
                      />
                    </div>
                    {poster.subtitle && (
                      <div className="border-t border-brand-100 bg-[#F7FDF3] px-4 py-2 text-center text-xs font-bold text-[#123524] sm:text-sm">
                        {poster.subtitle}
                      </div>
                    )}
                  </PosterCardWrapper>
                </div>
              ))}
            </div>
          </div>

          {/* Prev / Next Controls */}
          <button
            type="button"
            onClick={prev}
            aria-label="Previous discount poster"
            className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-brand-200/80 bg-white/95 text-[#123524] shadow-md transition hover:scale-105 hover:bg-white sm:left-3 sm:h-9 sm:w-9"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={next}
            aria-label="Next discount poster"
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-brand-200/80 bg-white/95 text-[#123524] shadow-md transition hover:scale-105 hover:bg-white sm:right-3 sm:h-9 sm:w-9"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {/* Pagination Dots */}
          <div
            className="mt-2.5 flex items-center justify-center gap-1.5"
            role="tablist"
            aria-label="Choose discount poster"
          >
            {posters.map((poster, idx) => {
              const isCurrent = idx === active;
              return (
                <button
                  key={poster._id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Poster ${idx + 1} of ${total}`}
                  onClick={() => goTo(idx)}
                  className={`h-2 rounded-full transition-[width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isCurrent
                      ? 'w-7 bg-brand-600 shadow-sm'
                      : 'w-2 bg-brand-200 hover:bg-brand-400'
                  }`}
                />
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
