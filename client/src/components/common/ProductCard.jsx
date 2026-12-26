import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Minus, ShoppingCart, Loader2 } from 'lucide-react';
import { SpotlightCard } from '../reactbits';
import { useCart } from '../../context/CartContext';
import {
  formatRs,
  getDiscountPercent,
  getEffectivePrice,
  getImageUrl,
} from '../../utils/format';

export default function ProductCard({ product }) {
  const { addToCart, updateQuantity, getItemQuantity } = useCart();
  const [busy, setBusy] = useState(false);

  const variants = Array.isArray(product.variants) ? product.variants : [];
  const hasVariants = variants.length > 0;
  const [selectedIdx, setSelectedIdx] = useState(0);

  const activeVariant = hasVariants ? variants[selectedIdx] || variants[0] : null;
  const activeUnit = activeVariant ? activeVariant.unit : product.unit;
  const activeStock = activeVariant ? activeVariant.stock : product.stock;
  const priceSource = activeVariant || product;

  const qty = getItemQuantity(product._id, activeUnit);
  const outOfStock = !product.isAvailable || activeStock <= 0;
  const effectivePrice = getEffectivePrice(priceSource);
  const discountPercent = getDiscountPercent(priceSource);
  const lowStock = !outOfStock && activeStock <= 5;

  const handleAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || busy) return;
    setBusy(true);
    await addToCart(product._id, 1, false, product, activeUnit);
    setBusy(false);
  };

  const handleQtyChange = async (e, nextQty) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    await updateQuantity(product._id, nextQty, activeUnit);
    setBusy(false);
  };

  return (
    <SpotlightCard
      spotlightColor="rgba(22, 163, 74, 0.2)"
      className="group flex h-full flex-col rounded-xl hover:-translate-y-0.5 sm:rounded-2xl"
    >
      <div className="flex h-full flex-col p-1.5 sm:p-2.5">
        {/* Compact Image area */}
        <Link
          to={`/product/${product._id}`}
          className="relative block aspect-[5/4] w-full overflow-hidden rounded-lg bg-white/55 ring-1 ring-white/75 sm:rounded-xl"
        >
          <img
            src={getImageUrl(product.image)}
            alt={product.name}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              outOfStock ? 'grayscale opacity-70' : ''
            }`}
          />

          {/* Discount badge */}
          {discountPercent > 0 && !outOfStock && (
            <span className="absolute left-1 top-1 rounded-full bg-accent-500 px-1 py-0.5 text-[8px] font-extrabold leading-none text-white shadow-sm sm:left-1.5 sm:top-1.5 sm:px-1.5 sm:text-[9px]">
              {discountPercent}% OFF
            </span>
          )}

          {/* Stock badge */}
          {outOfStock ? (
            <span className="absolute inset-x-1 bottom-1 rounded bg-slate-900/80 py-0.5 text-center text-[8.5px] font-bold text-white backdrop-blur-sm sm:inset-x-1.5 sm:bottom-1.5 sm:rounded-md sm:text-[10px]">
              Out of Stock
            </span>
          ) : lowStock ? (
            <span className="absolute right-1 top-1 rounded-full bg-amber-500 px-1 py-0.5 text-[8px] font-bold leading-none text-white shadow-sm sm:right-1.5 sm:top-1.5 sm:px-1.5 sm:text-[9px]">
              {activeStock} left
            </span>
          ) : null}
        </Link>

        {/* Details */}
        <div className="mt-1.5 flex flex-1 flex-col sm:mt-2">
          <div className="flex items-center justify-between gap-1">
            <span className="truncate text-[8.5px] font-semibold uppercase tracking-wide text-brand-600 sm:text-[10px]">
              {product.category?.name || 'Grocery'}
            </span>
            {variants.length > 1 ? (
              <select
                value={selectedIdx}
                onChange={(e) => setSelectedIdx(Number(e.target.value))}
                onClick={(e) => e.stopPropagation()}
                aria-label={`Select unit for ${product.name}`}
                className="shrink-0 cursor-pointer rounded border border-brand-300 bg-white/90 px-0.5 py-0 text-[8.5px] font-bold text-brand-800 outline-none focus:border-brand-500 sm:px-1 sm:py-0.5 sm:text-[10px]"
              >
                {variants.map((v, i) => (
                  <option key={v.unit} value={i}>
                    {v.unit}
                  </option>
                ))}
              </select>
            ) : (
              <span className="shrink-0 rounded border border-white/80 bg-white/65 px-1 py-0 text-[8.5px] font-semibold text-slate-600 backdrop-blur-sm sm:py-0.5 sm:text-[10px]">
                {activeUnit}
              </span>
            )}
          </div>

          <Link
            to={`/product/${product._id}`}
            className="mt-0.5 line-clamp-2 text-[11px] font-bold leading-tight text-slate-900 transition-colors hover:text-brand-700 sm:text-[13px] sm:leading-snug"
          >
            {product.name}
          </Link>

          <p className="mt-0.5 text-[9px] font-medium sm:text-[10px]">
            {outOfStock ? (
              <span className="text-red-600">Out of Stock</span>
            ) : (
              <span className="text-emerald-600">In Stock ({activeStock})</span>
            )}
          </p>

          {/* Price + CTA */}
          <div className="mt-auto flex items-end justify-between gap-1 pt-1.5 sm:gap-1.5 sm:pt-2">
            <div className="min-w-0">
              <p className="text-xs font-extrabold leading-none text-slate-900 sm:text-sm">
                {formatRs(effectivePrice)}
              </p>
              {discountPercent > 0 && (
                <p className="mt-0.5 text-[9px] font-medium text-slate-400 line-through sm:text-[10px]">
                  {formatRs(priceSource.price)}
                </p>
              )}
            </div>

            {qty > 0 && !outOfStock ? (
              <div className="flex shrink-0 items-center rounded-md bg-brand-600 text-white shadow-sm sm:rounded-lg">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  disabled={busy}
                  onClick={(e) => handleQtyChange(e, qty - 1)}
                  aria-label="Decrease quantity"
                  className="flex h-6 w-5 items-center justify-center rounded-l-md hover:bg-brand-700 disabled:opacity-60 sm:h-7 sm:w-7 sm:rounded-l-lg"
                >
                  <Minus className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                </motion.button>
                <span className="min-w-[14px] text-center text-[10px] font-extrabold sm:min-w-[18px] sm:text-[11px]">
                  {busy ? <Loader2 className="mx-auto h-2.5 w-2.5 animate-spin sm:h-3 sm:w-3" /> : qty}
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  disabled={busy || qty >= activeStock}
                  onClick={(e) => handleQtyChange(e, qty + 1)}
                  aria-label="Increase quantity"
                  className="flex h-6 w-5 items-center justify-center rounded-r-md hover:bg-brand-700 disabled:opacity-50 sm:h-7 sm:w-7 sm:rounded-r-lg"
                >
                  <Plus className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                </motion.button>
              </div>
            ) : (
              <motion.button
                type="button"
                whileTap={!outOfStock ? { scale: 0.9 } : undefined}
                disabled={outOfStock || busy}
                onClick={handleAdd}
                className={`inline-flex h-6 shrink-0 items-center justify-center gap-0.5 rounded-md px-1.5 text-[10px] font-bold transition sm:h-7 sm:gap-1 sm:rounded-lg sm:px-2.5 sm:text-[11px] ${
                  outOfStock
                    ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                    : 'border border-brand-600 bg-brand-600 text-white shadow-sm hover:border-brand-700 hover:bg-brand-700 active:bg-brand-800'
                }`}
              >
                {busy ? (
                  <Loader2 className="h-2.5 w-2.5 animate-spin sm:h-3 sm:w-3" />
                ) : outOfStock ? (
                  'Out'
                ) : (
                  <>
                    <ShoppingCart className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Add
                  </>
                )}
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}
