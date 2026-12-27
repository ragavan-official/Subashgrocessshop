import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, MapPin, CreditCard, RefreshCw, ArrowRight, Copy, Check, MessageSquareText } from 'lucide-react';
import api from '../api/axios';
import SEO from '../components/SEO';
import StatusBadge from '../components/common/StatusBadge';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';
import { AnimatedList } from '../components/reactbits';
import { useToast } from '../context/ToastContext';
import { formatDate, formatRs, getImageUrl } from '../utils/format';

const TRACK_STEPS = ['Pending', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered'];

export default function MyOrdersPage() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState('');

  const handleCopy = async (trackingId) => {
    try {
      await navigator.clipboard.writeText(trackingId);
      setCopiedId(trackingId);
      toast.success(`Copied ${trackingId}`);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      toast.info(`Tracking ID: ${trackingId}`);
    }
  };

  const loadOrders = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/orders/my-orders');
      setOrders(data.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  return (
    <PageTransition>
      <SEO title="My Orders | Subash Groceries Shop" path="/orders" noindex />
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <BackButton fallback="/" label="Back" className="mb-3" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              My Orders
            </h1>
            <p className="text-sm text-slate-500">Track live status of your grocery deliveries</p>
          </div>
          <button
            type="button"
            onClick={loadOrders}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Status
          </button>
        </div>

        <div className="mt-6">
          {loading ? (
            <div className="space-y-4">
              <div className="skeleton h-44 rounded-2xl" />
              <div className="skeleton h-44 rounded-2xl" />
            </div>
          ) : orders.length === 0 ? (
            <div className="glass-panel rounded-3xl px-6 py-20 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <Package className="h-8 w-8" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-slate-900">No orders yet</h2>
              <p className="mt-1 text-sm text-slate-500">
                Once you place an order, you can track it live right here.
              </p>
              <Link
                to="/categories"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-glow"
              >
                Shop Now <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <AnimatedList className="space-y-4" staggerDelay={0.05}>
              {orders.map((order) => {
                const isCancelled = order.orderStatus === 'Cancelled';
                const currentStep = TRACK_STEPS.indexOf(order.orderStatus);
                return (
                  <div
                    key={order._id}
                    className="glass-panel overflow-hidden rounded-2xl"
                  >
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/60 bg-white/40 px-5 py-3.5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-xs font-bold text-slate-500">
                            ORDER <span className="font-mono text-slate-900">#{order._id.slice(-8).toUpperCase()}</span>
                          </p>
                          {order.trackingId && (
                            <button
                              type="button"
                              onClick={() => handleCopy(order.trackingId)}
                              title="Copy Tracking ID"
                              className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-brand-800 transition hover:bg-brand-100"
                            >
                              {order.trackingId}
                              {copiedId === order.trackingId ? (
                                <Check className="h-3 w-3 text-brand-600" />
                              ) : (
                                <Copy className="h-3 w-3 opacity-75" />
                              )}
                            </button>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">{formatDate(order.createdAt)}</p>
                      </div>
                      <StatusBadge status={order.orderStatus} />
                    </div>

                    {/* Progress Tracker */}
                    {!isCancelled && (
                      <div className="border-b border-slate-100 px-5 py-4">
                        <div className="flex items-center justify-between">
                          {TRACK_STEPS.map((step, idx) => {
                            const done = idx <= currentStep;
                            return (
                              <div key={step} className="flex flex-1 flex-col items-center">
                                <div className="flex w-full items-center">
                                  <div
                                    className={`h-1 flex-1 ${
                                      idx === 0
                                        ? 'bg-transparent'
                                        : done
                                        ? 'bg-brand-500'
                                        : 'bg-slate-200'
                                    }`}
                                  />
                                  <div
                                    className={`h-3.5 w-3.5 rounded-full border-2 transition ${
                                      done
                                        ? 'border-brand-600 bg-brand-600'
                                        : 'border-slate-300 bg-white'
                                    }`}
                                  />
                                  <div
                                    className={`h-1 flex-1 ${
                                      idx === TRACK_STEPS.length - 1
                                        ? 'bg-transparent'
                                        : idx < currentStep
                                        ? 'bg-brand-500'
                                        : 'bg-slate-200'
                                    }`}
                                  />
                                </div>
                                <span
                                  className={`mt-1.5 hidden text-[10px] font-bold sm:block ${
                                    done ? 'text-brand-700' : 'text-slate-400'
                                  }`}
                                >
                                  {step}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Items & Totals */}
                    <div className="grid gap-4 p-5 md:grid-cols-12">
                      <ul className="space-y-2.5 md:col-span-8">
                        {order.items.map((item, idx) => (
                          <li key={idx} className="flex items-center gap-3">
                            <img
                              src={getImageUrl(item.image)}
                              alt={item.name}
                              className="h-12 w-12 rounded-xl bg-slate-50 object-cover ring-1 ring-slate-100"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold text-slate-800">{item.name}</p>
                              <p className="text-xs text-slate-500">
                                {item.quantity} × {formatRs(item.price)}
                                {item.unit ? ` (${item.unit})` : ''}
                              </p>
                            </div>
                            <span className="text-sm font-bold text-slate-900">
                              {formatRs(item.price * item.quantity)}
                            </span>
                          </li>
                        ))}
                        {order.customerNote && (
                          <li className="flex items-start gap-2 rounded-xl border border-amber-200 bg-[#FFF8E7] px-3 py-2 text-xs text-slate-800">
                            <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                            <div className="min-w-0">
                              <span className="block text-[10px] font-extrabold uppercase tracking-wide text-amber-800">
                                Message to Shopkeeper
                              </span>
                              <span className="mt-0.5 block whitespace-pre-wrap break-words font-medium leading-snug">
                                {order.customerNote}
                              </span>
                            </div>
                          </li>
                        )}
                      </ul>

                      <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600 md:col-span-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                        <p className="flex items-start gap-1.5">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                          <span>
                            <strong className="text-slate-800">{order.address?.name}</strong>
                            <br />
                            {order.address?.street}, {order.address?.city} - {order.address?.pincode}
                            <br />
                            {order.address?.phone}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <CreditCard className="h-3.5 w-3.5 text-accent-500" />
                          <span className="font-semibold text-slate-700">{order.paymentMethod}</span>
                        </p>
                        <div className="border-t border-dashed border-slate-200 pt-2">
                          <div className="flex justify-between">
                            <span>Delivery</span>
                            <span className="font-semibold">
                              {order.deliveryCharge === 0 ? 'FREE' : formatRs(order.deliveryCharge)}
                            </span>
                          </div>
                          <div className="mt-1 flex justify-between text-sm font-extrabold text-slate-900">
                            <span>Total</span>
                            <span>{formatRs(order.totalAmount)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </AnimatedList>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
