import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Check,
  Package,
  ArrowRight,
  Home,
  Copy,
  MessageCircle,
  MessageSquareText,
  Truck,
} from 'lucide-react';
import api from '../api/axios';
import SEO from '../components/SEO';
import Confetti from '../components/common/Confetti';
import PageTransition from '../components/common/PageTransition';
import { BlurText, Magnet } from '../components/reactbits';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatRs } from '../utils/format';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const [order, setOrder] = useState(location.state?.order || null);
  const [copied, setCopied] = useState(false);

  const isGuestOrder = Boolean(location.state?.isGuestOrder || !isAuthenticated);
  const whatsappShopUrl = location.state?.whatsappShopUrl || '';
  const whatsappCustomerUrl = location.state?.whatsappCustomerUrl || '';

  useEffect(() => {
    if (!order && id && isAuthenticated) {
      api
        .get(`/orders/${id}`)
        .then(({ data }) => setOrder(data.order))
        .catch(() => {});
    }
  }, [id, order, isAuthenticated]);

  const handleCopyTracking = async () => {
    if (!order?.trackingId) return;
    try {
      await navigator.clipboard.writeText(order.trackingId);
      setCopied(true);
      toast.success(`Copied ${order.trackingId}`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(`Tracking ID: ${order.trackingId}`);
    }
  };

  // Fallback WhatsApp link if user navigated back or opened state without prebuilt URL
  const buildFallbackWa = (phone) => {
    if (!order?.trackingId) return '';
    const digits = String(phone || '').replace(/\D/g, '');
    const waNum = digits.length === 10 ? `91${digits}` : digits;
    const msg = [
      'Subash Groceries Shop - Order Confirmed!',
      `Order / Tracking ID: ${order.trackingId}`,
      ...(order.customerNote ? [`Customer Message: ${order.customerNote}`] : []),
      `Total: Rs.${order.totalAmount}`,
      `Track: ${window.location.origin}/track?id=${order.trackingId}`,
    ].join('\n');
    return `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`;
  };

  const shopWaLink = whatsappShopUrl || buildFallbackWa('919489204601');
  const customerWaLink =
    whatsappCustomerUrl || (order?.address?.phone ? buildFallbackWa(order.address.phone) : '');

  return (
    <PageTransition>
      <SEO title="Order Confirmed | Subash Groceries Shop" path="/order-success" noindex />
      <Confetti count={52} />
      <div className="mx-auto max-w-2xl px-4 py-12 text-center sm:py-16">
        <div className="glass-panel rounded-3xl p-7 sm:p-11">
          {/* Animated Checkmark */}
          <motion.div
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-[0_18px_40px_rgba(22,163,74,0.38)]"
          >
            <motion.div
              initial={{ pathLength: 0, scale: 0.4 }}
              animate={{ pathLength: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.45 }}
            >
              <Check className="h-12 w-12" strokeWidth={3.2} />
            </motion.div>
          </motion.div>

          <h1 className="mt-6 text-2xl font-extrabold text-slate-900 sm:text-4xl">
            <BlurText
              text="Order Placed Successfully!"
              delay={70}
              animateBy="words"
              immediate
              className="justify-center"
            />
          </h1>

          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            Thank you for shopping with <strong className="text-brand-700">Subash Groceries Shop</strong>.
            {isGuestOrder
              ? ' Save or send your Tracking ID on WhatsApp right now!'
              : ' We are packing your fresh groceries right now!'}
          </p>

          <div className="mx-auto mt-6 max-w-sm rounded-2xl border border-brand-200 bg-brand-50/75 p-4 text-left">
            {order?.trackingId && (
              <div className="mb-3 flex items-center justify-between rounded-xl border border-brand-200 bg-white/95 px-3.5 py-2.5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
                    Order / Tracking ID
                  </p>
                  <p className="font-mono text-lg font-extrabold text-slate-900">
                    {order.trackingId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyTracking}
                  className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-brand-700"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Order Reference</span>
              <span className="font-mono text-xs font-bold text-brand-800">
                #{id?.slice(-8).toUpperCase()}
              </span>
            </div>
            {order && (
              <div className="mt-3 flex items-center justify-between border-t border-brand-200/60 pt-3 text-sm">
                <span className="text-slate-600">
                  {order.paymentMethod} · {order.items?.length} item(s)
                </span>
                <span className="font-extrabold text-slate-900">
                  {formatRs(order.totalAmount)}
                </span>
              </div>
            )}
            {order?.customerNote && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-[#FFF8E7] px-3 py-2 text-xs text-slate-800">
                <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <div className="min-w-0">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wide text-amber-800">
                    Your Message to Shopkeeper
                  </span>
                  <span className="mt-0.5 block whitespace-pre-wrap break-words font-medium leading-snug">
                    {order.customerNote}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* WhatsApp Order ID Actions */}
          {order?.trackingId && (
            <div className="mx-auto mt-5 flex max-w-sm flex-col gap-2.5">
              <a
                href={shopWaLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#1ebe5d]"
              >
                <MessageCircle className="h-4 w-4" />
                Send Order ID on WhatsApp
              </a>
              {customerWaLink && (
                <a
                  href={customerWaLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#25D366]/50 bg-white px-6 py-2.5 text-xs font-bold text-[#128C7E] transition hover:bg-[#25D366]/10"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Save ID to My WhatsApp ({order.address?.phone})
                </a>
              )}
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {order?.trackingId && (
              <Magnet>
                <Link
                  to={`/track?id=${encodeURIComponent(order.trackingId)}`}
                  className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700"
                >
                  <Truck className="h-4 w-4" /> Track Delivery <ArrowRight className="h-4 w-4" />
                </Link>
              </Magnet>
            )}
            {isAuthenticated && (
              <Link
                to="/orders"
                className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition ${
                  order?.trackingId
                    ? 'border border-brand-200 bg-brand-50 text-brand-800 hover:bg-brand-100'
                    : 'bg-brand-600 text-white shadow-glow hover:bg-brand-700'
                }`}
              >
                <Package className="h-4 w-4" /> My Orders
              </Link>
            )}
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <Home className="h-4 w-4" /> Back to Home
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
