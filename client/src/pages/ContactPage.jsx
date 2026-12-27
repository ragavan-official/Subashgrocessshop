import { Link } from 'react-router-dom';
import { PhoneCall, Mail, MapPin, Clock, MessageCircle, Navigation } from 'lucide-react';
import SEO from '../components/SEO';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';

const STORE_MAP_LINK = 'https://maps.app.goo.gl/fgaTFcWvhaf2qKKy5?g_st=aw';
const STORE_MAP_EMBED =
  'https://maps.google.com/maps?q=SS+Group+spices+trader+Wholesale+%26+Retailers,+Sri+ulaga+mutharamman+kovil,+opposite+Melapalayam,+Tirunelveli,+Tamil+Nadu+627005&t=&z=16&ie=UTF8&iwloc=&output=embed';

const BREADCRUMB_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ssgroceryshop.com/' },
    { '@type': 'ListItem', position: 2, name: 'Contact Us', item: 'https://ssgroceryshop.com/contact' },
  ],
};

export default function ContactPage() {
  return (
    <PageTransition>
      <SEO
        title="Contact Subash Groceries Shop Melapalayam"
        description="Contact Subash Groceries Shop in Melapalayam, Tirunelveli. Call 094892 04601, email ssgroupgrocerystore.27@gmail.com, or visit opposite Sri ulaga mutharamman kovil, Melapalayam, Tamil Nadu 627005."
        path="/contact"
        jsonLd={BREADCRUMB_JSON_LD}
      />
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <BackButton to="/" label="Back to Home" className="mb-4" />

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-6">
            <span className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 ring-1 ring-brand-200">
              Subash Groceries Shop · Melapalayam
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#123524] sm:text-3xl">
              Contact Subash Groceries Shop
            </h1>
            <p className="mt-2 text-sm text-[#355846]">
              Reach us for grocery orders, bulk enquiries, dal, rice, atta, masala, spices, and
              home delivery in Melapalayam and Tirunelveli.
            </p>

            <div className="mt-6 space-y-3">
              <a
                href="tel:+919489204601"
                className="flex items-center gap-3 rounded-2xl border border-brand-200 bg-white p-4 transition hover:border-brand-500"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                  <PhoneCall className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Phone
                  </p>
                  <p className="text-sm font-extrabold text-[#123524]">094892 04601</p>
                </div>
              </a>

              <a
                href="mailto:ssgroupgrocerystore.27@gmail.com"
                className="flex items-center gap-3 rounded-2xl border border-brand-200 bg-white p-4 transition hover:border-accent-500"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF8E7] text-accent-600">
                  <Mail className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Email
                  </p>
                  <p className="break-all text-sm font-extrabold text-[#123524]">
                    ssgroupgrocerystore.27@gmail.com
                  </p>
                </div>
              </a>

              <div className="flex items-start gap-3 rounded-2xl border border-brand-100 bg-[#F7FDF3] p-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent-600" />
                <div className="text-sm text-[#355846]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Address
                  </p>
                  <p className="font-semibold text-[#123524]">
                    Sri ulaga mutharamman kovil, opposite, Melapalayam, Tirunelveli, Tamil Nadu
                    627005
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-brand-100 bg-[#F7FDF3] p-4">
                <Clock className="h-5 w-5 shrink-0 text-brand-600" />
                <div className="text-sm text-[#355846]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Opening Hours
                  </p>
                  <p className="font-semibold text-[#123524]">07:00 AM – 01:30 PM (Daily)</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="https://wa.me/919489204601"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-[#1ebe5d]"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp Us
              </a>
              <a
                href={STORE_MAP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-5 py-2.5 text-sm font-bold text-[#123524] hover:bg-brand-50"
              >
                <Navigation className="h-4 w-4 text-brand-600" /> Directions
              </a>
              <Link
                to="/track-order"
                className="rounded-full border border-accent-300 bg-[#FFF8E7] px-5 py-2.5 text-sm font-bold text-[#123524] hover:bg-amber-100"
              >
                Track Order
              </Link>
            </div>
          </div>

          <div className="glass-panel overflow-hidden rounded-3xl p-3 lg:col-span-6">
            <iframe
              title="Subash Groceries Shop Map - Melapalayam, Tirunelveli"
              src={STORE_MAP_EMBED}
              className="h-80 w-full rounded-2xl border-0 lg:h-full lg:min-h-[420px]"
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
