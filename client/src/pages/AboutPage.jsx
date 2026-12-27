import { Link } from 'react-router-dom';
import { MapPin, Clock, PhoneCall, Truck, ShieldCheck, ArrowRight } from 'lucide-react';
import SEO from '../components/SEO';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';

const BREADCRUMB_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ssgroceryshop.com/' },
    { '@type': 'ListItem', position: 2, name: 'About Us', item: 'https://ssgroceryshop.com/about' },
  ],
};

export default function AboutPage() {
  return (
    <PageTransition>
      <SEO
        title="About Subash Groceries Shop"
        description="Learn about Subash Groceries Shop (ssgroceryshop.com) in Melapalayam, Tirunelveli — your trusted neighbourhood store for dal, rice, atta, masala, spices, dairy, bakery, dry fruits, snacks, beverages and household essentials."
        path="/about"
        jsonLd={BREADCRUMB_JSON_LD}
      />
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <BackButton to="/" label="Back to Home" className="mb-4" />

        <div className="glass-panel rounded-3xl p-6 sm:p-10">
          <span className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 ring-1 ring-brand-200">
            ssgroceryshop.com · Melapalayam, Tirunelveli
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#123524] sm:text-4xl">
            About Subash Groceries Shop
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#355846] sm:text-base">
            <strong>Subash Groceries Shop</strong> is a neighbourhood grocery store located
            opposite Sri ulaga mutharamman kovil, Melapalayam, Tirunelveli, Tamil Nadu 627005. We
            supply everyday kitchen staples including <strong>dal, rice, atta, masala, spices,</strong>{' '}
            <strong>dairy, bakery, dry fruits, snacks, beverages</strong>, and{' '}
            <strong>household essentials</strong> with convenient online ordering and doorstep
            delivery across Melapalayam and nearby areas.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-brand-100 bg-[#F7FDF3] p-4">
              <Truck className="h-5 w-5 text-brand-600" />
              <h2 className="mt-2 text-sm font-extrabold text-[#123524]">Simple Delivery</h2>
              <p className="mt-1 text-xs text-[#355846]">
                Min order Rs.100 · Rs.20 delivery (Rs.100–Rs.499) · FREE delivery above Rs.499.
              </p>
            </div>
            <div className="rounded-2xl border border-brand-100 bg-[#FFF8E7] p-4">
              <ShieldCheck className="h-5 w-5 text-accent-600" />
              <h2 className="mt-2 text-sm font-extrabold text-[#123524]">Easy Ordering</h2>
              <p className="mt-1 text-xs text-[#355846]">
                Order with or without login using Cash on Delivery, GPS address pinning, and live
                order tracking.
              </p>
            </div>
            <div className="rounded-2xl border border-brand-100 bg-[#F7FDF3] p-4">
              <Clock className="h-5 w-5 text-brand-600" />
              <h2 className="mt-2 text-sm font-extrabold text-[#123524]">Store Hours</h2>
              <p className="mt-1 text-xs text-[#355846]">
                Opening hours: 07:00 AM – 01:30 PM. Call us anytime at{' '}
                <a href="tel:+919489204601" className="font-bold text-brand-700 underline">
                  094892 04601
                </a>
                .
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-brand-100 bg-white/90 p-4 text-sm text-[#355846]">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
              <span>
                <strong>Address:</strong> Sri ulaga mutharamman kovil, opposite, Melapalayam,
                Tirunelveli, Tamil Nadu 627005
              </span>
            </p>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-bold text-white shadow-glow hover:bg-brand-700"
            >
              Groceries <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/dal-rice-atta"
              className="rounded-full border border-brand-200 bg-white px-5 py-2.5 text-sm font-bold text-[#123524] hover:bg-brand-50"
            >
              Dal, Rice &amp; Atta
            </Link>
            <Link
              to="/masala-spices"
              className="rounded-full border border-brand-200 bg-white px-5 py-2.5 text-sm font-bold text-[#123524] hover:bg-brand-50"
            >
              Masala &amp; Spices
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 rounded-full border border-accent-300 bg-[#FFF8E7] px-5 py-2.5 text-sm font-bold text-[#123524] hover:bg-amber-100"
            >
              <PhoneCall className="h-4 w-4 text-accent-600" /> Contact Us
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
