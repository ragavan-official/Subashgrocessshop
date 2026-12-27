import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  PhoneCall,
  MessageCircle,
  Clock,
  MapPin,
  ShoppingBag,
} from 'lucide-react';
import api from '../api/axios';
import SEO from '../components/SEO';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';
import ProductCard from '../components/common/ProductCard';

const STORE_PHONE = '094892 04601';
const STORE_WA = 'https://wa.me/919489204601';

const SITELINK_NAV = [
  { label: 'Groceries', to: '/products' },
  { label: 'Dal, Rice & Atta', to: '/dal-rice-atta' },
  { label: 'Masala & Spices', to: '/masala-spices' },
  { label: 'Dairy & Bakery', to: '/products?category=Dairy' },
  { label: 'Dry Fruits & Nuts', to: '/products?category=Snacks&subcategory=Dry%20Fruits%20%26%20Nuts' },
  { label: 'Snacks & Beverages', to: '/products?category=Snacks' },
  { label: 'Household Essentials', to: '/products?category=Household' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
  { label: 'Track Order', to: '/track-order' },
];

export default function CategoryLandingPage({
  path,
  seoTitle,
  seoDescription,
  heading,
  lead,
  bannerImage,
  bannerAlt,
  searchTerms = [],
  highlights = [],
}) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const results = await Promise.all(
          searchTerms.map((term) =>
            api
              .get(`/products/search?q=${encodeURIComponent(term)}`)
              .then((r) => r.data?.products || [])
              .catch(() => [])
          )
        );
        if (cancelled) return;
        const map = new Map();
        for (const list of results) {
          for (const p of list) {
            if (p?._id && !map.has(p._id)) map.set(p._id, p);
          }
        }
        setProducts(Array.from(map.values()).slice(0, 12));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [path]);

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ssgroceryshop.com/' },
      { '@type': 'ListItem', position: 2, name: heading, item: `https://ssgroceryshop.com${path}` },
    ],
  };

  return (
    <PageTransition>
      <SEO title={seoTitle} description={seoDescription} path={path} jsonLd={breadcrumbJsonLd} />
      <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
        <BackButton to="/" label="Back to Home" className="mb-3" />

        {/* Hero Card */}
        <section className="glass-panel overflow-hidden rounded-3xl">
          <div className="grid items-center gap-6 p-5 sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 ring-1 ring-brand-200">
                Subash Groceries Shop · Melapalayam
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#123524] sm:text-4xl">
                {heading}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#355846] sm:text-base">
                {lead}
              </p>

              {highlights.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {highlights.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-brand-200/80 bg-white px-3 py-1 text-xs font-bold text-[#123524]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={`tel:+919489204601`}
                  className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700"
                >
                  <PhoneCall className="h-4 w-4" /> Call {STORE_PHONE}
                </a>
                <a
                  href={`${STORE_WA}?text=${encodeURIComponent(`Hi Subash Groceries Shop, I would like to order ${heading}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#1ebe5d]"
                >
                  <MessageCircle className="h-4 w-4" /> Order on WhatsApp
                </a>
                <Link
                  to="/products"
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white px-5 py-2.5 text-sm font-bold text-[#123524] transition hover:bg-brand-50"
                >
                  <ShoppingBag className="h-4 w-4 text-brand-600" /> All Groceries
                </Link>
              </div>
            </div>

            {bannerImage && (
              <div className="overflow-hidden rounded-2xl border border-white/90 bg-white shadow-md lg:col-span-5">
                <div className="aspect-[22/10] w-full">
                  <img
                    src={bannerImage}
                    alt={bannerAlt}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Matching Live Products (shown automatically when stocked online) */}
        <section className="mt-6 sm:mt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#123524] sm:text-2xl">
              {products.length > 0 ? `Available Online — ${heading}` : `Order Directly from Our Store`}
            </h2>
            <Link
              to="/products"
              className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline sm:text-sm"
            >
              Browse All Products <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton h-52 rounded-2xl" />
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div className="glass-panel rounded-2xl p-6 text-center sm:p-8">
              <p className="text-base font-extrabold text-[#123524]">
                Stocked fresh at our Melapalayam store — order by Call or WhatsApp
              </p>
              <p className="mx-auto mt-1.5 max-w-xl text-sm text-[#355846]">
                Online catalogue entries for this section are updated regularly. You can order any{' '}
                <strong>{heading.replace(' in Melapalayam', '')}</strong> item right away by
                calling <strong>{STORE_PHONE}</strong> or messaging us on WhatsApp.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-[#355846]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-accent-600" />
                  Sri ulaga mutharamman kovil, opposite, Melapalayam, Tirunelveli 627005
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-brand-600" />
                  Hours: 07:00 AM – 01:30 PM
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Internal Links */}
        <nav
          aria-label="Explore Subash Groceries Shop"
          className="glass-panel mt-6 rounded-2xl p-4 sm:mt-8"
        >
          <h2 className="mb-2.5 text-sm font-extrabold text-[#123524]">
            Explore Subash Groceries Shop
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {SITELINK_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  item.to === path
                    ? 'bg-brand-600 text-white'
                    : 'border border-brand-200 bg-white text-[#123524] hover:border-brand-500 hover:bg-brand-50'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </PageTransition>
  );
}
