import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  X,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Truck,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import {
  MIN_ORDER_AMOUNT,
  FREE_DELIVERY_THRESHOLD,
  DELIVERY_FEE,
  formatRs,
  getImageUrl,
} from '../../utils/format';

export default function CartDrawer() {
  const {
    cart,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeFromCart,
    updateComboQuantity,
    removeComboFromCart,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Close drawer cleanly on route change (e.g. browser Back/Forward)
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, location.search, setDrawerOpen]);

  // Close drawer on Escape key
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, setDrawerOpen]);

  const hasCartEntries = cart.items.length > 0 || (cart.combos?.length || 0) > 0;
  const effSubtotal = cart.subtotal;
  const belowMinOrder = effSubtotal > 0 && effSubtotal < MIN_ORDER_AMOUNT;
  const remainingForMin = Math.max(0, MIN_ORDER_AMOUNT - effSubtotal);
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD + 1 - effSubtotal);
  const freeProgress = Math.min(100, (effSubtotal / (FREE_DELIVERY_THRESHOLD + 1)) * 100);

  const goTo = (path) => {
    setDrawerOpen(false);
    navigate(path);
  };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-[70] bg-slate-900/50 md:backdrop-blur-[2px]"
          />

          {/* Slide-in drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="fixed inset-y-0 right-0 z-[80] flex w-full max-w-md flex-col bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                  <ShoppingCart className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Your Cart</h2>
                  <p className="text-xs text-slate-500">
                    {cart.totalItems} {cart.totalItems === 1 ? 'item' : 'items'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close cart drawer"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Minimum order / Free delivery progress bar */}
            {hasCartEntries && (
              <div
                className={`border-b px-5 py-3 ${
                  belowMinOrder
                    ? 'border-amber-200 bg-amber-50/90'
                    : 'border-brand-100 bg-brand-50/70'
                }`}
              >
                <div
                  className={`flex items-center gap-2 text-xs font-semibold ${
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
                      Min order <strong>{formatRs(MIN_ORDER_AMOUNT)}</strong> · Add{' '}
                      <strong>{formatRs(remainingForMin)}</strong> more to checkout
                    </span>
                  ) : cart.deliveryCharge === 0 ? (
                    <span>
                      Yay! You unlocked <strong>FREE delivery</strong>
                    </span>
                  ) : (
                    <span>
                      Add <strong>{formatRs(remainingForFree)}</strong> more for FREE delivery (save{' '}
                      {formatRs(DELIVERY_FEE)})
                    </span>
                  )}
                </div>
                <div
                  className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${
                    belowMinOrder ? 'bg-amber-200/80' : 'bg-brand-200/70'
                  }`}
                >
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: freeProgress / 100 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className={`h-full w-full origin-left rounded-full will-change-transform ${
                      belowMinOrder
                        ? 'bg-gradient-to-r from-amber-400 to-accent-500'
                        : 'bg-gradient-to-r from-brand-500 to-accent-500'
                    }`}
                  />
                </div>
              </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {!hasCartEntries ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <ShoppingCart className="h-8 w-8" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">Your cart is empty</h3>
                  <p className="mt-1 max-w-xs text-sm text-slate-500">
                    Explore fresh vegetables, fruits, dairy, and daily essentials!
                  </p>
                  <button
                    type="button"
                    onClick={() => goTo('/categories')}
                    className="mt-5 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
                  >
                    Browse Products
                  </button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {(cart.combos || []).map((combo) => (
                    <li
                      key={`combo-${combo.posterId}`}
                      className="flex gap-3 rounded-2xl border border-brand-200 bg-brand-50/50 p-3"
                    >
                      <img
                        src={getImageUrl(combo.imageUrl)}
                        alt={combo.title || 'Discount Combo'}
                        className="h-16 w-20 shrink-0 rounded-xl bg-white object-cover ring-1 ring-brand-200"
                      />
                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="inline-block rounded-full bg-brand-600 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
                              Combo Offer
                            </span>
                            <p className="mt-1 line-clamp-2 text-[11px] font-semibold leading-tight text-slate-600">
                              {(combo.comboItems || [])
                                .map((ci) => `${ci.quantity}× ${ci.product?.name} (${ci.selectedUnit})`)
                                .join(', ')}
                            </p>
                            <p className="mt-0.5 text-[11px] font-bold text-brand-700">
                              {formatRs(combo.unitPrice)} / combo
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeComboFromCart(combo.posterId)}
                            aria-label="Remove combo"
                            className="rounded-lg p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center rounded-lg border border-brand-200 bg-white">
                            <button
                              type="button"
                              onClick={() => updateComboQuantity(combo.posterId, combo.quantity - 1)}
                              className="flex h-7 w-7 items-center justify-center text-brand-700 hover:bg-brand-50"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[24px] text-center text-xs font-extrabold text-slate-900">
                              {combo.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={combo.quantity >= combo.maxBundles}
                              onClick={() => updateComboQuantity(combo.posterId, combo.quantity + 1)}
                              className="flex h-7 w-7 items-center justify-center text-brand-700 hover:bg-brand-50 disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="text-sm font-extrabold text-slate-900">
                            {formatRs(combo.lineTotal)}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                  {cart.items.map(({ product, selectedUnit, availableStock, quantity, unitPrice, lineTotal }) => {
                    const displayUnit = selectedUnit || product.unit;
                    const maxStock = availableStock ?? product.stock;
                    return (
                    <li
                      key={`${product._id}-${displayUnit}`}
                      className="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3"
                    >
                      <img
                        src={getImageUrl(product.image)}
                        alt={product.name}
                        className="h-16 w-16 shrink-0 rounded-xl bg-white object-cover ring-1 ring-slate-100"
                      />
                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="line-clamp-1 text-sm font-bold text-slate-900">
                              {product.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {displayUnit} · {formatRs(unitPrice)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(product._id, displayUnit)}
                            aria-label="Remove item"
                            className="rounded-lg p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center rounded-lg border border-brand-200 bg-white">
                            <button
                              type="button"
                              onClick={() => updateQuantity(product._id, quantity - 1, displayUnit)}
                              className="flex h-7 w-7 items-center justify-center text-brand-700 hover:bg-brand-50"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[24px] text-center text-xs font-extrabold text-slate-900">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              disabled={quantity >= maxStock}
                              onClick={() => updateQuantity(product._id, quantity + 1, displayUnit)}
                              className="flex h-7 w-7 items-center justify-center text-brand-700 hover:bg-brand-50 disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="text-sm font-extrabold text-slate-900">
                            {formatRs(lineTotal)}
                          </p>
                        </div>
                      </div>
                    </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer totals */}
            {hasCartEntries && (
              <div className="border-t border-slate-100 bg-white px-5 py-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-900">{formatRs(cart.subtotal)}</span>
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
                  <div className="flex justify-between border-t border-dashed border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                    <span>{belowMinOrder ? 'Subtotal' : 'Total'}</span>
                    <span>{formatRs(belowMinOrder ? effSubtotal : cart.totalAmount)}</span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => goTo('/cart')}
                    className="rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                  >
                    View Cart
                  </button>
                  <button
                    type="button"
                    disabled={belowMinOrder}
                    onClick={() => goTo('/checkout')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-3 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none"
                  >
                    Checkout <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                {belowMinOrder && (
                  <p className="mt-2 text-center text-[11px] font-bold text-amber-700">
                    Add {formatRs(remainingForMin)} more (minimum order {formatRs(MIN_ORDER_AMOUNT)}).
                  </p>
                )}
                {!isAuthenticated && (
                  <p className="mt-2 text-center text-[11px] text-slate-500">
                    No login required — get your Order ID on WhatsApp right away.
                  </p>
                )}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
