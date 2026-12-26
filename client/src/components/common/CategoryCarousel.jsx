import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import ProductCard from './ProductCard';

export default function CategoryCarousel({ title, subtitle, categoryName, products = [] }) {
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [updateScrollState, products.length]);

  const scrollByStep = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(260, el.clientWidth * 0.78);
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  if (!products.length) return null;

  return (
    <section
      className="mt-7 sm:mt-12"
      style={{ contain: 'layout style', contentVisibility: 'auto', containIntrinsicSize: 'auto 340px' }}
    >
      {/* Clean Header */}
      <div className="mb-2.5 sm:mb-4">
        <h2 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h2>
        {subtitle && <p className="text-[11px] text-slate-500 sm:text-sm">{subtitle}</p>}
      </div>

      {/* Horizontal Carousel: [ < ]  [ Products ... ]  [ > ] */}
      <div className="relative flex items-center gap-1.5 sm:gap-3">
        {/* Previous button BEFORE starting product */}
        <button
          type="button"
          onClick={() => scrollByStep(-1)}
          disabled={!canPrev}
          aria-label={`Previous ${title}`}
          title={`Previous ${title}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand-600 bg-brand-600 text-white shadow-[0_4px_12px_rgba(22,163,74,0.28)] transition hover:border-brand-700 hover:bg-brand-700 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-white/90 disabled:text-slate-400 disabled:shadow-sm sm:h-10 sm:w-10 sm:border-2"
        >
          <ChevronLeft className="h-3.5 w-3.5 sm:h-5 sm:w-5" strokeWidth={2.8} />
        </button>

        {/* Scrollable Products Row */}
        <div
          ref={trackRef}
          className="no-scrollbar flex min-w-0 flex-1 snap-x snap-mandatory gap-2 overflow-x-auto pb-2 pt-1 sm:gap-3 lg:gap-4"
        >
          {products.map((product) => (
            <div
              key={product._id}
              className="w-[calc((100%-8px)/2)] min-w-[116px] shrink-0 snap-start sm:w-[27%] md:w-[20%] lg:w-[15.6%]"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        {/* Next button AFTER ending product */}
        <button
          type="button"
          onClick={() => scrollByStep(1)}
          disabled={!canNext}
          aria-label={`Next ${title}`}
          title={`Next ${title}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand-600 bg-brand-600 text-white shadow-[0_4px_12px_rgba(22,163,74,0.28)] transition hover:border-brand-700 hover:bg-brand-700 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-white/90 disabled:text-slate-400 disabled:shadow-sm sm:h-10 sm:w-10 sm:border-2"
        >
          <ChevronRight className="h-3.5 w-3.5 sm:h-5 sm:w-5" strokeWidth={2.8} />
        </button>
      </div>

      {/* Centered View More pill */}
      {categoryName && (
        <div className="mt-3 flex justify-center sm:mt-4">
          <Link
            to={`/products?category=${encodeURIComponent(categoryName)}`}
            className="glass-card inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11px] font-extrabold text-brand-800 transition hover:border-brand-400 hover:bg-brand-600 hover:text-white sm:gap-2 sm:px-5 sm:py-2 sm:text-sm"
          >
            View More
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand-100 text-brand-700 sm:h-5 sm:w-5">
              <ArrowRight className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
            </span>
          </Link>
        </div>
      )}
    </section>
  );
}
