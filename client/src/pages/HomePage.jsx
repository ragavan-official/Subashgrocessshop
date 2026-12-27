import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  Zap,
  ShieldCheck,
  Leaf,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api from '../api/axios';
import {
  Aurora,
  GradientText,
  FadeContent,
  Magnet,
  StarBorder,
} from '../components/reactbits';
import CategoryCard from '../components/common/CategoryCard';
import CategoryCarousel from '../components/common/CategoryCarousel';
import {
  CategorySkeletonRow,
  ProductSkeletonGrid,
} from '../components/common/SkeletonCard';
import PageTransition from '../components/common/PageTransition';
import ScrollStoryHome from '../components/ScrollStoryHome';

export default function HomePage() {
  const navigate = useNavigate();
  const catTrackRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingProds, setLoadingProds] = useState(true);
  const [error, setError] = useState('');
  const [canCatPrev, setCanCatPrev] = useState(false);
  const [canCatNext, setCanCatNext] = useState(false);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoadingCats(true);
        setLoadingProds(true);
        setError('');
        const [catRes, prodRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products'),
        ]);
        setCategories(catRes.data.categories || []);
        setProducts(prodRes.data.products || []);
      } catch {
        setError('Unable to load products. Make sure the backend server is running.');
      } finally {
        setLoadingCats(false);
        setLoadingProds(false);
      }
    };
    fetchAll();
  }, []);

  // Group products by category preserving category order
  const categorySections = useMemo(() => {
    const grouped = new Map();
    for (const p of products) {
      const catName = p.category?.name || 'Other';
      if (!grouped.has(catName)) grouped.set(catName, []);
      grouped.get(catName).push(p);
    }

    const ordered = [];
    for (const cat of categories) {
      const list = grouped.get(cat.name) || [];
      if (list.length > 0) {
        ordered.push({
          key: cat._id,
          name: cat.name,
          subtitle: `${list.length} fresh item${list.length === 1 ? '' : 's'} available`,
          products: list,
        });
        grouped.delete(cat.name);
      }
    }
    // Include any unmapped category products cleanly
    for (const [name, list] of grouped.entries()) {
      ordered.push({
        key: name,
        name,
        subtitle: `${list.length} item${list.length === 1 ? '' : 's'} available`,
        products: list,
      });
    }
    return ordered;
  }, [categories, products]);

  useEffect(() => {
    const updateCatScroll = () => {
      const el = catTrackRef.current;
      if (!el) return;
      setCanCatPrev(el.scrollLeft > 4);
      setCanCatNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    updateCatScroll();
    const el = catTrackRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateCatScroll, { passive: true });
    window.addEventListener('resize', updateCatScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', updateCatScroll);
      window.removeEventListener('resize', updateCatScroll);
    };
  }, [categories.length]);

  const scrollCategories = (dir) => {
    const el = catTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.72), behavior: 'smooth' });
  };

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      navigate(`/products?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/products');
    }
  };

  return (
    <>
      <ScrollStoryHome />
      <PageTransition>
        <div className="mx-auto max-w-7xl px-2.5 pb-6 pt-4 sm:px-6 sm:pb-8 sm:pt-10">
          {/* Hero Banner with Aurora + GradientText */}
          <section className="glass-panel relative overflow-hidden rounded-2xl px-4 py-6 sm:rounded-3xl sm:px-10 sm:py-14 lg:px-14">
            <Aurora colorStops={['#16a34a', '#4ade80', '#f97316']} opacity={0.28} />
            <div className="bg-fresh-grid pointer-events-none absolute inset-0 opacity-45" />

            <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-bold text-brand-700 shadow-sm ring-1 ring-brand-200/80">
                  <Zap className="h-3.5 w-3.5 text-accent-500" />
                  Min order Rs.100 · Rs.20 delivery (FREE above Rs.499)
                </div>

                <h1 className="mt-3 text-2xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:mt-4 sm:text-5xl lg:text-[3.4rem]">
                  <GradientText
                    colors={['#15803d', '#16a34a', '#f97316', '#16a34a', '#15803d']}
                    animationSpeed={6}
                  >
                    Fresh Groceries,
                  </GradientText>
                  <br />
                  <span>Delivered Fast</span>
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  Shop farm-fresh vegetables, juicy fruits, dairy, artisan bakery, snacks, and
                  everyday household essentials at{' '}
                  <strong className="text-slate-800">Subash Groceries Shop</strong>.
                </p>

                {/* Hero Search Bar */}
                <form
                  onSubmit={handleHeroSearch}
                  className="mt-6 flex max-w-lg items-center gap-2 rounded-2xl bg-white p-1.5 shadow-card ring-1 ring-slate-200/90 focus-within:ring-2 focus-within:ring-brand-500"
                >
                  <Search className="ml-2.5 h-5 w-5 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tomatoes, milk, almonds..."
                    className="w-full bg-transparent py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
                  >
                    Search
                  </button>
                </form>

                {/* Primary CTAs with Magnet + StarBorder */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Magnet padding={30} magnetStrength={4}>
                    <StarBorder
                      as="button"
                      type="button"
                      onClick={() => navigate('/products')}
                      color="#f97316"
                      speed="4s"
                    >
                      Shop All Fresh Picks <ArrowRight className="h-4 w-4" />
                    </StarBorder>
                  </Magnet>

                  <Link
                    to="/products?category=Vegetables"
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white/90 px-5 py-3 text-sm font-bold text-brand-800 shadow-sm transition hover:border-brand-400 hover:bg-brand-50"
                  >
                    <Sparkles className="h-4 w-4 text-accent-500" />
                    Daily Veggies
                  </Link>
                </div>
              </div>

              {/* Hero Highlight Card */}
              <div className="hidden lg:col-span-4 lg:block">
                <div className="grid grid-cols-2 gap-3">
                  <div className="glass-card rounded-2xl p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100/90 text-brand-700">
                      <Clock className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-2xl font-extrabold text-slate-900">Fast</p>
                    <p className="text-xs font-medium text-slate-500">Doorstep delivery</p>
                  </div>
                  <div className="glass-card rounded-2xl p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-100/90 text-accent-600">
                      <Leaf className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-2xl font-extrabold text-slate-900">100%</p>
                    <p className="text-xs font-medium text-slate-500">Fresh guarantee</p>
                  </div>
                  <div className="col-span-2 flex items-center justify-between rounded-2xl bg-gradient-to-r from-brand-600 to-brand-700 p-4 text-white shadow-glow">
                    <div>
                      <p className="text-xs font-semibold text-brand-100">Delivery Offer</p>
                      <p className="mt-0.5 text-lg font-extrabold">FREE above Rs.499</p>
                      <p className="text-[11px] text-brand-100">Rs.20 delivery for Rs.100–Rs.499</p>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20">
                      <ShieldCheck className="h-6 w-6 text-white" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Error notice */}
          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}

          {/* Shop by Category Carousel */}
          <FadeContent className="mt-5 sm:mt-7" delay={0.05}>
            <div className="mb-1.5 sm:mb-2.5">
              <h2 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                Shop by Category
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-sm">
                Browse every aisle with quick swipe or arrows
              </p>
            </div>

            {loadingCats ? (
              <CategorySkeletonRow count={7} />
            ) : (
              <div className="relative flex items-center gap-1.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => scrollCategories(-1)}
                  disabled={!canCatPrev}
                  aria-label="Previous categories"
                  title="Previous categories"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand-600 bg-brand-600 text-white shadow-[0_4px_12px_rgba(22,163,74,0.28)] transition hover:border-brand-700 hover:bg-brand-700 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-white/90 disabled:text-slate-400 disabled:shadow-sm sm:h-10 sm:w-10 sm:border-2"
                >
                  <ChevronLeft className="h-3.5 w-3.5 sm:h-5 sm:w-5" strokeWidth={2.8} />
                </button>

                <div
                  ref={catTrackRef}
                  className="no-scrollbar flex min-w-0 flex-1 snap-x snap-mandatory gap-2 overflow-x-auto pb-2 pt-1 sm:gap-3"
                >
                  {categories.map((cat) => (
                    <div
                      key={cat._id}
                      className="w-[calc((100%-16px)/3)] min-w-[68px] shrink-0 snap-start sm:w-[22%] md:w-[15.5%] lg:w-[13.4%]"
                    >
                      <CategoryCard
                        category={cat}
                        onClick={() =>
                          navigate(`/products?category=${encodeURIComponent(cat.name)}`)
                        }
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => scrollCategories(1)}
                  disabled={!canCatNext}
                  aria-label="Next categories"
                  title="Next categories"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand-600 bg-brand-600 text-white shadow-[0_4px_12px_rgba(22,163,74,0.28)] transition hover:border-brand-700 hover:bg-brand-700 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-white/90 disabled:text-slate-400 disabled:shadow-sm sm:h-10 sm:w-10 sm:border-2"
                >
                  <ChevronRight className="h-3.5 w-3.5 sm:h-5 sm:w-5" strokeWidth={2.8} />
                </button>
              </div>
            )}
          </FadeContent>

          {/* Category-by-Category Product Carousels (matching green/orange frosted theme) */}
          {loadingProds ? (
            <div className="mt-10 space-y-10">
              <ProductSkeletonGrid count={4} />
              <ProductSkeletonGrid count={4} />
            </div>
          ) : categorySections.length === 0 ? (
            <div className="glass-panel mt-10 rounded-3xl px-6 py-16 text-center">
              <p className="text-lg font-bold text-slate-800">No products found</p>
              <p className="mt-1 text-sm text-slate-500">
                Check back soon for freshly stocked groceries.
              </p>
            </div>
          ) : (
            categorySections.map((section) => (
              <CategoryCarousel
                key={section.key}
                title={section.name}
                subtitle={section.subtitle}
                categoryName={section.name}
                products={section.products}
              />
            ))
          )}

          {/* Promo Banner */}
          <FadeContent className="mt-8 sm:mt-10" delay={0.1}>
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-700 via-brand-600 to-emerald-600 px-6 py-8 text-white shadow-glow sm:px-10 sm:py-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(249,115,22,0.5) 0%, transparent 68%)',
                }}
              />
              <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-50">
                    Weekend Special
                  </span>
                  <h3 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                    Save up to 25% on fruits & dairy essentials
                  </h3>
                  <p className="mt-1 text-sm text-brand-100">
                    Min order Rs.100 · FREE doorstep delivery on orders above Rs.499.
                  </p>
                </div>
                <Magnet>
                  <Link
                    to="/products?category=Fruits"
                    className="inline-flex items-center gap-2 rounded-full bg-accent-500 px-6 py-3 text-sm font-extrabold text-white shadow-lg transition hover:bg-accent-600"
                  >
                    Grab Fresh Deals <ArrowRight className="h-4 w-4" />
                  </Link>
                </Magnet>
              </div>
            </div>
          </FadeContent>
        </div>
      </PageTransition>
    </>
  );
}
