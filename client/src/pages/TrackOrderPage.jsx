import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Truck,
  Check,
  Clock,
  XCircle,
  Loader2,
  Search,
  ArrowRight,
} from 'lucide-react';
import api from '../api/axios';
import SEO from '../components/SEO';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';
import { formatDate, formatRs } from '../utils/format';

const TIMELINE_STEPS = [
  'Pending',
  'Confirmed',
  'Packed',
  'Out for Delivery',
  'Delivered',
];

function DeliveryRiderSvg({ className = 'h-12 w-16' }) {
  return (
    <svg viewBox="0 0 96 68" className={className} aria-hidden="true">
      <rect x="8" y="18" width="24" height="22" rx="4" fill="#16a34a" />
      <rect x="12" y="25" width="16" height="3" rx="1.5" fill="#ffffff" />
      <circle cx="48" cy="15" r="7" fill="#1e293b" />
      <path d="M40 14 C41 6 56 6 56 15 Z" fill="#f97316" />
      <path d="M44 23 L54 25 L62 35 L42 36 Z" fill="#16a34a" />
      <path d="M22 46 L68 46 L74 34 L62 34 L54 42 L26 42 Z" fill="#334155" />
      <circle cx="28" cy="52" r="9" fill="#0f172a" stroke="#e2e8f0" strokeWidth="3.5" />
      <circle cx="68" cy="52" r="9" fill="#0f172a" stroke="#e2e8f0" strokeWidth="3.5" />
      <circle cx="28" cy="52" r="2.5" fill="#22c55e" />
      <circle cx="68" cy="52" r="2.5" fill="#f97316" />
      <circle cx="77" cy="36" r="3.5" fill="#facc15" />
    </svg>
  );
}

export default function TrackOrderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlId = searchParams.get('id') || '';

  const [trackingInput, setTrackingInput] = useState(urlId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const runLookup = useCallback(async (rawId, updateUrl = true) => {
    const cleaned = String(rawId || '').trim().toUpperCase();
    if (!cleaned) {
      setError('Please enter your Tracking ID.');
      setResult(null);
      return;
    }

    try {
      setLoading(true);
      setError('');
      if (updateUrl) {
        setSearchParams({ id: cleaned }, { replace: true });
      }
      const { data } = await api.get(`/orders/track/${encodeURIComponent(cleaned)}`);
      setResult(data);
    } catch (err) {
      setResult(null);
      if (err.response?.status === 404) {
        setError('Tracking ID not found. Please check and try again.');
      } else {
        setError(err.response?.data?.message || 'Unable to check tracking status right now.');
      }
    } finally {
      setLoading(false);
    }
  }, [setSearchParams]);

  // Keep input and lookup synced with browser Back/Forward query string changes
  useEffect(() => {
    setTrackingInput(urlId);
    if (urlId.trim()) {
      runLookup(urlId, false);
    } else {
      setResult(null);
      setError('');
    }
  }, [urlId, runLookup]);

  const handleSubmit = (e) => {
    e.preventDefault();
    runLookup(trackingInput, true);
  };

  const activeStepIndex = useMemo(() => {
    if (!result || result.status === 'Cancelled') return -1;
    return TIMELINE_STEPS.indexOf(result.status);
  }, [result]);

  const riderPct =
    result && result.status !== 'Cancelled' && activeStepIndex >= 0
      ? (activeStepIndex / (TIMELINE_STEPS.length - 1)) * 100
      : result?.status === 'Cancelled'
      ? 10
      : 0;

  return (
    <PageTransition>
      <SEO
        title="Track Your Grocery Order | Subash Groceries Shop"
        description="Track your Subash Groceries Shop delivery in real time using your Tracking ID in Melapalayam, Tirunelveli."
        path="/track"
      />
      <div id="track-section" className="mx-auto max-w-3xl scroll-mt-28 px-4 py-6 sm:px-6 sm:py-10">
        <BackButton fallback="/" label="Back" className="mb-4" />
        <div className="glass-panel rounded-3xl p-6 sm:p-9">
          {/* Heading */}
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-glow">
              <Truck className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Track Your Delivery
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Enter your Tracking ID to check live order progress.
            </p>
          </div>

          {/* Search Form */}
          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-6 flex max-w-xl flex-col gap-2.5 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={trackingInput}
                onChange={(e) => {
                  setTrackingInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter your Tracking ID, e.g. SG1001"
                aria-label="Tracking ID"
                className="min-h-[48px] w-full rounded-full border border-white/80 bg-white/90 pl-11 pr-4 text-sm font-semibold uppercase tracking-wide text-slate-900 outline-none transition placeholder:normal-case placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-brand-600 px-7 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Checking...
                </>
              ) : (
                'Track Order'
              )}
            </button>
          </form>

          {/* Sample hint */}
          <p className="mt-3 text-center text-xs text-slate-500">
            Find your Tracking ID on your Order Confirmation page or inside{' '}
            <Link to="/orders" className="font-bold text-brand-700 hover:underline">
              My Orders
            </Link>
            .
          </p>

          {/* Error state */}
          {error && (
            <div
              role="alert"
              className="mx-auto mt-6 flex max-w-xl items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-center text-sm font-semibold text-red-700"
            >
              <XCircle className="h-4 w-4 shrink-0 text-red-500" />
              {error}
            </div>
          )}

          {/* Result state */}
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="mt-8 space-y-6"
            >
              {result.status === 'Cancelled' ? (
                <div className="rounded-2xl border border-red-200 bg-red-50/85 p-5 text-center">
                  <XCircle className="mx-auto h-10 w-10 text-red-500" />
                  <p className="mt-2 text-lg font-extrabold text-red-800">Order Cancelled</p>
                  <p className="text-xs text-red-600">
                    Tracking ID <span className="font-mono font-bold">{result.trackingId}</span> has been cancelled.
                  </p>
                </div>
              ) : (
                <div className="glass-card rounded-2xl p-5">
                  {/* Animated Rider Track (GPU translateX) */}
                  <div className="relative h-14 w-full border-b-2 border-dashed border-brand-400/70">
                    <motion.div
                      initial={{ x: '0%' }}
                      animate={{ x: `${Math.max(0, Math.min(100, riderPct))}%` }}
                      transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-y-0 left-0 w-[calc(100%-4rem)] will-change-transform"
                    >
                      <div className="absolute bottom-0.5 left-0">
                        <DeliveryRiderSvg className="h-12 w-16" />
                      </div>
                    </motion.div>
                  </div>

                  {/* 5-step Timeline */}
                  <div className="mt-4 flex items-start justify-between gap-1">
                    {TIMELINE_STEPS.map((step, idx) => {
                      const completed = idx < activeStepIndex;
                      const current = idx === activeStepIndex;
                      return (
                        <div key={step} className="flex flex-1 flex-col items-center text-center">
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-extrabold transition-[transform,background-color,border-color,color] duration-200 ${
                              completed
                                ? 'border-brand-600 bg-brand-600 text-white'
                                : current
                                ? 'border-accent-500 bg-accent-500 text-white shadow-md ring-4 ring-accent-500/20'
                                : 'border-slate-300 bg-white text-slate-400'
                            }`}
                          >
                            {completed ? <Check className="h-4 w-4" strokeWidth={3} /> : idx + 1}
                          </span>
                          <span
                            className={`mt-1.5 text-[10px] font-bold leading-tight sm:text-xs ${
                              completed
                                ? 'text-brand-700'
                                : current
                                ? 'text-accent-600'
                                : 'text-slate-400'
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

              {/* Public Summary (never shows address, phone, or user details) */}
              <div className="glass-card rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Tracking ID
                    </p>
                    <p className="font-mono text-lg font-extrabold text-slate-900">
                      {result.trackingId}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                      result.status === 'Cancelled'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-brand-100 text-brand-800'
                    }`}
                  >
                    {result.status === 'Cancelled' ? (
                      <XCircle className="h-3.5 w-3.5" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" />
                    )}
                    {result.status}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      Order Date
                    </p>
                    <p className="mt-0.5 font-bold text-slate-800">
                      {formatDate(result.createdAt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      Items
                    </p>
                    <p className="mt-0.5 font-bold text-slate-800">
                      {result.itemsCount} item{result.itemsCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      Total Amount
                    </p>
                    <p className="mt-0.5 font-extrabold text-brand-700">
                      {formatRs(result.totalAmount)}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          <div className="mt-8 text-center">
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-800"
            >
              Continue Shopping <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
