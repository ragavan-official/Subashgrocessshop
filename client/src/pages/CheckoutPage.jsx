import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Banknote,
  ShieldCheck,
  Loader2,
  ArrowLeft,
  LocateFixed,
  ExternalLink,
  X,
  MessageSquareText,
  Plus,
} from 'lucide-react';
import api from '../api/axios';
import SEO from '../components/SEO';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import PageTransition from '../components/common/PageTransition';
import { MIN_ORDER_AMOUNT, formatRs, getImageUrl } from '../utils/format';

export default function CheckoutPage() {
  const { user, isAuthenticated } = useAuth();
  const { cart, fetchCart, clearLocalCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    street: '',
    city: '',
    pincode: '',
  });
  const [errors, setErrors] = useState({});
  const [gpsLocation, setGpsLocation] = useState(null); // { lat, lng }
  const [locating, setLocating] = useState(false);
  const [customerNote, setCustomerNote] = useState('');
  const paymentMethod = 'Cash on Delivery';
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        name: prev.name || user.name || '',
        phone: prev.phone || user.phone || '',
        street: prev.street || user.address?.street || '',
        city: prev.city || user.address?.city || '',
        pincode: prev.pincode || user.address?.pincode || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleUseGpsLocation = () => {
    if (!navigator.geolocation) {
      toast.error('GPS location is not supported on this browser. Please type your address.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        setGpsLocation({ lat, lng });

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`,
            { headers: { Accept: 'application/json' } }
          );
          if (!res.ok) throw new Error('Reverse geocoding failed');
          const geo = await res.json();
          const addr = geo.address || {};

          const streetParts = [
            addr.house_number,
            addr.road || addr.pedestrian || addr.residential,
            addr.neighbourhood || addr.suburb || addr.quarter,
          ].filter(Boolean);

          const detectedStreet =
            streetParts.join(', ') ||
            (geo.display_name ? geo.display_name.split(',').slice(0, 3).join(',').trim() : '');
          const detectedCity =
            addr.city || addr.town || addr.village || addr.county || addr.state_district || '';
          const rawPostal = String(addr.postcode || '').replace(/\D/g, '');
          const detectedPincode = rawPostal.length === 6 ? rawPostal : '';

          setForm((prev) => ({
            ...prev,
            street: detectedStreet || prev.street,
            city: detectedCity || prev.city,
            pincode: detectedPincode || prev.pincode,
          }));

          setErrors((prev) => ({
            ...prev,
            ...(detectedStreet ? { street: '' } : {}),
            ...(detectedCity ? { city: '' } : {}),
            ...(detectedPincode ? { pincode: '' } : {}),
          }));

          toast.success('GPS location fetched! Please review or edit any field.');
        } catch {
          toast.info('GPS pin captured! Please type your street, city, and pincode manually.');
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          toast.error('Location permission denied. Allow GPS in your browser or type your address.');
        } else if (err.code === err.TIMEOUT) {
          toast.error('GPS request timed out. Please try again or type your address.');
        } else {
          toast.error('Unable to fetch GPS location. Please type your address.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const validateForm = () => {
    const next = {};
    const name = form.name.trim();
    const phoneDigits = form.phone.replace(/\D/g, '');
    const street = form.street.trim();
    const city = form.city.trim();
    const pincode = form.pincode.trim();

    if (!name || name.length < 2) next.name = 'Full name is required';
    if (!phoneDigits || phoneDigits.length < 10 || phoneDigits.length > 15) {
      next.phone = 'Enter a valid 10-digit phone number';
    }
    if (!street || street.length < 4) next.street = 'Street / flat / landmark is required';
    if (!city) next.city = 'City is required';
    if (!/^\d{6}$/.test(pincode)) next.pincode = 'Enter a valid 6-digit pincode';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const hasCartEntries = cart.items.length > 0 || (cart.combos?.length || 0) > 0;
  const effSubtotal = cart.subtotal;
  const belowMinOrder = effSubtotal > 0 && effSubtotal < MIN_ORDER_AMOUNT;
  const remainingForMin = Math.max(0, MIN_ORDER_AMOUNT - effSubtotal);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!hasCartEntries) {
      toast.error('Your cart is empty');
      return;
    }
    if (belowMinOrder) {
      toast.error(`Minimum order amount is ${formatRs(MIN_ORDER_AMOUNT)}. Add ${formatRs(remainingForMin)} more.`);
      return;
    }
    if (!validateForm()) {
      toast.error('Please fill in all required address fields correctly');
      return;
    }

    try {
      setSubmitting(true);
      const addressPayload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        street: form.street.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        ...(gpsLocation ? { location: gpsLocation } : {}),
      };

      const payload = {
        address: addressPayload,
        paymentMethod,
        ...(customerNote.trim() ? { customerNote: customerNote.trim().slice(0, 300) } : {}),
        ...(!isAuthenticated && {
          items: cart.items.map((i) => ({
            productId: i.product._id,
            quantity: i.quantity,
            selectedUnit: i.selectedUnit || i.product.unit,
          })),
          combos: (cart.combos || []).map((c) => ({
            posterId: c.posterId,
            quantity: c.quantity,
          })),
        }),
      };
      const { data } = await api.post('/orders', payload);
      clearLocalCart();
      toast.success(`Order placed! Tracking ID: ${data.trackingId || ''}`);
      navigate(`/order-success/${data.order._id}`, {
        replace: true,
        state: {
          order: data.order,
          isGuestOrder: Boolean(data.isGuestOrder),
          whatsappShopUrl: data.whatsappShopUrl,
          whatsappCustomerUrl: data.whatsappCustomerUrl,
        },
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  if (!hasCartEntries) {
    return (
      <PageTransition>
        <SEO title="Checkout | Subash Groceries Shop" path="/checkout" noindex />
        <div className="mx-auto max-w-lg px-4 py-20 text-center">
          <h1 className="text-2xl font-extrabold text-slate-900">Your cart is empty</h1>
          <p className="mt-2 text-sm text-slate-500">Add groceries before placing an order.</p>
          <Link
            to="/categories"
            className="mt-6 inline-flex rounded-full bg-brand-600 px-7 py-3 text-sm font-bold text-white"
          >
            Browse Groceries
          </Link>
        </div>
      </PageTransition>
    );
  }

  const inputClass = (field) =>
    `w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:bg-white focus:ring-4 ${
      errors[field]
        ? 'border-red-400 bg-red-50/70 focus:border-red-500 focus:ring-red-100'
        : 'border-slate-200 bg-slate-50 focus:border-brand-500 focus:ring-brand-100'
    }`;

  return (
    <PageTransition>
      <SEO title="Checkout | Subash Groceries Shop" path="/checkout" noindex />
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <Link
          to="/cart"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Cart
        </Link>

        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Checkout & Delivery
        </h1>

        {!isAuthenticated && (
          <div className="glass-card-active mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm text-brand-900">
            <span className="font-medium">
              Ordering as a guest — no login needed! After placing your order, you can send your{' '}
              <strong>Order / Tracking ID</strong> directly on WhatsApp.
            </span>
            <Link to="/login" state={{ from: '/checkout' }} className="font-bold text-brand-700 underline">
              Login instead
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left: Address & Payment */}
          <div className="space-y-6 lg:col-span-7">
            {/* Delivery Address */}
            <div className="glass-panel rounded-2xl p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Delivery Address</h2>
                  <p className="text-[11px] font-medium text-slate-500">
                    All fields marked <span className="text-red-500">*</span> are required
                  </p>
                </div>
              </div>

              {/* Active GPS Pin Banner */}
              {gpsLocation && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200 bg-brand-50/80 px-3.5 py-2 text-xs text-brand-900">
                  <div className="flex flex-wrap items-center gap-2">
                    <LocateFixed className="h-3.5 w-3.5 text-brand-600" />
                    <span className="font-semibold">
                      GPS pinned:{' '}
                      <span className="font-mono">
                        {gpsLocation.lat}, {gpsLocation.lng}
                      </span>
                    </span>
                    <a
                      href={`https://www.google.com/maps?q=${gpsLocation.lat},${gpsLocation.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-bold text-brand-700 underline"
                    >
                      View map <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGpsLocation(null)}
                    aria-label="Remove GPS pin"
                    className="rounded-full p-0.5 text-brand-700 hover:bg-brand-200/60"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Subash Kumar"
                    className={inputClass('name')}
                  />
                  {errors.name && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="9876543210"
                    className={inputClass('phone')}
                  />
                  {errors.phone && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.phone}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Street / Flat / Landmark <span className="text-red-500">*</span>
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
                    <input
                      required
                      name="street"
                      value={form.street}
                      onChange={handleChange}
                      placeholder="House No. 12, Anna Nagar East"
                      className={`${inputClass('street')} sm:flex-1`}
                    />
                    <button
                      type="button"
                      onClick={handleUseGpsLocation}
                      disabled={locating}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-brand-300 bg-brand-50 px-4 py-2.5 text-xs font-bold text-brand-800 shadow-sm transition hover:bg-brand-600 hover:text-white disabled:opacity-60"
                    >
                      {locating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Detecting...
                        </>
                      ) : (
                        <>
                          <LocateFixed className="h-4 w-4" /> Current Location
                        </>
                      )}
                    </button>
                  </div>
                  {errors.street && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.street}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    City <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Chennai"
                    className={inputClass('city')}
                  />
                  {errors.city && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.city}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Pincode <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    name="pincode"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.pincode}
                    onChange={handleChange}
                    placeholder="600102"
                    className={inputClass('pincode')}
                  />
                  {errors.pincode && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.pincode}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Payment Method & Message to Shopkeeper Side by Side */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-stretch">
              {/* Payment Method */}
              <div className="glass-panel flex h-full flex-col rounded-2xl p-4 sm:p-5">
                <h2 className="mb-3 text-base font-extrabold text-slate-900 sm:text-lg">
                  Payment Method
                </h2>
                <div className="glass-card-active flex flex-1 items-center gap-3 rounded-2xl p-4 text-left ring-2 ring-brand-200/70">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
                    <Banknote className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">Cash on Delivery</p>
                    <p className="text-xs text-slate-500">Pay cash when groceries arrive</p>
                  </div>
                </div>
              </div>

              {/* Optional Custom Message to Shopkeeper */}
              <div className="glass-panel flex h-full flex-col rounded-2xl p-4 sm:p-5">
                <div className="mb-2.5 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFF8E7] text-amber-700 ring-1 ring-amber-200">
                      <MessageSquareText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-extrabold leading-tight text-slate-900 sm:text-base">
                        Message to Shopkeeper
                      </h2>
                      <p className="text-[11px] font-medium text-slate-500">
                        Optional note
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold text-slate-400">
                    {customerNote.length}/300
                  </span>
                </div>
                <textarea
                  name="customerNote"
                  rows={3}
                  maxLength={300}
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="E.g. Pack ripe bananas, call before delivery..."
                  className="w-full flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
                />
              </div>
            </div>
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-5">
            <div className="glass-panel sticky top-24 rounded-2xl p-5 sm:p-6">
              <h2 className="text-lg font-extrabold text-slate-900">Order Summary</h2>
              <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
                {(cart.combos || []).map((combo) => (
                  <li
                    key={`combo-${combo.posterId}`}
                    className="flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/50 p-2"
                  >
                    <img
                      src={getImageUrl(combo.imageUrl)}
                      alt={combo.title || 'Combo Offer'}
                      className="h-12 w-16 shrink-0 rounded-lg bg-white object-cover ring-1 ring-brand-200"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-brand-600 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
                        Combo Offer · ×{combo.quantity}
                      </span>
                      <p className="mt-0.5 truncate text-xs font-semibold text-slate-600">
                        {(combo.comboItems || [])
                          .map((ci) => `${ci.quantity}× ${ci.product?.name}`)
                          .join(', ')}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-brand-700">
                      {formatRs(combo.lineTotal)}
                    </span>
                  </li>
                ))}
                {cart.items.map(({ product, selectedUnit, quantity, lineTotal }) => {
                  const displayUnit = selectedUnit || product.unit;
                  return (
                  <li key={`${product._id}-${displayUnit}`} className="flex items-center gap-3">
                    <img
                      src={getImageUrl(product.image)}
                      alt={product.name}
                      className="h-12 w-12 rounded-xl bg-slate-50 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-800">{product.name}</p>
                      <p className="text-xs text-slate-500">
                        {quantity} × {displayUnit}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-slate-900">
                      {formatRs(lineTotal)}
                    </span>
                  </li>
                  );
                })}
              </ul>

              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-bold text-slate-900">{formatRs(cart.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery charge</span>
                  {belowMinOrder ? (
                    <span className="text-xs font-semibold text-amber-700">
                      Calculated at {formatRs(MIN_ORDER_AMOUNT)}+
                    </span>
                  ) : (
                    <span className="font-bold text-brand-700">
                      {cart.deliveryCharge === 0 ? 'FREE' : formatRs(cart.deliveryCharge)}
                    </span>
                  )}
                </div>
                <div className="flex justify-between border-t border-dashed border-slate-200 pt-3 text-lg font-extrabold text-slate-900">
                  <span>{belowMinOrder ? 'Subtotal' : 'To Pay'}</span>
                  <span>{formatRs(belowMinOrder ? effSubtotal : cart.totalAmount)}</span>
                </div>
              </div>

              {belowMinOrder && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-center text-xs font-bold text-amber-800">
                  Minimum order is {formatRs(MIN_ORDER_AMOUNT)}. Please add{' '}
                  {formatRs(remainingForMin)} more from the shop.
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || belowMinOrder}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 py-3.5 text-sm font-extrabold text-white shadow-glow transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Placing Order...
                  </>
                ) : belowMinOrder ? (
                  `Min Order ${formatRs(MIN_ORDER_AMOUNT)}`
                ) : (
                  `Place Order · ${formatRs(cart.totalAmount)}`
                )}
              </button>

              <Link
                to="/products"
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border-2 border-brand-600 bg-brand-50 py-3.5 text-sm font-extrabold text-brand-700 transition hover:bg-brand-100 active:scale-95"
              >
                <Plus className="h-4 w-4" strokeWidth={2.8} />
                Add More Products
              </Link>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-600" />
                Final total & stock verified securely on server
              </p>
            </div>
          </div>
        </form>
      </div>
    </PageTransition>
  );
}
