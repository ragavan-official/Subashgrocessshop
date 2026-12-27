import { Link } from 'react-router-dom';
import {
  Truck,
  ShieldCheck,
  Leaf,
  PhoneCall,
  Mail,
  MapPin,
  Clock,
  Navigation,
} from 'lucide-react';

const STORE_MAP_LINK = 'https://maps.app.goo.gl/fgaTFcWvhaf2qKKy5?g_st=aw';
const STORE_ADDRESS =
  'Opposite Sri Ulaga Mutharamman Kovil, Melapalayam, Tirunelveli, Tamil Nadu 627005';
const STORE_MAP_EMBED =
  'https://maps.google.com/maps?q=SS+Group+spices+trader+Wholesale+%26+Retailers,+Sri+ulaga+mutharamman+kovil,+opposite+Melapalayam,+Tirunelveli,+Tamil+Nadu+627005&t=&z=16&ie=UTF8&iwloc=&output=embed';

export default function Footer() {
  return (
    <footer
      id="contact-us"
      className="relative mt-16 scroll-mt-24 overflow-hidden border-t border-[#22C55E]/20 bg-gradient-to-br from-[#0B1F14] via-[#0F2A1B] to-[#08170F] pb-[calc(6rem+env(safe-area-inset-bottom,0px))] text-[#F6EEDC] md:mt-20 md:scroll-mt-[6.25rem] md:pb-[calc(2rem+env(safe-area-inset-bottom,0px))]"
    >
      {/* Subtle ambient emerald & amber glow matching the brand story stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 45% 50% at 15% 15%, rgba(34,197,94,0.16), transparent 70%), radial-gradient(ellipse 40% 45% at 88% 85%, rgba(245,158,11,0.11), transparent 70%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
        {/* Trust Strip — 3 Equal Dark Frosted Feature Cards */}
        <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {[
            {
              icon: Truck,
              title: 'Fast Doorstep Delivery',
              desc: 'Rs.20 (Rs.100–499) · Free above Rs.499',
              bg: 'bg-[#22C55E]/15 text-[#22C55E] ring-[#22C55E]/30',
            },
            {
              icon: Leaf,
              title: '100% Farm Fresh',
              desc: 'Hand-picked daily essentials',
              bg: 'bg-[#F59E0B]/15 text-[#F59E0B] ring-[#F59E0B]/30',
            },
            {
              icon: ShieldCheck,
              title: 'Safe Payments',
              desc: 'Cash on Delivery',
              bg: 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30',
            },
          ].map(({ icon: Icon, title, desc, bg }) => (
            <div
              key={title}
              className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.06] p-4 transition-colors hover:border-[#22C55E]/35 hover:bg-white/[0.09]"
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${bg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#F6EEDC]">{title}</p>
                <p className="text-xs text-[#F6EEDC]/65">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Main 2-Column Balanced Grid: Brand & Contact | Store Location Map */}
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          {/* Left Panel: Brand + Contact Cards + Hours + Address */}
          <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-white/[0.06] p-6 sm:p-7 lg:col-span-6">
            <div>
              <Link to="/" className="group inline-flex flex-wrap items-center gap-4">
                <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-[0_12px_30px_rgba(34,197,94,0.34)] ring-2 ring-white/50 transition group-hover:scale-105 sm:h-32 sm:w-32">
                  <img
                    src="/logo-full.png"
                    alt="Subash Groceries Shop — Fresh Groceries, Delivered Fast"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <span className="block text-xl font-extrabold tracking-tight text-[#F6EEDC] sm:text-2xl">
                    Subash <span className="text-[#22C55E]">Groceries</span>
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F59E0B]">
                    Fresh Groceries, Delivered Fast
                  </span>
                </div>
              </Link>

              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#F6EEDC]/75">
                Your neighbourhood grocery store for fresh vegetables, seasonal fruits, pure dairy,
                bakery, snacks, and everyday household essentials.
              </p>

              {/* Contact Cards */}
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
                <a
                  href="tel:+919489204601"
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0B1F14]/70 px-4 py-3 transition hover:border-[#22C55E]/50"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22C55E]/15 text-[#22C55E]">
                    <PhoneCall className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#F6EEDC]/50">
                      Phone
                    </p>
                    <p className="whitespace-nowrap text-sm font-bold text-[#F6EEDC]">
                      +91 94892 04601
                    </p>
                  </div>
                </a>

                <a
                  href="mailto:ssgroupgrocerystore.27@gmail.com"
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0B1F14]/70 px-4 py-3 transition hover:border-[#F59E0B]/50"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B]/15 text-[#F59E0B]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#F6EEDC]/50">
                      Email
                    </p>
                    <p className="break-all text-xs font-bold leading-snug text-[#F6EEDC] sm:text-[13px]">
                      ssgroupgrocerystore.27@gmail.com
                    </p>
                  </div>
                </a>
              </div>
            </div>

            {/* Address + Store Hours Footer Strip */}
            <div className="mt-6 space-y-2.5 border-t border-white/10 pt-4 text-xs text-[#F6EEDC]/75">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                <span>{STORE_ADDRESS}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[#22C55E]" />
                <span>Open daily: 7:00 AM – 10:30 PM</span>
              </div>
            </div>
          </div>

          {/* Right Panel: Embedded Store Map Card */}
          <div className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06] p-3 sm:p-4 lg:col-span-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F59E0B]/15 text-[#F59E0B]">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-[#F6EEDC]">Find Our Store</h3>
                  <p className="text-[11px] text-[#F6EEDC]/55">Melapalayam, Tirunelveli</p>
                </div>
              </div>

              <a
                href={STORE_MAP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E] px-4 py-2 text-xs font-extrabold text-[#0B1F14] shadow-[0_6px_18px_rgba(34,197,94,0.3)] transition hover:bg-[#16a34a] hover:text-white"
              >
                <Navigation className="h-3.5 w-3.5" />
                Get Directions
              </a>
            </div>

            <div className="relative flex-1 overflow-hidden rounded-2xl ring-1 ring-white/15">
              <iframe
                title="Subash Groceries Shop Location"
                src={STORE_MAP_EMBED}
                className="h-56 w-full border-0 sm:h-64 lg:h-full lg:min-h-[240px]"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>

        {/* Sitelink Navigation Row */}
        <nav
          aria-label="Footer quick links"
          className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-white/10 pt-5 text-xs font-semibold text-[#F6EEDC]/75 sm:justify-start"
        >
          {[
            { label: 'Groceries', to: '/products' },
            { label: 'Dal, Rice & Atta', to: '/dal-rice-atta' },
            { label: 'Masala & Spices', to: '/masala-spices' },
            { label: 'Dairy & Bakery', to: '/products?category=Dairy' },
            { label: 'Dry Fruits & Nuts', to: '/products?category=Snacks&subcategory=Dry%20Fruits%20%26%20Nuts' },
            { label: 'Snacks & Beverages', to: '/products?category=Snacks' },
            { label: 'Household Essentials', to: '/products?category=Household' },
            { label: 'Contact Us', to: '/contact' },
            { label: 'Track Order', to: '/track-order' },
            { label: 'About Us', to: '/about' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="transition hover:text-[#22C55E]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Bottom Copyright & Developer Credit Bar */}
        <div className="mt-4 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-4 text-center text-xs text-[#F6EEDC]/60 sm:flex-row sm:text-left">
          <div>
            <p className="font-semibold text-[#F6EEDC]/80">
              Subash Groceries Shop | ssgroceryshop.com | Melapalayam, Tirunelveli | 094892 04601
            </p>
            <p className="mt-0.5">© {new Date().getFullYear()} Subash Groceries Shop. All rights reserved.</p>
          </div>
          <p className="font-medium text-[#F6EEDC]/80">
            Developed by <span className="font-bold text-[#22C55E]">KRStudio</span>
            <span className="mx-2 text-[#F6EEDC]/25">·</span>
            Ph no:{' '}
            <a
              href="tel:9360634447"
              className="font-bold text-[#F59E0B] transition hover:underline"
            >
              9360634447
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
