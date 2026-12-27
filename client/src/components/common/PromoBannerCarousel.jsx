import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const BANNERS = [
  {
    src: '/banners/01-fresh-veg-fruits.webp',
    alt: 'Fresh Vegetables and Fruits — Farm Fresh, Delivered Fast at Subash Groceries Shop',
    to: '/products?category=Vegetables',
  },
  {
    src: '/banners/02-grocery-grains.webp',
    alt: 'Grocery — Atta, Rice, Pulses and Grains at Subash Groceries Shop',
    to: '/products',
  },
  {
    src: '/banners/03-beauty-care.webp',
    alt: 'Beauty and Care — Talcum Powders, Soaps and Shampoo at Subash Groceries Shop',
    to: '/products?category=Household&subcategory=Personal%20Care%20%26%20Fresh',
  },
  {
    src: '/banners/04-dairy-bakery.webp',
    alt: 'Dairy and Bakery — Milk, Bread, Paneer and More at Subash Groceries Shop',
    to: '/products?category=Dairy',
  },
  {
    src: '/banners/05-dry-fruits-nuts.webp',
    alt: 'Dry Fruits and Nuts — Almonds, Cashews, Pistachios and More at Subash Groceries Shop',
    to: '/products?category=Snacks&subcategory=Dry%20Fruits%20%26%20Nuts',
  },
  {
    src: '/banners/06-masala-spices.webp',
    alt: 'Masala and Spices — Turmeric, Chilli, Garam Masala and More at Subash Groceries Shop',
    to: '/products',
  },
  {
    src: '/banners/07-snacks-beverages.webp',
    alt: 'Snacks and Beverages — Chips, Biscuits, Juices and More at Subash Groceries Shop',
    to: '/products?category=Snacks',
  },
  {
    src: '/banners/08-pooja-essentials.webp',
    alt: 'Pooja Essentials — Diya, Agarbatti, Camphor and More at Subash Groceries Shop',
    to: '/products?category=Household',
  },
];

const AUTO_INTERVAL_MS = 4500;

export default function PromoBannerCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);
  const touchDeltaX = useRef(0);
  const total = BANNERS.length;

  const goTo = useCallback(
    (idx) => {
      setActive(((idx % total) + total) % total);
    },
    [total]
  );

  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  useEffect(() => {
    if (paused) return undefined;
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
      aria-label="Featured store promotions"
      aria-roledescription="carousel"
      className="my-5 sm:my-7"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/90 bg-white shadow-[0_14px_34px_rgba(18,53,36,0.12)] sm:rounded-3xl">
        {/* Sliding GPU Track */}
        <div
          className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          style={{ transform: `translate3d(-${active * 100}%, 0, 0)` }}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          {BANNERS.map((banner, idx) => (
            <Link
              key={banner.src}
              to={banner.to}
              tabIndex={idx === active ? 0 : -1}
              aria-hidden={idx !== active}
              className="block w-full shrink-0 overflow-hidden focus:outline-none"
            >
              <div className="relative aspect-[22/10] w-full bg-[#F7FDF3]">
                <img
                  src={banner.src}
                  alt={banner.alt}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  draggable={false}
                  className="h-full w-full select-none object-cover object-center"
                />
              </div>
            </Link>
          ))}
        </div>

        {/* Previous / Next Controls */}
        <button
          type="button"
          onClick={prev}
          aria-label="Previous banner"
          className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-brand-200/80 bg-white/90 text-[#123524] shadow-md transition hover:scale-105 hover:bg-white sm:left-4 sm:h-10 sm:w-10"
        >
          <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>

        <button
          type="button"
          onClick={next}
          aria-label="Next banner"
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-brand-200/80 bg-white/90 text-[#123524] shadow-md transition hover:scale-105 hover:bg-white sm:right-4 sm:h-10 sm:w-10"
        >
          <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      </div>

      {/* Pagination Dots */}
      <div
        className="mt-2.5 flex items-center justify-center gap-1.5 sm:mt-3"
        role="tablist"
        aria-label="Choose banner slide"
      >
        {BANNERS.map((banner, idx) => {
          const isCurrent = idx === active;
          return (
            <button
              key={banner.src}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              aria-label={`Slide ${idx + 1} of ${total}`}
              onClick={() => goTo(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                isCurrent
                  ? 'w-7 bg-brand-600 shadow-sm'
                  : 'w-2 bg-brand-200 hover:bg-brand-400'
              }`}
            />
          );
        })}
      </div>
    </section>
  );
}
