import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  Zap,
  ShieldCheck,
  Leaf,
  Clock,
  Sparkles,
  MapPin,
  ChevronDown,
} from 'lucide-react';
import api from '../api/axios';
import SEO from '../components/SEO';
import {
  Aurora,
  GradientText,
  FadeContent,
  Magnet,
  StarBorder,
} from '../components/reactbits';
import CategoryCard from '../components/common/CategoryCard';
import CategoryCarousel from '../components/common/CategoryCarousel';
import PromoBannerCarousel from '../components/common/PromoBannerCarousel';
import {
  CategorySkeletonRow,
  ProductSkeletonGrid,
} from '../components/common/SkeletonCard';
import PageTransition from '../components/common/PageTransition';
import ScrollStoryHome from '../components/ScrollStoryHome';

const HOME_FAQS = [
  {
    q: 'How to order groceries online?',
    a: 'Browse categories or search for items, pick your preferred weight or unit size, add products to your cart, enter your delivery address (or tap Current Location for GPS), and place your order with Cash on Delivery. No login is required to place an order.',
  },
  {
    q: 'Which areas do you deliver to?',
    a: 'Subash Groceries Shop delivers across Melapalayam, Tirunelveli and nearby areas from our store at Sri ulaga mutharamman kovil, opposite, Melapalayam, Tirunelveli, Tamil Nadu 627005.',
  },
  {
    q: 'What are the delivery charges and store hours?',
    a: 'Opening hours are 7:00 AM to 1:30 PM daily. Minimum order is Rs.100. Delivery is Rs.20 for orders from Rs.100 to Rs.499, and FREE on orders above Rs.499.',
  },
  {
    q: 'How can I track my order?',
    a: 'After placing an order, you receive a unique Tracking ID (like SG1001). Open the Track Delivery page from the navbar and enter your Tracking ID to check live order status from Pending to Delivered.',
  },
  {
    q: 'What categories are available?',
    a: 'You can shop fresh Vegetables, Fruits, Dairy, Bakery, Snacks, Beverages, and Household essentials — organized into subcategories for quick browsing.',
  },
];

const HOME_JSON_LD = [
  {
    '@context': 'https://schema.org',
    '@type': 'GroceryStore',
    name: 'Subash Groceries Shop',
    url: 'https://ssgroceryshop.com/',
    logo: 'https://ssgroceryshop.com/logo.png',
    image: 'https://ssgroceryshop.com/og-image.jpg',
    telephone: '094892 04601',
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
    url: 'https://ssgroceryshop.com/',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://ssgroceryshop.com/products?search={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: HOME_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  },
];

export default function HomePage() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingProds, setLoadingProds] = useState(true);
  const [error, setError] = useState('');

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
      <SEO
        title="Subash Groceries Shop | Fresh Groceries Delivered Fast in Melapalayam"
        description="Order fresh vegetables, fruits, dairy, bakery, masala, dry fruits, snacks, beverages and household essentials online from Subash Groceries Shop in Melapalayam, Tirunelveli. Fast grocery home delivery."
        ogDescription="Order fresh vegetables, fruits, dairy, bakery, masala, dry fruits, snacks and household essentials online in Melapalayam, Tirunelveli."
        path="/"
        jsonLd={HOME_JSON_LD}
      />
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
                    Fresh Groceries
                  </GradientText>
                  <br />
                  <span>Delivered Fast in Melapalayam</span>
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

          {/* Local Info, Ordering Guide & FAQs (natural customer content matching FAQPage JSON-LD) */}
          <FadeContent className="mt-8 sm:mt-10" delay={0.08}>
            <section
              aria-labelledby="why-choose-heading"
              className="glass-panel rounded-2xl p-5 sm:rounded-3xl sm:p-8"
            >
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2
                    id="why-choose-heading"
                    className="text-xl font-extrabold tracking-tight text-[#123524] sm:text-2xl"
                  >
                    Why Choose Subash Groceries Shop
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#355846]">
                    Your neighbourhood grocery store in <strong>Melapalayam, Tirunelveli</strong>{' '}
                    supplying hand-picked vegetables, seasonal fruits, pure dairy, bakery items,
                    masala, dry fruits, snacks, beverages, and daily household essentials — open{' '}
                    <strong>7:00 AM to 1:30 PM</strong>.
                  </p>

                  <div className="mt-4 space-y-2 rounded-2xl border border-brand-100 bg-[#F7FDF3] p-4 text-xs text-[#355846] sm:text-sm">
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
                      <span>
                        <strong>Delivery Areas:</strong> Melapalayam, Tirunelveli &amp; nearby
                        areas (Sri ulaga mutharamman kovil, opposite, Melapalayam, Tirunelveli,
                        Tamil Nadu 627005)
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      <span>
                        <strong>How Ordering Works:</strong> Browse &amp; add items → Enter address
                        (or GPS pin) → Confirm with Cash on Delivery → Track live using your
                        Tracking ID.
                      </span>
                    </p>
                  </div>

                  {categories.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {categories.map((cat) => (
                        <Link
                          key={cat._id}
                          to={`/products?category=${encodeURIComponent(cat.name)}`}
                          className="rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-bold text-[#123524] transition hover:border-brand-500 hover:bg-brand-50"
                        >
                          {cat.name}
                        </Link>
                      ))}
                      <Link
                        to="/track"
                        className="rounded-full border border-accent-300 bg-[#FFF8E7] px-3 py-1 text-xs font-bold text-[#123524] transition hover:bg-amber-100"
                      >
                        Track Delivery
                      </Link>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7">
                  <h2 className="mb-3 text-lg font-extrabold tracking-tight text-[#123524] sm:text-xl">
                    Frequently Asked Questions
                  </h2>
                  <div className="space-y-2">
                    {HOME_FAQS.map((item) => (
                      <details
                        key={item.q}
                        className="group rounded-2xl border border-brand-100 bg-white/90 px-4 py-3 transition open:border-brand-300 open:shadow-sm"
                      >
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-[#123524]">
                          <span>{item.q}</span>
                          <ChevronDown className="h-4 w-4 shrink-0 text-brand-600 transition-transform duration-200 group-open:rotate-180" />
                        </summary>
                        <p className="mt-2 text-xs leading-relaxed text-[#355846] sm:text-sm">
                          {item.a}
                        </p>
                      </details>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </FadeContent>
        </div>
      </PageTransition>
    </>
  );
}
