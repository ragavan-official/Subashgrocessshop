import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  CornerDownRight,
} from 'lucide-react';
import api from '../api/axios';
import { AnimatedList } from '../components/reactbits';
import ProductCard from '../components/common/ProductCard';
import { ProductSkeletonGrid } from '../components/common/SkeletonCard';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';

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
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => selectCategory('All')}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selectedCategory === 'All'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'border border-brand-200 bg-white text-slate-700'
              }`}
            >
              All
            </button>
            {categories.map((cat) => {
              const isAct = selectedCategory.toLowerCase() === cat.name.toLowerCase();
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => selectCategory(cat.name)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    isAct
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'border border-brand-200 bg-white text-slate-700'
                  }`}
                >
                  {cat.name}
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
                    ? 'bg-[#FFF8E7] text-brand-900 ring-1 ring-accent-500/60'
                    : 'border border-slate-200 bg-white/90 text-slate-600'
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
                        ? 'bg-brand-100 text-brand-800 ring-1 ring-brand-500'
                        : 'border border-slate-200 bg-white/90 text-slate-600'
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
          {/* Desktop Left Collapsible Categories & Subcategories Sidebar (lg+) */}
          <aside
            aria-label="Categories and subcategories"
            className="hidden shrink-0 lg:block lg:w-64 xl:w-72"
          >
            <div className="glass-panel sticky top-[7.25rem] overflow-hidden rounded-2xl">
              {/* Sidebar Header */}
              <div className="flex items-center justify-between border-b border-brand-100/90 bg-white/80 px-4 py-3.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                    <LayoutGrid className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#123524]">
                    Categories
                  </span>
                </div>
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-extrabold text-brand-700 ring-1 ring-brand-200">
                  {categories.length}
                </span>
              </div>

              {/* All Categories Row */}
              <button
                type="button"
                onClick={() => selectCategory('All')}
                className={`flex w-full items-center justify-between border-b border-slate-100 px-4 py-3 text-left text-sm font-bold transition ${
                  selectedCategory === 'All'
                    ? 'border-l-4 border-l-brand-600 bg-brand-50 text-brand-900'
                    : 'text-slate-700 hover:bg-brand-50/50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      selectedCategory === 'All' ? 'bg-brand-600' : 'bg-slate-300'
                    }`}
                  />
                  All Products
                </span>
              </button>

              {loadingCats ? (
                <div className="space-y-2 p-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="skeleton h-10 rounded-xl" />
                  ))}
                </div>
              ) : (
                <ul className="max-h-[calc(100dvh-13rem)] divide-y divide-slate-100 overflow-y-auto">
                  {categories.map((cat) => {
                    const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
                    const isActiveCat =
                      selectedCategory.toLowerCase() === cat.name.toLowerCase();
                    const isExpanded = expandedCat.toLowerCase() === cat.name.toLowerCase();

                    return (
                      <li key={cat._id}>
                        <div
                          className={`flex items-center justify-between px-3 py-2.5 transition ${
                            isActiveCat && !selectedSubcategory
                              ? 'border-l-4 border-l-brand-600 bg-brand-50/90 text-brand-900'
                              : isActiveCat
                              ? 'border-l-4 border-l-brand-400 bg-brand-50/40 text-brand-900'
                              : 'text-slate-800 hover:bg-slate-50/80'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => selectCategory(cat.name)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left text-[13px] font-bold"
                          >
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                isActiveCat ? 'bg-brand-600' : 'bg-slate-300'
                              }`}
                            />
                            <span className="truncate">{cat.name}</span>
                          </button>

                          {subs.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCat(isExpanded ? '' : cat.name)
                              }
                              aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${cat.name} subcategories`}
                              className="ml-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-brand-100 hover:text-brand-700"
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </button>
                          )}
                        </div>

                        {isExpanded && subs.length > 0 && (
                          <ul className="border-t border-slate-100 bg-white/60 py-1">
                            {subs.map((sub) => {
                              const isSubAct =
                                isActiveCat &&
                                selectedSubcategory.toLowerCase() === sub.toLowerCase();
                              const count = cat.subcategoryCounts?.[sub] || 0;
                              return (
                                <li key={sub}>
                                  <button
                                    type="button"
                                    onClick={() => selectSubcategory(cat.name, sub)}
                                    className={`flex w-full items-center justify-between py-2 pl-6 pr-3.5 text-left text-xs font-semibold transition ${
                                      isSubAct
                                        ? 'bg-brand-100/80 font-extrabold text-brand-800'
                                        : 'text-slate-600 hover:bg-brand-50/70 hover:text-brand-700'
                                    }`}
                                  >
                                    <span className="flex min-w-0 items-center gap-1.5">
                                      <CornerDownRight
                                        className={`h-3 w-3 shrink-0 ${
                                          isSubAct ? 'text-brand-700' : 'text-slate-400'
                                        }`}
                                      />
                                      <span className="truncate">{sub}</span>
                                    </span>
                                    <span
                                      className={`ml-2 shrink-0 text-[10px] font-bold ${
                                        isSubAct ? 'text-brand-700' : 'text-slate-400'
                                      }`}
                                    >
                                      {count}
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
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
