import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Truck,
  ShoppingBag,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import SEO from '../components/SEO';
import { useAuth } from '../context/AuthContext';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';
import { Magnet, StarBorder } from '../components/reactbits';
import {
  MIN_ORDER_AMOUNT,
  FREE_DELIVERY_THRESHOLD,
  DELIVERY_FEE,
  formatRs,
  getImageUrl,
} from '../utils/format';

export default function CartPage() {
  const {
    cart,
    loading,
    updateQuantity,
    removeFromCart,
    updateComboQuantity,
    removeComboFromCart,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const hasCartEntries = cart.items.length > 0 || (cart.combos?.length || 0) > 0;
  const effSubtotal = cart.subtotal;
  const belowMinOrder = effSubtotal > 0 && effSubtotal < MIN_ORDER_AMOUNT;
  const remainingForMin = Math.max(0, MIN_ORDER_AMOUNT - effSubtotal);
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD + 1 - effSubtotal);
  const progress = Math.min(100, (effSubtotal / (FREE_DELIVERY_THRESHOLD + 1)) * 100);

  return (
    <PageTransition>
      <SEO title="Shopping Cart | Subash Groceries Shop" path="/cart" noindex />
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <BackButton fallback="/products" label="Back" className="mb-3" />
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Shopping Cart ({cart.totalItems} {cart.totalItems === 1 ? 'item' : 'items'})
        </h1>

        {loading && !hasCartEntries ? (
          <div className="mt-6 space-y-4">
            <div className="skeleton h-28 rounded-2xl" />
            <div className="skeleton h-28 rounded-2xl" />
          </div>
        ) : !hasCartEntries ? (
          <div className="glass-panel mt-8 rounded-3xl px-6 py-20 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-slate-900">Your cart is empty</h2>
            <p className="mt-1 text-sm text-slate-500">
              Add fresh vegetables, fruits, dairy, or snacks to get started!
            </p>
            <Link
              to="/categories"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-600 px-7 py-3 text-sm font-bold text-white shadow-glow hover:bg-brand-700"
            >
              Start Shopping <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Items */}
            <div className="space-y-3 lg:col-span-8">
              {/* Minimum order / Free delivery banner */}
              <div
                className={`rounded-2xl p-4 ${
                  belowMinOrder
                    ? 'border border-amber-200 bg-amber-50/90'
                    : 'glass-card-active'
                }`}
              >
                <div
                  className={`flex items-center gap-2 text-sm font-semibold ${
                    belowMinOrder ? 'text-amber-900' : 'text-brand-800'
                  }`}
                >
                  <Truck
                    className={`h-4 w-4 shrink-0 ${
                      belowMinOrder ? 'text-amber-600' : 'text-brand-600'
                    }`}
                  />
                  {belowMinOrder ? (
                    <span>
                      Minimum order is <strong>{formatRs(MIN_ORDER_AMOUNT)}</strong>. Add{' '}
                      <strong>{formatRs(remainingForMin)}</strong> more to place your order.
                    </span>
                  ) : cart.deliveryCharge === 0 ? (
                    <span>Awesome! You get <strong>FREE delivery</strong> on this order.</span>
                  ) : (
                    <span>
                      Add <strong>{formatRs(remainingForFree)}</strong> more to unlock{' '}
                      <strong>FREE delivery</strong> (save {formatRs(DELIVERY_FEE)})!
                    </span>
                  )}
                </div>
                <div
                  className={`mt-2.5 h-2 w-full overflow-hidden rounded-full ${
                    belowMinOrder ? 'bg-amber-200/80' : 'bg-brand-200/70'
                  }`}
                >
                  <div
                    style={{ transform: `scaleX(${Math.min(1, Math.max(0, progress / 100))})` }}
                    className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      belowMinOrder
                        ? 'bg-gradient-to-r from-amber-400 to-accent-500'
                        : 'bg-gradient-to-r from-brand-500 to-accent-500'
                    }`}
                  />
                </div>
              </div>

              {(cart.combos || []).map((combo) => (
                <div
                  key={`combo-${combo.posterId}`}
                  className="glass-card flex items-center gap-4 rounded-2xl border border-brand-200 bg-brand-50/40 p-4"
                >
                  <img
                    src={getImageUrl(combo.imageUrl)}
                    alt={combo.title || 'Combo Offer'}
                    className="h-20 w-24 shrink-0 rounded-xl bg-white object-cover ring-1 ring-brand-200 sm:h-24 sm:w-28"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-brand-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                      Combo Offer
                    </span>
                    <p className="mt-1 text-sm font-bold text-slate-800">
                      {(combo.comboItems || [])
                        .map((ci) => `${ci.quantity}× ${ci.product?.name} (${ci.selectedUnit})`)
                        .join(', ')}
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-brand-700">
                      {formatRs(combo.unitPrice)} / combo
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-emerald-600">
                      Packs available: {combo.maxBundles}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-xl border border-brand-200 bg-white">
                        <button
                          type="button"
                          onClick={() => updateComboQuantity(combo.posterId, combo.quantity - 1)}
                          aria-label="Decrease combo quantity"
                          className="flex h-8 w-8 items-center justify-center text-brand-700 hover:bg-brand-50"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[28px] text-center text-sm font-extrabold text-slate-900">
                          {combo.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={combo.quantity >= combo.maxBundles}
                          onClick={() => updateComboQuantity(combo.posterId, combo.quantity + 1)}
                          aria-label="Increase combo quantity"
                          className="flex h-8 w-8 items-center justify-center text-brand-700 hover:bg-brand-50 disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-base font-extrabold text-slate-900">
                          {formatRs(combo.lineTotal)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeComboFromCart(combo.posterId)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {cart.items.map(({ product, selectedUnit, availableStock, quantity, unitPrice, lineTotal }) => {
                const displayUnit = selectedUnit || product.unit;
                const maxStock = availableStock ?? product.stock;
                return (
                <div
                  key={`${product._id}-${displayUnit}`}
                  className="glass-card flex items-center gap-4 rounded-2xl p-4"
                >
                  <Link to={`/product/${product._id}`} className="shrink-0">
                    <img
                      src={getImageUrl(product.image)}
                      alt={product.name}
                      className="h-20 w-20 rounded-xl bg-slate-50 object-cover sm:h-24 sm:w-24"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/product/${product._id}`}
                      className="line-clamp-1 text-base font-bold text-slate-900 hover:text-brand-700"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs font-medium text-slate-500">
                      {displayUnit} · {formatRs(unitPrice)} each
                    </p>
                    <p className="mt-1 text-xs font-semibold text-emerald-600">
                      Stock left: {maxStock}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-xl border border-brand-200 bg-brand-50/60">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product._id, quantity - 1, displayUnit)}
                          aria-label="Decrease quantity"
                          className="flex h-8 w-8 items-center justify-center text-brand-700 hover:bg-brand-100"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[28px] text-center text-sm font-extrabold text-slate-900">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          disabled={quantity >= maxStock}
                          onClick={() => updateQuantity(product._id, quantity + 1, displayUnit)}
                          aria-label="Increase quantity"
                          className="flex h-8 w-8 items-center justify-center text-brand-700 hover:bg-brand-100 disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-base font-extrabold text-slate-900">
                          {formatRs(lineTotal)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product._id, displayUnit)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-4">
              <div className="glass-panel sticky top-24 rounded-2xl p-5">
                <h2 className="text-lg font-extrabold text-slate-900">Bill Details</h2>
                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Items subtotal</span>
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
                  <p className="text-[11px] font-medium text-slate-500">
                    Min order {formatRs(MIN_ORDER_AMOUNT)} · {formatRs(DELIVERY_FEE)} for Rs.100–499 · Free above Rs.499
                  </p>
                  <div className="border-t border-dashed border-slate-200 pt-3 flex justify-between text-base font-extrabold text-slate-900">
                    <span>{belowMinOrder ? 'Subtotal' : 'Total Amount'}</span>
                    <span>{formatRs(belowMinOrder ? effSubtotal : cart.totalAmount)}</span>
                  </div>
                </div>

                <div className="mt-5">
                  {belowMinOrder ? (
                    <button
                      type="button"
                      disabled
                      className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-slate-200 py-3.5 text-sm font-bold text-slate-500"
                    >
                      Add {formatRs(remainingForMin)} more to checkout
                    </button>
                  ) : (
                    <Magnet className="w-full" padding={20}>
                      <StarBorder
                        as="button"
                        type="button"
                        onClick={() => navigate('/checkout')}
                        className="w-full"
                      >
                        Proceed to Checkout <ArrowRight className="h-4 w-4" />
                      </StarBorder>
                    </Magnet>
                  )}
                </div>
                {!isAuthenticated && (
                  <p className="mt-2 text-center text-[11px] font-medium text-slate-500">
                    No login needed — place your order & receive your Tracking ID on WhatsApp.
                  </p>
                )}

                <Link
                  to="/categories"
                  className="mt-3 block text-center text-xs font-bold text-slate-500 hover:text-brand-700"
                >
                  ← Continue Shopping
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
