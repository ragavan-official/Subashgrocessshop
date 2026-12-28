import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Minus,
  ShoppingCart,
  Truck,
  ShieldCheck,
  Leaf,
  Loader2,
} from 'lucide-react';
import api from '../api/axios';
import SEO from '../components/SEO';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/common/ProductCard';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';
import { Magnet } from '../components/reactbits';
import {
  formatRs,
  getDiscountPercent,
  getEffectivePrice,
  getImageUrl,
} from '../utils/format';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addToCart, updateQuantity, getItemQuantity } = useCart();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [relatedHeading, setRelatedHeading] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    setSelectedIdx(0);
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        setRelated([]);
        setRelatedHeading('');
        const { data } = await api.get(`/products/${id}`);
        if (cancelled) return;
        setProduct(data.product);
        if (data.product?.category?.name) {
          const catName = data.product.category.name;
          const subName = String(data.product.subcategory || '').trim();
          const relRes = await api.get(
            `/products?category=${encodeURIComponent(catName)}`
          );
          if (cancelled) return;
          const others = (relRes.data.products || []).filter((p) => p._id !== id);
          const sameSub = subName
            ? others.filter(
                (p) => String(p.subcategory || '').trim().toLowerCase() === subName.toLowerCase()
              )
            : [];
          if (sameSub.length > 0) {
            setRelated(sameSub.slice(0, 8));
            setRelatedHeading(`More in ${subName}`);
          } else {
            setRelated(others.slice(0, 4));
            setRelatedHeading(`More in ${catName}`);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Product not found');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="skeleton aspect-square rounded-3xl" />
          <div className="space-y-4 py-4">
            <div className="skeleton h-4 w-24 rounded-full" />
            <div className="skeleton h-8 w-3/4 rounded-full" />
            <div className="skeleton h-6 w-32 rounded-full" />
            <div className="skeleton h-20 w-full rounded-2xl" />
            <div className="skeleton h-12 w-48 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-xl font-bold text-slate-900">{error || 'Product not found'}</p>
        <Link
          to="/categories"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Shop
        </Link>
      </div>
    );
  }

  const variants = Array.isArray(product.variants) ? product.variants : [];
  const activeVariant = variants.length > 0 ? variants[selectedIdx] || variants[0] : null;
  const activeUnit = activeVariant ? activeVariant.unit : product.unit;
  const activeStock = activeVariant ? activeVariant.stock : product.stock;
  const priceSource = activeVariant || product;

  const outOfStock = !product.isAvailable || activeStock <= 0;
  const qty = getItemQuantity(product._id, activeUnit);
  const price = getEffectivePrice(priceSource);
  const discount = getDiscountPercent(priceSource);

  const handleAdd = async () => {
    setBusy(true);
    await addToCart(product._id, 1, true, product, activeUnit);
    setBusy(false);
  };

  const handleQty = async (nextQty) => {
    setBusy(true);
    await updateQuantity(product._id, nextQty, activeUnit);
    setBusy(false);
  };

  const productCat = product.category?.name || 'Groceries';
  const productImgAbs = getImageUrl(product.image);
  const fullImgUrl =
    productImgAbs.startsWith('http://') || productImgAbs.startsWith('https://')
      ? productImgAbs
      : `https://ssgroceryshop.com${productImgAbs.startsWith('/') ? '' : '/'}${productImgAbs}`;
  const productDescription =
    product.description?.trim() ||
    `Buy ${product.name} (${activeUnit}) from ${productCat} online at Subash Groceries Shop in Melapalayam, Tirunelveli.`;
  const productJsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      image: [fullImgUrl],
      description: productDescription,
      category: product.subcategory ? `${productCat} > ${product.subcategory}` : productCat,
      offers: {
        '@type': 'Offer',
        url: `https://ssgroceryshop.com/product/${product._id}`,
        priceCurrency: 'INR',
        price: Number(price),
        availability: outOfStock
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ssgroceryshop.com/' },
        { '@type': 'ListItem', position: 2, name: 'Products', item: 'https://ssgroceryshop.com/products' },
        ...(product.category?.name
          ? [
              {
                '@type': 'ListItem',
                position: 3,
                name: product.category.name,
                item: `https://ssgroceryshop.com/products?category=${encodeURIComponent(product.category.name)}`,
              },
              { '@type': 'ListItem', position: 4, name: product.name, item: `https://ssgroceryshop.com/product/${product._id}` },
            ]
          : [
              { '@type': 'ListItem', position: 3, name: product.name, item: `https://ssgroceryshop.com/product/${product._id}` },
            ]),
      ],
    },
  ];

  return (
    <PageTransition>
      <SEO
        title={`${product.name} (${formatRs(price)}) | ${productCat} | Subash Groceries Shop`}
        description={productDescription}
        path={`/product/${product._id}`}
        image={fullImgUrl}
        jsonLd={productJsonLd}
      />
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <BackButton
          fallback={
            product.category?.name
              ? `/products?category=${encodeURIComponent(product.category.name)}`
              : '/products'
          }
          label="Back"
          className="mb-5"
        />

        <div className="glass-panel grid gap-8 rounded-3xl p-5 md:grid-cols-2 md:p-8">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-slate-50">
            <img
              src={getImageUrl(product.image)}
              alt={`${product.name} - ${productCat} at Subash Groceries Shop`}
              className={`h-full w-full object-cover ${outOfStock ? 'grayscale opacity-70' : ''}`}
            />
            {discount > 0 && !outOfStock && (
              <span className="absolute left-4 top-4 rounded-full bg-accent-500 px-3 py-1 text-xs font-extrabold text-white shadow-md">
                Save {discount}%
              </span>
            )}
          </div>

          <div className="flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/categories?category=${encodeURIComponent(product.category?.name || '')}`}
                className="w-fit rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-700 hover:bg-brand-100"
              >
                {product.category?.name || 'Grocery'}
              </Link>
              {product.subcategory && (
                <Link
                  to={`/categories?category=${encodeURIComponent(
                    product.category?.name || ''
                  )}&subcategory=${encodeURIComponent(product.subcategory)}`}
                  className="w-fit rounded-full bg-[#FFF8E7] px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                >
                  {product.subcategory}
                </Link>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-1 text-sm font-semibold text-slate-500">Pack size: {activeUnit}</p>

            {/* Unit / Weight Selector Pills */}
            {variants.length > 1 && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Choose Size / Weight
                </p>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v, i) => {
                    const isSel = i === selectedIdx;
                    const vPrice = getEffectivePrice(v);
                    const vOos = v.stock <= 0;
                    return (
                      <button
                        key={v.unit}
                        type="button"
                        onClick={() => setSelectedIdx(i)}
                        className={`rounded-xl border px-3.5 py-2 text-left transition ${
                          isSel
                            ? 'border-brand-600 bg-brand-50 text-brand-900 ring-2 ring-brand-200'
                            : 'border-slate-200 bg-white/80 text-slate-700 hover:border-brand-300'
                        } ${vOos ? 'opacity-60' : ''}`}
                      >
                        <span className="block text-xs font-extrabold">{v.unit}</span>
                        <span className="block text-[11px] font-bold text-brand-700">
                          {formatRs(vPrice)}
                          {vOos ? ' · Out' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-slate-900">{formatRs(price)}</span>
              {discount > 0 && (
                <>
                  <span className="text-lg font-medium text-slate-400 line-through">
                    {formatRs(priceSource.price)}
                  </span>
                  <span className="rounded-lg bg-accent-50 px-2 py-0.5 text-xs font-bold text-accent-700">
                    You save {formatRs(priceSource.price - price)}
                  </span>
                </>
              )}
            </div>

            <div className="mt-3">
              {outOfStock ? (
                <span className="inline-flex rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700 ring-1 ring-red-200">
                  Out of Stock
                </span>
              ) : (
                <span className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 ring-1 ring-brand-200">
                  In Stock · {activeStock} units available
                </span>
              )}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-600">
              {product.description || 'Freshly sourced grocery item delivered hygienically from Subash Groceries Shop.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {qty > 0 && !outOfStock ? (
                <div className="inline-flex items-center rounded-full bg-brand-600 text-white shadow-glow">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleQty(qty - 1)}
                    aria-label="Decrease quantity"
                    className="flex h-14 w-14 items-center justify-center rounded-l-full transition hover:bg-brand-700 active:scale-95"
                  >
                    <Minus className="h-5 w-5" strokeWidth={2.6} />
                  </button>
                  <span className="min-w-[44px] text-center text-lg font-extrabold">{qty}</span>
                  <button
                    type="button"
                    disabled={busy || qty >= activeStock}
                    onClick={() => handleQty(qty + 1)}
                    aria-label="Increase quantity"
                    className="flex h-14 w-14 items-center justify-center rounded-r-full transition hover:bg-brand-700 active:scale-95 disabled:opacity-50"
                  >
                    <Plus className="h-5 w-5" strokeWidth={2.6} />
                  </button>
                </div>
              ) : (
                <Magnet disabled={outOfStock}>
                  <button
                    type="button"
                    disabled={outOfStock || busy}
                    onClick={handleAdd}
                    className={`inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full px-10 py-4 text-base font-extrabold transition active:scale-95 sm:w-auto sm:min-w-[240px] ${
                      outOfStock
                        ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                        : 'bg-brand-600 text-white shadow-glow hover:bg-brand-700'
                    }`}
                  >
                    {busy ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <ShoppingCart className="h-5 w-5" strokeWidth={2.4} />
                    )}
                    {outOfStock ? 'Out of Stock' : 'Add to Cart'}
                  </button>
                </Magnet>
              )}

              {qty > 0 && (
                <Link
                  to="/cart"
                  className="rounded-full border border-brand-300 bg-brand-50 px-6 py-3.5 text-sm font-bold text-brand-800 hover:bg-brand-100"
                >
                  Go to Cart
                </Link>
              )}
            </div>

            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-slate-100 pt-5 text-center">
              <div>
                <Truck className="mx-auto h-5 w-5 text-brand-600" />
                <p className="mt-1 text-[11px] font-bold text-slate-700">Fast Delivery</p>
              </div>
              <div>
                <Leaf className="mx-auto h-5 w-5 text-brand-600" />
                <p className="mt-1 text-[11px] font-bold text-slate-700">Farm Fresh</p>
              </div>
              <div>
                <ShieldCheck className="mx-auto h-5 w-5 text-brand-600" />
                <p className="mt-1 text-[11px] font-bold text-slate-700">Quality Check</p>
              </div>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 text-xl font-extrabold text-slate-900">
              {relatedHeading || `More in ${product.category?.name}`}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
              {related.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </PageTransition>
  );
}
