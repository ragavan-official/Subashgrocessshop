import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../api/axios';
import SEO from '../components/SEO';
import { FadeContent, Magnet } from '../components/reactbits';
import DiscountPosterSection from '../components/common/DiscountPosterSection';
import CategoryCard from '../components/common/CategoryCard';
import CategoryCarousel from '../components/common/CategoryCarousel';
import PromoBannerCarousel from '../components/common/PromoBannerCarousel';
import {
  CategorySkeletonRow,
  ProductSkeletonGrid,
} from '../components/common/SkeletonCard';
import PageTransition from '../components/common/PageTransition';
import ScrollStoryHome from '../components/ScrollStoryHome';

const HOME_JSON_LD = [
  {
    '@context': 'https://schema.org',
    '@type': 'GroceryStore',
    name: 'Subash Groceries Shop',
    alternateName: ['ssgroceryshop', 'ssgrocery', 'SS Grocery Shop'],
    url: 'https://ssgroceryshop.com/',
    logo: 'https://ssgroceryshop.com/logo.png',
    image: 'https://ssgroceryshop.com/og-image.jpg',
    telephone: '094892 04601',
    openingHours: 'Mo-Su 07:00-13:30',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Sri ulaga mutharamman kovil, opposite',
      addressLocality: 'Melapalayam',
      addressRegion: 'Tamil Nadu',
      postalCode: '627005',
      addressCountry: 'IN',
    },
    areaServed: ['Melapalayam', 'Tirunelveli'],
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ],
      opens: '07:00',
      closes: '13:30',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Subash Groceries Shop',
    alternateName: ['ssgroceryshop', 'ssgrocery', 'SS Grocery Shop', 'Subash Grocery Shop'],
    url: 'https://ssgroceryshop.com/',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://ssgroceryshop.com/products?search={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  },
];

export default function HomePage() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [posters, setPosters] = useState([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingProds, setLoadingProds] = useState(true);
  const [loadingPosters, setLoadingPosters] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoadingCats(true);
        setLoadingProds(true);
        setLoadingPosters(true);
        setError('');
        const [catRes, prodRes, posterRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products'),
          api.get('/posters').catch(() => ({ data: { posters: [] } })),
        ]);
        setCategories(catRes.data.categories || []);
        setProducts(prodRes.data.products || []);
        setPosters(posterRes.data.posters || []);
      } catch {
        setError('Unable to load products. Make sure the backend server is running.');
      } finally {
        setLoadingCats(false);
        setLoadingProds(false);
        setLoadingPosters(false);
      }
    };
    fetchAll();
  }, []);

  // Group products by category preserving category order
  const activeCombos = useMemo(
    () => posters.filter((p) => Array.isArray(p.comboItems) && p.comboItems.length > 0),
    [posters]
  );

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

  return (
    <>
      <SEO
        title="Subash Groceries Shop | Fresh Groceries Delivered Fast in Melapalayam, Tirunelveli"
        description="Subash Groceries Shop (ssgroceryshop.com) is a grocery shop in Melapalayam, Tirunelveli for dal, rice, atta, masala, spices, dairy, bakery, dry fruits, snacks, beverages and household essentials with home delivery."
        path="/"
        jsonLd={HOME_JSON_LD}
      />
      <ScrollStoryHome />
      <PageTransition>
        <div className="mx-auto max-w-7xl px-2.5 pb-6 pt-4 sm:px-6 sm:pb-8 sm:pt-8">
          {/* Admin-managed Discount Poster Section */}
          <DiscountPosterSection posters={posters} loading={loadingPosters} />

          {/* Error notice */}
          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}

          {/* Shop by Category Grid (all categories visible at once — no carousel) */}
          <FadeContent className="mt-5 sm:mt-7" delay={0.05}>
            <div className="mb-2 sm:mb-3">
              <h2 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                Shop by Category
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-sm">
                Tap any category to explore fresh picks
              </p>
            </div>

            {loadingCats ? (
              <CategorySkeletonRow count={7} />
            ) : (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-7">
                {categories.map((cat) => (
                  <CategoryCard
                    key={cat._id}
                    category={cat}
                    onClick={() =>
                      navigate(`/products?category=${encodeURIComponent(cat.name)}`)
                    }
                  />
                ))}
                <CategoryCard
                  key="combos"
                  category={{
                    name: 'Combos',
                    image: activeCombos[0]?.imageUrl || posters[0]?.imageUrl || '/logo-full.png',
                    productCount: activeCombos.length,
                    countLabel:
                      activeCombos.length > 0
                        ? `${activeCombos.length} ${activeCombos.length === 1 ? 'combo' : 'combos'}`
                        : 'View offers',
                  }}
                  onClick={() => navigate('/products?category=Combos')}
                />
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
            (() => {
              const hasFruits = categorySections.some(
                (s) => s.name.trim().toLowerCase() === 'fruits'
              );
              return (
                <>
                  {categorySections.map((section) => (
                    <Fragment key={section.key}>
                      <CategoryCarousel
                        title={section.name}
                        subtitle={section.subtitle}
                        categoryName={section.name}
                        products={section.products}
                      />
                      {section.name.trim().toLowerCase() === 'fruits' && (
                        <PromoBannerCarousel />
                      )}
                    </Fragment>
                  ))}
                  {!hasFruits && <PromoBannerCarousel />}
                </>
              );
            })()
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
