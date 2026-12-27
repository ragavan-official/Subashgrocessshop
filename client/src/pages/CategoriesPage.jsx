import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
  LayoutGrid,
  ShoppingBag,
  Truck,
  RotateCcw,
} from 'lucide-react';
import api from '../api/axios';
import { AnimatedList } from '../components/reactbits';
import ProductCard from '../components/common/ProductCard';
import { ProductSkeletonGrid } from '../components/common/SkeletonCard';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';
import { getImageUrl } from '../utils/format';

export default function CategoriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';
  const initialSubcategory = searchParams.get('subcategory') || '';
  const initialQuery = searchParams.get('search') || searchParams.get('q') || '';

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSubcategory, setSelectedSubcategory] = useState(initialSubcategory);
  const [expandedCat, setExpandedCat] = useState(
    initialCategory !== 'All' ? initialCategory : ''
  );
  const [searchText, setSearchText] = useState(initialQuery);
  const [sortBy, setSortBy] = useState('');
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingProds, setLoadingProds] = useState(true);

  useEffect(() => {
    const nextCat = searchParams.get('category') || 'All';
    const nextSub = searchParams.get('subcategory') || '';
    setSelectedCategory(nextCat);
    setSelectedSubcategory(nextSub);
    setSearchText(searchParams.get('search') || searchParams.get('q') || '');
    if (nextCat !== 'All') setExpandedCat(nextCat);
  }, [searchParams]);

  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => {
        const list = data.categories || [];
        setCategories(list);
        if (initialCategory === 'All' && list.length > 0) {
          setExpandedCat(list[0].name);
        }
      })
      .finally(() => setLoadingCats(false));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoadingProds(true);
        const q = searchText.trim();
        let data;
        if (q) {
          const res = await api.get(`/products/search?q=${encodeURIComponent(q)}`, {
            signal: controller.signal,
          });
          data = res.data;
        } else {
          const params = new URLSearchParams();
          if (selectedCategory && selectedCategory !== 'All') {
            params.set('category', selectedCategory);
          }
          if (selectedSubcategory) {
            params.set('subcategory', selectedSubcategory);
          }
          if (sortBy) params.set('sort', sortBy);
          const query = params.toString();
          const res = await api.get(`/products${query ? `?${query}` : ''}`, {
            signal: controller.signal,
          });
          data = res.data;
        }

        let list = data.products || [];
        if (q && selectedCategory && selectedCategory !== 'All') {
          list = list.filter(
            (p) => p.category?.name?.toLowerCase() === selectedCategory.toLowerCase()
          );
        }
        if (q && selectedSubcategory) {
          list = list.filter(
            (p) => (p.subcategory || '').toLowerCase() === selectedSubcategory.toLowerCase()
          );
        }
        if (q && sortBy) {
          list = [...list].sort((a, b) => {
            if (sortBy === 'price_asc') return a.price - b.price;
            if (sortBy === 'price_desc') return b.price - a.price;
            return a.name.localeCompare(b.name);
          });
        }
        setProducts(list);
      } catch (err) {
        if (err.name !== 'CanceledError') setProducts([]);
      } finally {
        setLoadingProds(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [selectedCategory, selectedSubcategory, searchText, sortBy]);

  const activeCategoryObj = useMemo(
    () =>
      categories.find(
        (c) => c.name.toLowerCase() === selectedCategory.toLowerCase()
      ) || null,
    [categories, selectedCategory]
  );

  const totalProducts = useMemo(
    () => categories.reduce((sum, c) => sum + (Number(c.productCount) || 0), 0),
    [categories]
  );

  const hasActiveFilters =
    selectedCategory !== 'All' || Boolean(selectedSubcategory) || Boolean(searchText.trim()) || Boolean(sortBy);

  const selectCategory = (catName) => {
    const next = new URLSearchParams(searchParams);
    if (catName === 'All') {
      next.delete('category');
      next.delete('subcategory');
    } else {
      next.set('category', catName);
      next.delete('subcategory');
      setExpandedCat(catName);
    }
    next.delete('q');
    next.delete('search');
    setSearchParams(next);
  };

  const selectSubcategory = (catName, subName) => {
    const next = new URLSearchParams(searchParams);
    next.set('category', catName);
    if (!subName) next.delete('subcategory');
    else next.set('subcategory', subName);
    next.delete('q');
    next.delete('search');
    setExpandedCat(catName);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchText('');
    setSortBy('');
    setSearchParams({});
  };

  const headingTitle = searchText.trim()
    ? `Search: "${searchText.trim()}"`
    : selectedSubcategory
    ? selectedSubcategory
    : selectedCategory === 'All'
    ? 'All Fresh Groceries'
    : selectedCategory;

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl px-2.5 py-4 sm:px-6 sm:py-6">
        <BackButton to="/" label="Back to Home" className="mb-3" />

        {/* Mobile Category + Subcategory Chips (< lg) */}
        <div className="mb-4 space-y-2 lg:hidden">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => selectCategory('All')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selectedCategory === 'All'
                  ? 'bg-gradient-to-r from-[#15803D] to-[#16A34A] text-white shadow-[0_4px_12px_rgba(22,163,74,0.28)]'
                  : 'border border-brand-200/80 bg-white text-[#123524] shadow-sm'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              All
              {totalProducts > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                    selectedCategory === 'All'
                      ? 'bg-white/25 text-white'
                      : 'bg-brand-50 text-brand-700'
                  }`}
                >
                  {totalProducts}
                </span>
              )}
            </button>
            {categories.map((cat) => {
              const isAct = selectedCategory.toLowerCase() === cat.name.toLowerCase();
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => selectCategory(cat.name)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1.5 pr-3 text-xs font-bold transition ${
                    isAct
                      ? 'bg-gradient-to-r from-[#15803D] to-[#16A34A] text-white shadow-[0_4px_12px_rgba(22,163,74,0.28)]'
                      : 'border border-brand-200/80 bg-white text-[#123524] shadow-sm'
                  }`}
                >
                  <img
                    src={getImageUrl(cat.image)}
                    alt=""
                    className={`h-6 w-6 rounded-full object-cover ${
                      isAct ? 'bg-white/95 ring-1 ring-white/60' : 'bg-[#F0FAF3]'
                    }`}
                  />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>

          {activeCategoryObj && (activeCategoryObj.subcategories || []).length > 0 && (
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => selectSubcategory(activeCategoryObj.name, '')}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  !selectedSubcategory
                    ? 'bg-[#FFF8E7] text-[#123524] shadow-sm ring-1 ring-accent-500/60'
                    : 'border border-brand-100 bg-white/95 text-[#355846]'
                }`}
              >
                All {activeCategoryObj.name}
              </button>
              {activeCategoryObj.subcategories.map((sub) => {
                const subAct =
                  selectedSubcategory.toLowerCase() === sub.toLowerCase();
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => selectSubcategory(activeCategoryObj.name, sub)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      subAct
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'border border-brand-100 bg-white/95 text-[#355846]'
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          {/* Desktop Left Fixed-on-Scroll Categories & Subcategories Sidebar (lg+) */}
          <aside
            aria-label="Categories and subcategories"
            className="hidden shrink-0 lg:sticky lg:top-[7rem] lg:block lg:w-64 lg:self-start xl:w-[17.5rem]"
          >
            <div className="flex max-h-[calc(100dvh-8rem)] flex-col overflow-hidden rounded-[22px] border border-white/90 bg-white/[0.92] shadow-[0_14px_38px_rgba(18,53,36,0.10),inset_0_1px_0_rgba(255,255,255,0.95)] lg:backdrop-blur-md">
              {/* Rich Fresh Gradient Sidebar Header */}
              <div className="relative shrink-0 overflow-hidden bg-gradient-to-r from-[#123524] via-[#15803D] to-[#16A34A] px-4 py-3.5 text-white">
                <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/10" />
                <div className="relative flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                      <LayoutGrid className="h-4 w-4 text-[#FDE68A]" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold uppercase tracking-[0.12em]">
                        Categories
                      </p>
                      <p className="truncate text-[11px] font-medium text-[#DCFCE7]">
                        Browse aisles &amp; types
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FFF8E7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#123524] shadow-sm">
                    {categories.length}
                  </span>
                </div>
              </div>

              {/* All Products Row */}
              <button
                type="button"
                onClick={() => selectCategory('All')}
                className={`group relative flex w-full shrink-0 items-center justify-between border-b border-brand-100/80 px-3.5 py-2.5 text-left transition ${
                  selectedCategory === 'All'
                    ? 'bg-gradient-to-r from-[#DCFCE7] via-[#EFFFF3] to-white text-[#123524]'
                    : 'bg-white/60 text-[#355846] hover:bg-[#F7FDF3]'
                }`}
              >
                {selectedCategory === 'All' && (
                  <span className="absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r-full bg-brand-600" />
                )}
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                      selectedCategory === 'All'
                        ? 'bg-gradient-to-br from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_14px_rgba(22,163,74,0.28)]'
                        : 'bg-[#F0FAF3] text-brand-700 ring-1 ring-brand-100 group-hover:bg-brand-100'
                    }`}
                  >
                    <ShoppingBag className="h-4 w-4" />
                  </span>
                  <span className="truncate text-[13px] font-extrabold">
                    All Products
                  </span>
                </span>
                {totalProducts > 0 && (
                  <span
                    className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                      selectedCategory === 'All'
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-[#6B7F72]'
                    }`}
                  >
                    {totalProducts}
                  </span>
                )}
              </button>

              {/* Scrollable Category Accordion List */}
              {loadingCats ? (
                <div className="space-y-2 p-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="skeleton h-12 rounded-xl" />
                  ))}
                </div>
              ) : (
                <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-2">
                  {categories.map((cat) => {
                    const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
                    const isActiveCat =
                      selectedCategory.toLowerCase() === cat.name.toLowerCase();
                    const isExpanded = expandedCat.toLowerCase() === cat.name.toLowerCase();
                    const catCount = Number(cat.productCount) || 0;

                    return (
                      <li
                        key={cat._id}
                        className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
                          isActiveCat
                            ? 'border-brand-200/90 bg-gradient-to-b from-[#EFFFF3] to-white shadow-[0_6px_16px_rgba(22,163,74,0.08)]'
                            : isExpanded
                            ? 'border-brand-100 bg-[#F7FDF3]'
                            : 'border-transparent hover:border-brand-100/80 hover:bg-[#F7FDF3]'
                        }`}
                      >
                        <div className="relative flex items-center gap-1.5 p-1.5 pr-2">
                          {isActiveCat && (
                            <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-brand-600" />
                          )}
                          <button
                            type="button"
                            onClick={() => selectCategory(cat.name)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 py-1 text-left"
                          >
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl transition ${
                                isActiveCat
                                  ? 'bg-white shadow-sm ring-2 ring-brand-500/70'
                                  : 'bg-[#F0FAF3] ring-1 ring-brand-100/80'
                              }`}
                            >
                              <img
                                src={getImageUrl(cat.image)}
                                alt={cat.name}
                                className="h-full w-full object-cover"
                                loading="lazy"
                              />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={`block truncate text-[13px] font-extrabold leading-tight ${
                                  isActiveCat ? 'text-[#123524]' : 'text-[#244032]'
                                }`}
                              >
                                {cat.name}
                              </span>
                              <span className="block truncate text-[11px] font-semibold text-[#6B7F72]">
                                {catCount} item{catCount === 1 ? '' : 's'}
                                {subs.length > 0 ? ` · ${subs.length} types` : ''}
                              </span>
                            </span>
                          </button>

                          {subs.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCat(isExpanded ? '' : cat.name)
                              }
                              aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${cat.name} subcategories`}
                              aria-expanded={isExpanded}
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                                isExpanded
                                  ? 'bg-brand-600 text-white shadow-sm'
                                  : 'bg-white text-[#355846] ring-1 ring-brand-200/80 hover:bg-brand-50 hover:text-brand-700'
                              }`}
                            >
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          )}
                        </div>

                        {/* Smooth CSS Grid Accordion for Subcategories */}
                        {subs.length > 0 && (
                          <div
                            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                              isExpanded
                                ? 'grid-rows-[1fr] opacity-100'
                                : 'grid-rows-[0fr] opacity-0'
                            }`}
                          >
                            <div className="overflow-hidden">
                              <ul className="mb-2 ml-6 mr-2 space-y-0.5 border-l-2 border-brand-200/90 pl-2.5 pt-0.5">
                                {subs.map((sub) => {
                                  const isSubAct =
                                    isActiveCat &&
                                    selectedSubcategory.toLowerCase() ===
                                      sub.toLowerCase();
                                  const count = cat.subcategoryCounts?.[sub] || 0;
                                  return (
                                    <li key={sub}>
                                      <button
                                        type="button"
                                        onClick={() => selectSubcategory(cat.name, sub)}
                                        tabIndex={isExpanded ? 0 : -1}
                                        className={`group flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition ${
                                          isSubAct
                                            ? 'bg-gradient-to-r from-[#16A34A] to-[#15803D] text-white shadow-[0_4px_12px_rgba(22,163,74,0.26)]'
                                            : 'text-[#355846] hover:bg-brand-50 hover:text-[#123524]'
                                        }`}
                                      >
                                        <span className="flex min-w-0 items-center gap-2">
                                          <span
                                            className={`h-1.5 w-1.5 shrink-0 rounded-full transition ${
                                              isSubAct
                                                ? 'bg-[#FDE68A]'
                                                : 'bg-brand-300 group-hover:bg-brand-500'
                                            }`}
                                          />
                                          <span className="truncate">{sub}</span>
                                        </span>
                                        <span
                                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                                            isSubAct
                                              ? 'bg-white/25 text-white'
                                              : 'bg-white text-[#6B7F72] ring-1 ring-brand-100'
                                          }`}
                                        >
                                          {count}
                                        </span>
                                      </button>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Compact Footer Bar */}
              <div className="shrink-0 border-t border-brand-100/80 bg-[#FFF8E7] px-3.5 py-2.5">
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-accent-500/40 bg-white px-3 py-1.5 text-xs font-extrabold text-[#123524] shadow-sm transition hover:bg-amber-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-accent-600" />
                    Reset Filters
                  </button>
                ) : (
                  <div className="flex items-center gap-2 text-[11px] font-bold text-[#355846]">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                      <Truck className="h-3.5 w-3.5" />
                    </span>
                    <span className="leading-tight">
                      Free delivery on orders above <strong className="text-[#123524]">Rs.499</strong>
                    </span>
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Right Product Area */}
          <div className="min-w-0 flex-1">
            {/* Section Title Bar + Search & Sort */}
            <div className="glass-panel mb-4 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-brand-700">
                  {selectedCategory !== 'All' && selectedSubcategory && (
                    <>
                      <button
                        type="button"
                        onClick={() => selectCategory(selectedCategory)}
                        className="hover:underline"
                      >
                        {selectedCategory}
                      </button>
                      <span className="text-slate-400">/</span>
                    </>
                  )}
                </div>
                <h1 className="truncate border-l-4 border-brand-600 pl-3 text-xl font-extrabold tracking-tight text-[#123524] sm:text-2xl">
                  {headingTitle}
                </h1>
                <p className="mt-0.5 pl-4 text-xs text-slate-500">
                  {loadingProds
                    ? 'Updating catalog...'
                    : `Showing ${products.length} item${products.length === 1 ? '' : 's'}`}
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1 sm:w-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchText(val);
                      const next = new URLSearchParams(searchParams);
                      if (val.trim()) next.set('q', val);
                      else next.delete('q');
                      next.delete('search');
                      setSearchParams(next, { replace: true });
                    }}
                    placeholder="Search products..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                  {searchText && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchText('');
                        const next = new URLSearchParams(searchParams);
                        next.delete('q');
                        next.delete('search');
                        setSearchParams(next, { replace: true });
                      }}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="relative flex items-center">
                  <SlidersHorizontal className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort products"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-7 text-sm font-semibold text-slate-700 outline-none focus:border-brand-500 sm:w-40"
                  >
                    <option value="">Sort: Latest</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="name">Name: A to Z</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Products Grid */}
            {loadingProds ? (
              <ProductSkeletonGrid count={8} />
            ) : products.length === 0 ? (
              <div className="glass-panel rounded-3xl px-6 py-16 text-center">
                <p className="text-lg font-bold text-slate-900">No matching products</p>
                <p className="mt-1 text-sm text-slate-500">
                  Try a different subcategory, search keyword, or reset filters.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <AnimatedList
                className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4"
                staggerDelay={0.025}
              >
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </AnimatedList>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
