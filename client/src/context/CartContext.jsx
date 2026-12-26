import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import {
  DELIVERY_FEE,
  FREE_DELIVERY_THRESHOLD,
  MIN_ORDER_AMOUNT,
  getEffectivePrice,
} from '../utils/format';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'subash_guest_cart';

const EMPTY_CART = {
  items: [],
  totalItems: 0,
  subtotal: 0,
  deliveryCharge: 0,
  totalAmount: 0,
  minOrderAmount: MIN_ORDER_AMOUNT,
  freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
};

const resolveVariantClient = (product, selectedUnit) => {
  if (!product || !Array.isArray(product.variants) || product.variants.length === 0) {
    return null;
  }
  const target = String(selectedUnit || '').trim().toLowerCase();
  if (target) {
    const exact = product.variants.find((v) => String(v.unit).trim().toLowerCase() === target);
    if (exact) return exact;
  }
  return product.variants[0];
};

const readGuestEntries = () => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((i) => i && i.product && i.quantity > 0) : [];
  } catch {
    return [];
  }
};

const writeGuestEntries = (entries) => {
  try {
    if (!entries || entries.length === 0) {
      localStorage.removeItem(GUEST_CART_KEY);
    } else {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(entries));
    }
  } catch {
    // ignore storage quota errors
  }
};

const formatGuestCart = (entries) => {
  let subtotal = 0;
  let totalItems = 0;

  const items = entries
    .filter((entry) => entry?.product?._id && entry.quantity > 0)
    .map((entry) => {
      const prod = entry.product;
      const variant = resolveVariantClient(prod, entry.selectedUnit);
      const activeUnit = variant ? variant.unit : entry.selectedUnit || prod.unit;
      const unitPrice = variant ? getEffectivePrice(variant) : getEffectivePrice(prod);
      const availableStock = variant ? variant.stock : prod.stock;
      const lineTotal = unitPrice * entry.quantity;
      subtotal += lineTotal;
      totalItems += entry.quantity;
      return {
        product: prod,
        selectedUnit: activeUnit,
        availableStock,
        quantity: entry.quantity,
        unitPrice,
        lineTotal,
      };
    });

  const deliveryCharge =
    subtotal < MIN_ORDER_AMOUNT
      ? 0
      : subtotal > FREE_DELIVERY_THRESHOLD
      ? 0
      : DELIVERY_FEE;
  return {
    items,
    totalItems,
    subtotal,
    deliveryCharge,
    totalAmount: subtotal + deliveryCharge,
    minOrderAmount: MIN_ORDER_AMOUNT,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
  };
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [cart, setCart] = useState(() => formatGuestCart(readGuestEntries()));
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const applyCartData = (data) => {
    setCart({
      items: data.items || [],
      totalItems: data.totalItems || 0,
      subtotal: data.subtotal || 0,
      deliveryCharge:
        data.deliveryCharge ??
        (data.subtotal < MIN_ORDER_AMOUNT
          ? 0
          : data.subtotal > FREE_DELIVERY_THRESHOLD
          ? 0
          : DELIVERY_FEE),
      totalAmount: data.totalAmount || 0,
      minOrderAmount: data.minOrderAmount || MIN_ORDER_AMOUNT,
      freeDeliveryThreshold: data.freeDeliveryThreshold || FREE_DELIVERY_THRESHOLD,
    });
  };

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(formatGuestCart(readGuestEntries()));
      return;
    }

    try {
      setLoading(true);
      const guestItems = readGuestEntries();
      if (guestItems.length > 0) {
        writeGuestEntries([]);
        let mergedAny = false;
        for (const entry of guestItems) {
          try {
            await api.post('/cart/add', {
              productId: entry.product._id,
              quantity: entry.quantity,
              selectedUnit: entry.selectedUnit || entry.product.unit,
            });
            mergedAny = true;
          } catch {
            // Skip items that went out of stock or hit cap
          }
        }
        if (mergedAny) {
          toastRef.current.info('Your guest cart items have been synced to your account');
        }
      }

      const { data } = await api.get('/cart');
      applyCartData(data);
    } catch {
      // keep silent on background sync
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (
    productId,
    quantity = 1,
    openDrawer = false,
    productData = null,
    selectedUnit = ''
  ) => {
    const qty = Math.max(1, Math.floor(Number(quantity) || 1));

    if (!isAuthenticated) {
      try {
        let product = productData;
        if (!product || !product._id) {
          const { data } = await api.get(`/products/${productId}`);
          product = data.product;
        }
        if (!product) {
          toast.error('Product not found');
          return { ok: false };
        }

        const variant = resolveVariantClient(product, selectedUnit);
        const activeUnit = variant ? variant.unit : selectedUnit || product.unit;
        const availStock = variant ? variant.stock : product.stock;

        if (!product.isAvailable || availStock <= 0) {
          toast.error(`${product.name} (${activeUnit}) is currently out of stock`);
          return { ok: false };
        }

        const entries = readGuestEntries();
        const idx = entries.findIndex(
          (i) =>
            String(i.product._id) === String(productId) &&
            String(i.selectedUnit || i.product.unit).toLowerCase() === String(activeUnit).toLowerCase()
        );
        const currentQty = idx > -1 ? entries[idx].quantity : 0;
        const nextQty = currentQty + qty;

        if (nextQty > availStock) {
          toast.error(`Only ${availStock} left in stock for ${product.name} (${activeUnit})`);
          return { ok: false };
        }

        if (idx > -1) {
          entries[idx] = { product, selectedUnit: activeUnit, quantity: nextQty };
        } else {
          entries.push({ product, selectedUnit: activeUnit, quantity: nextQty });
        }

        writeGuestEntries(entries);
        setCart(formatGuestCart(entries));
        toast.success(`${product.name} (${activeUnit}) added to cart`);
        if (openDrawer) setDrawerOpen(true);
        return { ok: true };
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to add item to cart');
        return { ok: false };
      }
    }

    try {
      const { data } = await api.post('/cart/add', {
        productId,
        quantity: qty,
        ...(selectedUnit ? { selectedUnit } : {}),
      });
      applyCartData(data);
      toast.success(data.message || 'Added to cart');
      if (openDrawer) setDrawerOpen(true);
      return { ok: true };
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add item to cart');
      return { ok: false };
    }
  };

  const updateQuantity = async (productId, quantity, selectedUnit = '') => {
    const qty = Math.floor(Number(quantity));
    const normUnit = String(selectedUnit || '').trim().toLowerCase();

    if (!isAuthenticated) {
      const entries = readGuestEntries();
      const idx = entries.findIndex((i) => {
        if (String(i.product._id) !== String(productId)) return false;
        if (!normUnit) return true;
        return String(i.selectedUnit || i.product.unit).trim().toLowerCase() === normUnit;
      });
      if (idx === -1) return { ok: false };

      if (qty <= 0) {
        entries.splice(idx, 1);
      } else {
        const entry = entries[idx];
        const variant = resolveVariantClient(entry.product, entry.selectedUnit);
        const availStock = variant ? variant.stock : entry.product.stock;
        const unitLabel = variant ? variant.unit : entry.selectedUnit || entry.product.unit;
        if (typeof availStock === 'number' && qty > availStock) {
          toast.error(`Only ${availStock} available in stock for ${entry.product.name} (${unitLabel})`);
          return { ok: false };
        }
        entries[idx] = { ...entry, quantity: qty };
      }

      writeGuestEntries(entries);
      setCart(formatGuestCart(entries));
      return { ok: true };
    }

    try {
      const { data } = await api.put('/cart/update', {
        productId,
        quantity: qty,
        ...(selectedUnit ? { selectedUnit } : {}),
      });
      applyCartData(data);
      return { ok: true };
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update quantity');
      return { ok: false };
    }
  };

  const removeFromCart = async (productId, selectedUnit = '') => {
    const normUnit = String(selectedUnit || '').trim().toLowerCase();

    if (!isAuthenticated) {
      const entries = readGuestEntries().filter((i) => {
        if (String(i.product._id) !== String(productId)) return true;
        if (!normUnit) return false;
        return String(i.selectedUnit || i.product.unit).trim().toLowerCase() !== normUnit;
      });
      writeGuestEntries(entries);
      setCart(formatGuestCart(entries));
      toast.info('Item removed from cart');
      return { ok: true };
    }

    try {
      const query = selectedUnit ? `?unit=${encodeURIComponent(selectedUnit)}` : '';
      const { data } = await api.delete(`/cart/remove/${productId}${query}`);
      applyCartData(data);
      toast.info('Item removed from cart');
      return { ok: true };
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not remove item');
      return { ok: false };
    }
  };

  const clearLocalCart = () => {
    writeGuestEntries([]);
    setCart(EMPTY_CART);
  };

  const getItemQuantity = (productId, selectedUnit = '') => {
    const normUnit = String(selectedUnit || '').trim().toLowerCase();
    const found = cart.items.find((i) => {
      if (String(i.product?._id) !== String(productId)) return false;
      if (!normUnit) return true;
      return String(i.selectedUnit || i.product?.unit || '').trim().toLowerCase() === normUnit;
    });
    return found ? found.quantity : 0;
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        drawerOpen,
        setDrawerOpen,
        fetchCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearLocalCart,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
