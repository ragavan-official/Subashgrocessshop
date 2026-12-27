import { useEffect, useState } from 'react';
import { Phone, MessageCircle, ArrowUp } from 'lucide-react';

const RAW_PHONE = (import.meta.env.VITE_STORE_PHONE || '9489204601').replace(/\D/g, '');
const WA_PHONE = RAW_PHONE.length === 10 ? `91${RAW_PHONE}` : RAW_PHONE;
const TEL_HREF = `tel:+${WA_PHONE}`;
const WA_HREF = `https://wa.me/${WA_PHONE}?text=${encodeURIComponent(
  'Hi Subash Groceries Shop, I would like to place an order or ask about groceries.'
)}`;

export default function FloatingContactButtons() {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let rafId = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        const next = window.scrollY > 180;
        setShowTop((prev) => (prev === next ? prev : next));
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      aria-label="Quick contact options"
      className="fixed bottom-24 right-3 z-30 flex flex-col items-center gap-2.5 md:bottom-6 md:right-5 md:gap-3"
    >
      {/* Call Button */}
      <a
        href={TEL_HREF}
        aria-label="Call Subash Groceries Shop"
        title="Call Us"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-200 bg-white text-brand-700 shadow-[0_6px_18px_rgba(18,53,36,0.14)] transition-colors duration-200 hover:border-brand-600 hover:bg-brand-600 hover:text-white active:scale-95 md:h-11 md:w-11"
      >
        <Phone className="h-[18px] w-[18px] md:h-5 md:w-5" strokeWidth={2.2} />
      </a>

      {/* WhatsApp / Message Button */}
      <a
        href={WA_HREF}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Message Subash Groceries Shop on WhatsApp"
        title="Message on WhatsApp"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#25D366]/45 bg-white text-[#25D366] shadow-[0_6px_18px_rgba(18,53,36,0.14)] transition-colors duration-200 hover:border-[#25D366] hover:bg-[#25D366] hover:text-white active:scale-95 md:h-11 md:w-11"
      >
        <MessageCircle className="h-5 w-5 md:h-[22px] md:w-[22px]" strokeWidth={2.2} />
      </a>

      {/* Scroll to Top Button */}
      {showTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          title="Back to Top"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-200 bg-white text-brand-800 shadow-[0_6px_18px_rgba(18,53,36,0.14)] transition-colors duration-200 hover:border-brand-600 hover:bg-brand-50 active:scale-95 md:h-11 md:w-11"
        >
          <ArrowUp className="h-[18px] w-[18px] md:h-5 md:w-5" strokeWidth={2.4} />
        </button>
      )}
    </div>
  );
}
