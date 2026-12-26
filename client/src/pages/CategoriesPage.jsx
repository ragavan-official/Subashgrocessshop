import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../api/axios';
import { AnimatedList } from '../components/reactbits';
import CategoryCard from '../components/common/CategoryCard';
import ProductCard from '../components/common/ProductCard';
import {
  CategorySkeletonRow,
  ProductSkeletonGrid,
} from '../components/common/SkeletonCard';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';

export default function CategoriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';
  const initialQuery = searchParams.get('search') || searchParams.get('q') || '';

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchText, setSearchText] = useState(initialQuery);
  const [sortBy, setSortBy] = useState('');
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingProds, setLoadingProds] = useState(true);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'All');
    setSearchText(searchParams.get('search') || searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => setCategories(data.categories || []))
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
  }, [selectedCategory, searchText, sortBy]);

  const selectCategory = (catName) => {
    const next = new URLSearchParams(searchParams);
    if (catName === 'All') next.delete('category');
    else next.set('category', catName);
    next.delete('q');
    next.delete('search');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchText('');
    setSortBy('');
    setSearchParams({});
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl px-2.5 py-4 sm:px-6 sm:py-8">
        <BackButton to="/" label="Back to Home" className="mb-3" />
        {/* Header & Search */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {searchText.trim()
                ? `Search: "${searchText.trim()}"`
                : selectedCategory === 'All'
                ? 'All Fresh Groceries'
                : selectedCategory}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {loadingProds
                ? 'Updating catalog...'
                : `Showing ${products.length} item${products.length === 1 ? '' : 's'}`}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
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
                placeholder="Search products by name..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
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
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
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
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm font-semibold text-slate-700 outline-none focus:border-brand-500 sm:w-44"
              >
                <option value="">Sort: Latest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Cards Grid */}
        <div className="mt-6">
          {loadingCats ? (
            <CategorySkeletonRow count={7} />
          ) : (
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5 md:grid-cols-8">
              <button
                type="button"
                onClick={() => selectCategory('All')}
                className={`flex flex-col items-center justify-center rounded-xl p-1.5 text-center transition sm:rounded-2xl sm:p-3 ${
                  selectedCategory === 'All'
                    ? 'bg-brand-600/90 text-white shadow-glow backdrop-blur-md ring-1 ring-white/40'
                    : 'glass-card text-slate-700'
                }`}
              >
                <span className="text-sm font-extrabold sm:text-xl">All</span>
                <span
                  className={`mt-0.5 text-[9px] font-semibold sm:mt-1 sm:text-[11px] ${
                    selectedCategory === 'All' ? 'text-brand-100' : 'text-slate-400'
                  }`}
                >
                  Items
                </span>
              </button>
              {categories.map((cat) => (
                <CategoryCard
                  key={cat._id}
                  category={cat}
                  active={selectedCategory.toLowerCase() === cat.name.toLowerCase()}
                  onClick={() => selectCategory(cat.name)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Products */}
        <div className="mt-8">
          {loadingProds ? (
            <ProductSkeletonGrid count={8} />
          ) : products.length === 0 ? (
            <div className="glass-panel rounded-3xl px-6 py-16 text-center">
              <p className="text-lg font-bold text-slate-900">No matching products</p>
              <p className="mt-1 text-sm text-slate-500">
                Try a different search keyword or reset your filters.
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
              className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
              staggerDelay={0.03}
            >
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </AnimatedList>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
