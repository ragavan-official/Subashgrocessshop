import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Zap,
  ShoppingCart,
  Loader2,
  Tag,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatRs, getImageUrl } from '../../utils/format';

const AUTO_INTERVAL_MS = 4500;

function isSafeInternalLink(url) {
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//');
}

function isSafeExternalLink(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

function PosterImageLink({ link, className, tabIndex, ariaHidden, children }) {
  if (isSafeInternalLink(link)) {
    return (
      <Link to={link} tabIndex={tabIndex} aria-hidden={ariaHidden} className={className}>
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

function ComboActionBar({ poster, addingId, onAddCombo }) {
  const comboItems = Array.isArray(poster.comboItems) ? poster.comboItems : [];
  if (comboItems.length === 0) return null;

  const isBusy = addingId === poster._id;
  const outOfStock = !poster.comboInStock;
  const hasDiscount = Number(poster.comboSavings || 0) > 0;
  const displayPrice =
    poster.effectiveComboPrice !== undefined
      ? poster.effectiveComboPrice
      : poster.regularTotal || 0;

  return (
    <div className="flex flex-col gap-2.5 border-t border-brand-100 bg-white/95 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4">
      {/* Included combo items */}
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-brand-700 ring-1 ring-brand-200/80">
            <Tag className="h-3 w-3 text-accent-500" />
            Combo ({comboItems.length} item{comboItems.length === 1 ? '' : 's'})
          </span>
          {hasDiscount && (
            <span className="rounded-full bg-accent-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
              SAVE {formatRs(poster.comboSavings)}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {comboItems.map((ci) => {
            const p = ci.product;
            if (!p) return null;
            return (
              <span
                key={`${p._id}-${ci.selectedUnit}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 py-0.5 pl-0.5 pr-2 text-[11px] font-bold text-slate-700"
              >
                <img
                  src={getImageUrl(p.image)}
                  alt={p.name}
                  className="h-5 w-5 shrink-0 rounded-full object-cover ring-1 ring-white"
                />
                <span className="max-w-[140px] truncate">
                  {ci.quantity}× {p.name}
                </span>
                {ci.selectedUnit && (
                  <span className="text-[10px] font-semibold text-slate-500">
                    ({ci.selectedUnit})
                  </span>
                )}
              </span>
            );
          })}
        </div>
      </div>

      {/* Price + Big Add Combo CTA */}
      <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
        <div className="text-left sm:text-right">
          <p className="text-lg font-extrabold leading-none text-[#123524] sm:text-xl">
            {formatRs(displayPrice)}
          </p>
          {hasDiscount && (
            <p className="mt-0.5 text-[11px] font-semibold text-slate-400 line-through">
              {formatRs(poster.regularTotal)}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={outOfStock || isBusy}
          onClick={() => onAddCombo(poster)}
          className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-extrabold tracking-wide transition active:scale-95 sm:h-12 sm:px-6 sm:text-[15px] ${
            outOfStock
              ? 'cursor-not-allowed bg-slate-100 text-slate-400'
              : 'bg-brand-600 text-white shadow-glow hover:bg-brand-700'
          }`}
        >
          {isBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : outOfStock ? (
            'Out of Stock'
          ) : (
            <>
              <ShoppingCart className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.5} />
              Add Combo
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function DiscountPosterSection({ posters = [], loading = false }) {
  const { addComboToCart } = useCart();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [addingId, setAddingId] = useState(null);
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

  const handleAddCombo = async (poster) => {
    setAddingId(poster._id);
    await addComboToCart(poster, true);
    setAddingId(null);
  };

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

  const hasAnyCombo = posters.some(
    (p) => Array.isArray(p.comboItems) && p.comboItems.length > 0
  );

  return (
    <section aria-label="Store heading and discount combos" className="w-full">
      {/* Slim semantic H1 header bar preserving SEO */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-0.5 sm:mb-4">
        <h1 className="text-base font-extrabold tracking-tight text-[#123524] sm:text-xl md:text-2xl">
          Fresh Groceries Delivered Fast in Melapalayam
        </h1>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200/80 bg-white px-3 py-1 text-[11px] font-bold text-brand-700 shadow-sm sm:text-xs">
          <Zap className="h-3.5 w-3.5 text-accent-500" />
          Min order Rs.100 · Free delivery above Rs.499
        </span>
      </div>

      {loading ? null : total === 1 ? (
        <div
          className={`mx-auto overflow-hidden rounded-2xl shadow-[0_12px_32px_rgba(18,53,36,0.14)] sm:rounded-3xl ${
            hasAnyCombo ? 'w-full max-w-3xl border border-brand-200/70 bg-white' : 'w-fit max-w-full'
          }`}
        >
          <PosterImageLink link={posters[0].link} className="group block">
            <img
              src={getImageUrl(posters[0].imageUrl)}
              alt={posters[0].title || 'Discount offer at Subash Groceries Shop'}
              loading="eager"
              decoding="async"
              draggable={false}
              className={`block h-auto select-none transition-transform duration-500 group-hover:scale-[1.01] ${
                hasAnyCombo
                  ? 'max-h-[380px] w-full object-cover object-center'
                  : 'max-h-[260px] w-auto max-w-full sm:max-h-[340px] lg:max-h-[400px]'
              }`}
            />
          </PosterImageLink>
          <ComboActionBar
            poster={posters[0]}
            addingId={addingId}
            onAddCombo={handleAddCombo}
          />
        </div>
      ) : total > 1 ? (
        <div
          aria-roledescription="carousel"
          aria-label="Discount combo posters"
          className="relative mx-auto max-w-3xl"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="overflow-hidden rounded-2xl border border-brand-200/70 bg-white shadow-[0_12px_32px_rgba(18,53,36,0.14)] sm:rounded-3xl">
            <div
              className="flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
              style={{ transform: `translate3d(-${active * 100}%, 0, 0)` }}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            >
              {posters.map((poster, idx) => (
                <div key={poster._id} className="w-full shrink-0">
                  <PosterImageLink
                    link={poster.link}
                    tabIndex={idx === active ? 0 : -1}
                    ariaHidden={idx !== active}
                    className="group block w-full focus:outline-none"
                  >
                    <div className="aspect-[16/9] max-h-[380px] w-full overflow-hidden">
                      <img
                        src={getImageUrl(poster.imageUrl)}
                        alt={poster.title || 'Discount combo at Subash Groceries Shop'}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                        draggable={false}
                        className="block h-full w-full select-none object-cover object-center transition-transform duration-500 group-hover:scale-[1.01]"
                      />
                    </div>
                  </PosterImageLink>
                  <ComboActionBar
                    poster={poster}
                    addingId={addingId}
                    onAddCombo={handleAddCombo}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Prev / Next Controls */}
          <button
            type="button"
            onClick={prev}
            aria-label="Previous discount combo"
            className="absolute left-2 top-[38%] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-brand-200/80 bg-white/95 text-[#123524] shadow-md transition hover:scale-105 hover:bg-white sm:left-3 sm:h-10 sm:w-10"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={next}
            aria-label="Next discount combo"
            className="absolute right-2 top-[38%] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-brand-200/80 bg-white/95 text-[#123524] shadow-md transition hover:scale-105 hover:bg-white sm:right-3 sm:h-10 sm:w-10"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Pagination Dots */}
          <div
            className="mt-2.5 flex items-center justify-center gap-1.5"
            role="tablist"
            aria-label="Choose discount combo"
          >
            {posters.map((poster, idx) => {
              const isCurrent = idx === active;
              return (
                <button
                  key={poster._id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Combo ${idx + 1} of ${total}`}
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
