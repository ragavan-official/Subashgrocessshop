export const MIN_ORDER_AMOUNT = 100;
export const FREE_DELIVERY_THRESHOLD = 499;
export const DELIVERY_FEE = 20;

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Packed',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export const formatRs = (amount) => {
  const num = Number(amount || 0);
  return `Rs.${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

export const getEffectivePrice = (product) => {
  if (!product) return 0;
  if (
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    Number(product.discountPrice) > 0 &&
    Number(product.discountPrice) < Number(product.price)
  ) {
    return Number(product.discountPrice);
  }
  return Number(product.price);
};

export const getDiscountPercent = (product) => {
  if (!product || !product.discountPrice || product.discountPrice >= product.price) {
    return 0;
  }
  return Math.round(((product.price - product.discountPrice) / product.price) * 100);
};

export const getImageUrl = (imagePath) => {
  const serverBase = (import.meta.env.VITE_ASSET_URL || '').replace(/\/+$/, '');
  if (!imagePath) return `${serverBase}/uploads/prod-default.svg`;
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://') || imagePath.startsWith('data:')) {
    return imagePath;
  }
  const normalized = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
  return `${serverBase}${normalized}`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
