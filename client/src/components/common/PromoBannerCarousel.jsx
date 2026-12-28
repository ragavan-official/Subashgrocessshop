import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const BANNERS = [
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

const AUTO_INTERVAL_MS = 3000;

export default function PromoBannerCarousel() {
  const [perSlide, setPerSlide] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(min-width: 640px)').matches ? 2 : 1
  );
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);
  const touchDeltaX = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = (e) => setPerSlide(e.matches ? 2 : 1);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const slides = useMemo(() => {
    const groups = [];
    for (let i = 0; i < BANNERS.length; i += perSlide) {
      const slice = BANNERS.slice(i, i + perSlide);
      // Avoid a half-empty desktop slide when banner count is odd
      if (perSlide === 2 && slice.length === 1 && BANNERS.length > 1) {
        slice.push(BANNERS[0]);
      }
      groups.push(slice);
    }
    return groups;
  }, [perSlide]);

  const total = slides.length;

  useEffect(() => {
    setActive((cur) => (cur >= total ? 0 : cur));
  }, [total]);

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
      className="my-4 w-full sm:my-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative">
        <div className="overflow-hidden rounded-2xl">
          {/* Sliding GPU Track */}
          <div
            className="flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translate3d(-${active * 100}%, 0, 0)` }}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          >
            {slides.map((group, slideIdx) => (
              <div
                key={slideIdx}
                className={`grid w-full shrink-0 gap-3 sm:gap-4 ${
                  perSlide === 2 ? 'grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {group.map((banner, itemIdx) => (
                  <Link
                    key={banner.src}
                    to={banner.to}
                    tabIndex={slideIdx === active ? 0 : -1}
                    aria-hidden={slideIdx !== active}
                    className="group block overflow-hidden rounded-2xl border border-white/90 bg-white shadow-[0_10px_24px_rgba(18,53,36,0.10)] transition-shadow hover:shadow-[0_14px_30px_rgba(22,163,74,0.18)] focus:outline-none"
                  >
                    <div className="relative aspect-[22/10] w-full bg-white">
                      <img
                        src={banner.src}
                        alt={banner.alt}
                        loading={slideIdx === 0 && itemIdx < 2 ? 'eager' : 'lazy'}
                        decoding="async"
                        draggable={false}
                        className="h-full w-full select-none object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    </div>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Previous / Next Controls */}
        <button
          type="button"
          onClick={prev}
          aria-label="Previous banners"
          className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-brand-200/80 bg-white/95 text-[#123524] shadow-md transition hover:scale-105 hover:bg-white sm:-left-3 sm:h-9 sm:w-9"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={next}
          aria-label="Next banners"
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-brand-200/80 bg-white/95 text-[#123524] shadow-md transition hover:scale-105 hover:bg-white sm:-right-3 sm:h-9 sm:w-9"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Pagination Dots */}
      <div
        className="mt-2.5 flex items-center justify-center gap-1.5 sm:mt-3"
        role="tablist"
        aria-label="Choose banner slide"
      >
        {slides.map((_, idx) => {
          const isCurrent = idx === active;
          return (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              aria-label={`Slide ${idx + 1} of ${total}`}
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
    </section>
  );
}
