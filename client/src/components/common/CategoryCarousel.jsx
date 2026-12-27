import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard';

export default function CategoryCarousel({ title, subtitle, products = [] }) {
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
      className="mt-4 sm:mt-6"
      style={{ contain: 'layout style', contentVisibility: 'auto', containIntrinsicSize: 'auto 260px' }}
    >
      {/* Clean Header */}
      <div className="mb-1.5 sm:mb-2">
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
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand-600 bg-brand-600 text-white shadow-[0_4px_12px_rgba(22,163,74,0.28)] transition-[transform,background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-brand-700 hover:bg-brand-700 active:scale-90 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-white/90 disabled:text-slate-400 disabled:shadow-sm sm:h-10 sm:w-10 sm:border-2"
        >
          <ChevronLeft className="h-3.5 w-3.5 sm:h-5 sm:w-5" strokeWidth={2.8} />
        </button>

        {/* Scrollable Products Row */}
        <div
          ref={trackRef}
          className="no-scrollbar flex min-w-0 flex-1 snap-x snap-mandatory gap-2 overflow-x-auto pb-1 pt-0.5 sm:gap-3 lg:gap-4"
        >
          {products.map((product) => (
            <div
              key={product._id}
              className="w-[calc((100%-8px)/2)] min-w-[116px] shrink-0 snap-start transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[27%] md:w-[20%] lg:w-[15.6%]"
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
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand-600 bg-brand-600 text-white shadow-[0_4px_12px_rgba(22,163,74,0.28)] transition-[transform,background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-brand-700 hover:bg-brand-700 active:scale-90 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-white/90 disabled:text-slate-400 disabled:shadow-sm sm:h-10 sm:w-10 sm:border-2"
        >
          <ChevronRight className="h-3.5 w-3.5 sm:h-5 sm:w-5" strokeWidth={2.8} />
        </button>
      </div>
    </section>
  );
}
