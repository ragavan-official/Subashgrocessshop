import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus, ShoppingCart, Loader2 } from 'lucide-react';
import { SpotlightCard } from '../reactbits';
import { useCart } from '../../context/CartContext';
import {
  formatRs,
  getDiscountPercent,
  getEffectivePrice,
  getImageUrl,
} from '../../utils/format';

function ProductCard({ product }) {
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
      className="group flex h-full flex-col rounded-xl sm:rounded-2xl"
    >
      <div className="flex h-full flex-col p-1.5 sm:p-2.5">
        {/* Compact Image area */}
        <Link
          to={`/product/${product._id}`}
          className="relative block aspect-[5/4] w-full overflow-hidden rounded-lg bg-white/55 ring-1 ring-white/75 sm:rounded-xl"
        >
          <img
            src={getImageUrl(product.image)}
            alt={`${product.name} - ${product.category?.name || 'Groceries'} at Subash Groceries Shop`}
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 ${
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
            <span className="absolute inset-x-1 bottom-1 rounded bg-slate-900/85 py-0.5 text-center text-[8.5px] font-bold text-white sm:inset-x-1.5 sm:bottom-1.5 sm:rounded-md sm:text-[10px]">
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
            {variants.length <= 1 && (
              <span className="shrink-0 rounded-md border border-brand-200/80 bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-800 sm:px-2 sm:text-[11px]">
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

          {variants.length > 1 && (
            <div className="mt-1.5">
              <select
                value={selectedIdx}
                onChange={(e) => setSelectedIdx(Number(e.target.value))}
                onClick={(e) => e.stopPropagation()}
                aria-label={`Select unit for ${product.name}`}
                className="h-8 w-full cursor-pointer rounded-lg border-[1.5px] border-brand-500 bg-white px-2.5 text-xs font-extrabold text-brand-900 shadow-sm outline-none transition-colors hover:border-brand-600 focus:border-brand-600 focus:ring-2 focus:ring-brand-200 sm:h-9 sm:text-[13px]"
              >
                {variants.map((v, i) => (
                  <option key={v.unit} value={i}>
                    {v.unit} — {formatRs(getEffectivePrice(v))}
                  </option>
                ))}
              </select>
            </div>
          )}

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
                <button
                  type="button"
                  disabled={busy}
                  onClick={(e) => handleQtyChange(e, qty - 1)}
                  aria-label="Decrease quantity"
                  className="flex h-6 w-5 items-center justify-center rounded-l-md transition-transform active:scale-90 hover:bg-brand-700 disabled:opacity-60 sm:h-7 sm:w-7 sm:rounded-l-lg"
                >
                  <Minus className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                </button>
                <span className="min-w-[14px] text-center text-[10px] font-extrabold sm:min-w-[18px] sm:text-[11px]">
                  {busy ? <Loader2 className="mx-auto h-2.5 w-2.5 animate-spin sm:h-3 sm:w-3" /> : qty}
                </span>
                <button
                  type="button"
                  disabled={busy || qty >= activeStock}
                  onClick={(e) => handleQtyChange(e, qty + 1)}
                  aria-label="Increase quantity"
                  className="flex h-6 w-5 items-center justify-center rounded-r-md transition-transform active:scale-90 hover:bg-brand-700 disabled:opacity-50 sm:h-7 sm:w-7 sm:rounded-r-lg"
                >
                  <Plus className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={outOfStock || busy}
                onClick={handleAdd}
                className={`inline-flex h-6 shrink-0 items-center justify-center gap-0.5 rounded-md px-1.5 text-[10px] font-bold transition-[transform,background-color,border-color] sm:h-7 sm:gap-1 sm:rounded-lg sm:px-2.5 sm:text-[11px] ${
                  outOfStock
                    ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                    : 'border border-brand-600 bg-brand-600 text-white shadow-sm hover:border-brand-700 hover:bg-brand-700 active:scale-90 active:bg-brand-800'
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
              </button>
            )}
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}

export default memo(ProductCard);
