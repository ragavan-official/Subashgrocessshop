import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import {
  DELIVERY_FEE,
  FREE_DELIVERY_THRESHOLD,
  MIN_ORDER_AMOUNT,
  formatRs,
  getEffectivePrice,
} from '../utils/format';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'subash_guest_cart';
const GUEST_COMBOS_KEY = 'subash_guest_combos';

const EMPTY_CART = {
  items: [],
  combos: [],
  totalItems: 0,
  subtotal: 0,
  comboDiscount: 0,
  appliedCombos: [],
  discountedSubtotal: 0,
  deliveryCharge: 0,
  totalAmount: 0,
  minOrderAmount: MIN_ORDER_AMOUNT,
  freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
};

const normUnit = (u) => String(u || '').trim().toLowerCase();

const resolveVariantClient = (product, selectedUnit) => {
  if (!product || !Array.isArray(product.variants) || product.variants.length === 0) {
    return null;
  }
  const target = normUnit(selectedUnit);
  if (target) {
    const exact = product.variants.find((v) => normUnit(v.unit) === target);
    if (exact) return exact;
  }
  return product.variants[0];
};

const evaluatePosterComboClient = (poster) => {
  if (!poster || !poster._id) return null;
  const rawItems = Array.isArray(poster.comboItems) ? poster.comboItems : [];
  let regularTotal = 0;
  let maxBundles = Infinity;

  const comboItems = rawItems
    .filter((ci) => ci?.product?._id)
    .map((ci) => {
      const prod = ci.product;
      const variant = resolveVariantClient(prod, ci.selectedUnit);
      const activeUnit = variant ? variant.unit : ci.selectedUnit || prod.unit || '';
      const unitPrice = variant ? getEffectivePrice(variant) : getEffectivePrice(prod);
      const availableStock = variant ? variant.stock : prod.stock;
      const reqQty = Math.max(1, Math.floor(Number(ci.quantity) || 1));
      const bundlesForThis =
        prod.isAvailable && availableStock > 0 ? Math.floor(availableStock / reqQty) : 0;
      maxBundles = Math.min(maxBundles, bundlesForThis);
      regularTotal += unitPrice * reqQty;
      return {
        product: prod,
        quantity: reqQty,
        selectedUnit: activeUnit,
        unitPrice,
        availableStock,
      };
    });

  if (comboItems.length === 0) return null;

  const roundedRegular = Number(regularTotal.toFixed(2));
  const rawComboPrice =
    poster.comboPrice !== null && poster.comboPrice !== undefined && Number(poster.comboPrice) > 0
      ? Number(Number(poster.comboPrice).toFixed(2))
      : null;
  // Always honor the admin's combo offer price when set
  const unitPrice = rawComboPrice !== null ? rawComboPrice : roundedRegular;
  const comboSavings = Number(Math.max(0, roundedRegular - unitPrice).toFixed(2));

  return {
    posterId: String(poster._id),
    title: poster.title || 'Discount Combo',
    imageUrl: poster.imageUrl || `/api/posters/${poster._id}/image`,
    unitPrice,
    regularTotal: roundedRegular,
    comboSavings,
    maxBundles: Number.isFinite(maxBundles) ? maxBundles : 0,
    comboItems,
  };
};

const readJsonList = (key, predicate) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(predicate) : [];
  } catch {
    return [];
  }
};

const writeJsonList = (key, list) => {
  try {
    if (!list || list.length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
};

const readGuestEntries = () =>
  readJsonList(GUEST_CART_KEY, (i) => i && i.product && i.quantity > 0);
const writeGuestEntries = (entries) => writeJsonList(GUEST_CART_KEY, entries);

const readGuestCombos = () =>
  readJsonList(GUEST_COMBOS_KEY, (c) => c && c.poster?._id && c.quantity > 0);
const writeGuestCombos = (combos) => writeJsonList(GUEST_COMBOS_KEY, combos);

const formatGuestCart = (entries, comboEntries = []) => {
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

  // Combo lines carry ONLY the combo offer price (not official item prices)
  const combos = [];
  for (const entry of comboEntries) {
    const info = evaluatePosterComboClient(entry.poster);
    if (!info) continue;
    const qty = Math.max(1, Math.floor(Number(entry.quantity) || 1));
    const lineTotal = Number((info.unitPrice * qty).toFixed(2));
    subtotal += lineTotal;
    totalItems += qty;
    combos.push({
      ...info,
      quantity: qty,
      lineTotal,
    });
  }

  subtotal = Number(subtotal.toFixed(2));
  const deliveryCharge =
    subtotal < MIN_ORDER_AMOUNT
      ? 0
      : subtotal > FREE_DELIVERY_THRESHOLD
      ? 0
      : DELIVERY_FEE;

  return {
    items,
    combos,
    totalItems,
    subtotal,
    comboDiscount: 0,
    appliedCombos: [],
    discountedSubtotal: subtotal,
    deliveryCharge,
    totalAmount: Number((subtotal + deliveryCharge).toFixed(2)),
    minOrderAmount: MIN_ORDER_AMOUNT,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
  };
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const [cart, setCart] = useState(() =>
    formatGuestCart(readGuestEntries(), readGuestCombos())
  );
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const applyCartData = (data) => {
    const subtotal = Number(data.subtotal || 0);
    setCart({
      items: data.items || [],
      combos: data.combos || [],
      totalItems: data.totalItems || 0,
      subtotal,
      comboDiscount: 0,
      appliedCombos: [],
      discountedSubtotal: subtotal,
      deliveryCharge:
        data.deliveryCharge ??
        (subtotal < MIN_ORDER_AMOUNT
          ? 0
          : subtotal > FREE_DELIVERY_THRESHOLD
          ? 0
          : DELIVERY_FEE),
      totalAmount: data.totalAmount || 0,
      minOrderAmount: data.minOrderAmount || MIN_ORDER_AMOUNT,
      freeDeliveryThreshold: data.freeDeliveryThreshold || FREE_DELIVERY_THRESHOLD,
    });
  };

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(formatGuestCart(readGuestEntries(), readGuestCombos()));
      return;
    }

    try {
      setLoading(true);
      const guestItems = readGuestEntries();
      const guestCombos = readGuestCombos();
      if (guestItems.length > 0 || guestCombos.length > 0) {
        writeGuestEntries([]);
        writeGuestCombos([]);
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
        for (const cEntry of guestCombos) {
          try {
            await api.post('/cart/add-combo', {
              posterId: cEntry.poster._id,
              quantity: cEntry.quantity,
            });
            mergedAny = true;
          } catch {
            // Skip combos that went out of stock or were deleted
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
            normUnit(i.selectedUnit || i.product.unit) === normUnit(activeUnit)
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
        setCart(formatGuestCart(entries, readGuestCombos()));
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

  const addComboToCart = async (poster, openDrawer = true) => {
    const info = evaluatePosterComboClient(poster);
    if (!info) {
      toast.error('No products are attached to this combo yet');
      return { ok: false };
    }

    if (!isAuthenticated) {
      const combos = readGuestCombos();
      const idx = combos.findIndex((c) => String(c.poster._id) === String(poster._id));
      const curQty = idx > -1 ? combos[idx].quantity : 0;
      const nextQty = curQty + 1;

      if (info.maxBundles < nextQty) {
        toast.error(
          info.maxBundles <= 0
            ? 'One or more products in this combo are out of stock'
            : `Only ${info.maxBundles} combo pack(s) available in stock`
        );
        return { ok: false };
      }

      if (idx > -1) {
        combos[idx] = { poster, quantity: nextQty };
      } else {
        combos.push({ poster, quantity: nextQty });
      }

      writeGuestCombos(combos);
      setCart(formatGuestCart(readGuestEntries(), combos));
      toast.success(`Combo added to cart at ${formatRs(info.unitPrice)}`);
      if (openDrawer) setDrawerOpen(true);
      return { ok: true };
    }

    try {
      const { data } = await api.post('/cart/add-combo', {
        posterId: poster._id,
        quantity: 1,
      });
      applyCartData(data);
      toast.success(data.message || `Combo added to cart at ${formatRs(info.unitPrice)}`);
      if (openDrawer) setDrawerOpen(true);
      return { ok: true };
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add combo to cart');
      return { ok: false };
    }
  };

  const updateComboQuantity = async (posterId, quantity) => {
    const qty = Math.floor(Number(quantity));

    if (!isAuthenticated) {
      const combos = readGuestCombos();
      const idx = combos.findIndex((c) => String(c.poster._id) === String(posterId));
      if (idx === -1) return { ok: false };

      if (qty <= 0) {
        combos.splice(idx, 1);
      } else {
        const info = evaluatePosterComboClient(combos[idx].poster);
        if (!info || qty > info.maxBundles) {
          toast.error(`Only ${info?.maxBundles || 0} combo pack(s) available in stock`);
          return { ok: false };
        }
        combos[idx] = { ...combos[idx], quantity: qty };
      }

      writeGuestCombos(combos);
      setCart(formatGuestCart(readGuestEntries(), combos));
      return { ok: true };
    }

    try {
      const { data } = await api.put('/cart/update-combo', { posterId, quantity: qty });
      applyCartData(data);
      return { ok: true };
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update combo quantity');
      return { ok: false };
    }
  };

  const removeComboFromCart = async (posterId) => {
    if (!isAuthenticated) {
      const combos = readGuestCombos().filter((c) => String(c.poster._id) !== String(posterId));
      writeGuestCombos(combos);
      setCart(formatGuestCart(readGuestEntries(), combos));
      toast.info('Combo removed from cart');
      return { ok: true };
    }

    try {
      const { data } = await api.delete(`/cart/remove-combo/${posterId}`);
      applyCartData(data);
      toast.info('Combo removed from cart');
      return { ok: true };
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not remove combo');
      return { ok: false };
    }
  };

  const updateQuantity = async (productId, quantity, selectedUnit = '') => {
    const qty = Math.floor(Number(quantity));
    const nUnit = normUnit(selectedUnit);

    if (!isAuthenticated) {
      const entries = readGuestEntries();
      const idx = entries.findIndex((i) => {
        if (String(i.product._id) !== String(productId)) return false;
        if (!nUnit) return true;
        return normUnit(i.selectedUnit || i.product.unit) === nUnit;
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
      setCart(formatGuestCart(entries, readGuestCombos()));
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
    const nUnit = normUnit(selectedUnit);

    if (!isAuthenticated) {
      const entries = readGuestEntries().filter((i) => {
        if (String(i.product._id) !== String(productId)) return true;
        if (!nUnit) return false;
        return normUnit(i.selectedUnit || i.product.unit) !== nUnit;
      });
      writeGuestEntries(entries);
      setCart(formatGuestCart(entries, readGuestCombos()));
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
    writeGuestCombos([]);
    setCart(EMPTY_CART);
  };

  const getItemQuantity = (productId, selectedUnit = '') => {
    const nUnit = normUnit(selectedUnit);
    const found = cart.items.find((i) => {
      if (String(i.product?._id) !== String(productId)) return false;
      if (!nUnit) return true;
      return normUnit(i.selectedUnit || i.product?.unit || '') === nUnit;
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
        addComboToCart,
        updateComboQuantity,
        removeComboFromCart,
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
