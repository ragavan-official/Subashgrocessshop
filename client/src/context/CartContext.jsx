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

const computeGuestComboSavings = (items, activeCombos) => {
  if (!Array.isArray(items) || !items.length || !Array.isArray(activeCombos) || !activeCombos.length) {
    return { comboDiscount: 0, appliedCombos: [] };
  }

  const remaining = new Map();
  for (const it of items) {
    const key = `${String(it.product._id)}::${normUnit(it.selectedUnit || it.product.unit)}`;
    remaining.set(key, (remaining.get(key) || 0) + Math.max(0, Number(it.quantity) || 0));
  }

  const candidates = [];
  for (const combo of activeCombos) {
    const comboPrice = Number(combo.comboPrice);
    if (!Number.isFinite(comboPrice) || comboPrice <= 0) continue;
    const rawItems = Array.isArray(combo.comboItems) ? combo.comboItems : [];
    const valid = rawItems.filter((ci) => ci?.product?._id);
    if (!valid.length) continue;

    const reqMap = new Map();
    let regularSum = 0;
    for (const ci of valid) {
      const prod = ci.product;
      const variant = resolveVariantClient(prod, ci.selectedUnit);
      const unit = variant ? variant.unit : ci.selectedUnit || prod.unit || '';
      const qty = Math.max(1, Math.floor(Number(ci.quantity) || 1));
      const key = `${String(prod._id)}::${normUnit(unit)}`;
      reqMap.set(key, (reqMap.get(key) || 0) + qty);
      regularSum += (variant ? getEffectivePrice(variant) : getEffectivePrice(prod)) * qty;
    }

    const saving = Number((regularSum - comboPrice).toFixed(2));
    if (saving > 0) {
      candidates.push({
        posterId: String(combo._id),
        title: combo.title || 'Discount Combo',
        saving,
        requirements: Array.from(reqMap.entries()),
      });
    }
  }

  candidates.sort((a, b) => b.saving - a.saving);

  let totalDiscount = 0;
  const appliedCombos = [];
  for (const c of candidates) {
    let matches = Infinity;
    for (const [key, reqQty] of c.requirements) {
      matches = Math.min(matches, Math.floor((remaining.get(key) || 0) / reqQty));
    }
    if (matches > 0 && Number.isFinite(matches)) {
      for (const [key, reqQty] of c.requirements) {
        remaining.set(key, (remaining.get(key) || 0) - reqQty * matches);
      }
      const savingTotal = Number((c.saving * matches).toFixed(2));
      totalDiscount += savingTotal;
      appliedCombos.push({
        posterId: c.posterId,
        title: c.title,
        count: matches,
        saving: savingTotal,
      });
    }
  }

  return { comboDiscount: Number(totalDiscount.toFixed(2)), appliedCombos };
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

const formatGuestCart = (entries, activeCombos = []) => {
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

  const { comboDiscount, appliedCombos } = computeGuestComboSavings(items, activeCombos);
  const discountedSubtotal = Number(Math.max(0, subtotal - comboDiscount).toFixed(2));
  const deliveryCharge =
    discountedSubtotal < MIN_ORDER_AMOUNT
      ? 0
      : discountedSubtotal > FREE_DELIVERY_THRESHOLD
      ? 0
      : DELIVERY_FEE;

  return {
    items,
    totalItems,
    subtotal,
    comboDiscount,
    appliedCombos,
    discountedSubtotal,
    deliveryCharge,
    totalAmount: Number((discountedSubtotal + deliveryCharge).toFixed(2)),
    minOrderAmount: MIN_ORDER_AMOUNT,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
  };
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const comboRulesRef = useRef([]);

  const [cart, setCart] = useState(() => formatGuestCart(readGuestEntries(), []));
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const applyCartData = (data) => {
    const subtotal = Number(data.subtotal || 0);
    const comboDiscount = Number(data.comboDiscount || 0);
    const discountedSubtotal =
      data.discountedSubtotal !== undefined
        ? Number(data.discountedSubtotal)
        : Number(Math.max(0, subtotal - comboDiscount).toFixed(2));
    setCart({
      items: data.items || [],
      totalItems: data.totalItems || 0,
      subtotal,
      comboDiscount,
      appliedCombos: Array.isArray(data.appliedCombos) ? data.appliedCombos : [],
      discountedSubtotal,
      deliveryCharge:
        data.deliveryCharge ??
        (discountedSubtotal < MIN_ORDER_AMOUNT
          ? 0
          : discountedSubtotal > FREE_DELIVERY_THRESHOLD
          ? 0
          : DELIVERY_FEE),
      totalAmount: data.totalAmount || 0,
      minOrderAmount: data.minOrderAmount || MIN_ORDER_AMOUNT,
      freeDeliveryThreshold: data.freeDeliveryThreshold || FREE_DELIVERY_THRESHOLD,
    });
  };

  // Load active combo rules once so guest cart previews accurate combo savings too
  useEffect(() => {
    if (isAuthenticated) return;
    let active = true;
    api
      .get('/posters')
      .then(({ data }) => {
        if (!active) return;
        const combos = (data.posters || []).filter(
          (p) => Array.isArray(p.comboItems) && p.comboItems.length > 0 && Number(p.comboPrice) > 0
        );
        comboRulesRef.current = combos;
        setCart(formatGuestCart(readGuestEntries(), combos));
      })
      .catch(() => {
        // Ignore silent background fetch
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(formatGuestCart(readGuestEntries(), comboRulesRef.current));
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
        setCart(formatGuestCart(entries, comboRulesRef.current));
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
    const comboItems = Array.isArray(poster?.comboItems)
      ? poster.comboItems.filter((ci) => ci?.product?._id)
      : [];
    if (!poster?._id || comboItems.length === 0) {
      toast.error('No products are attached to this combo yet');
      return { ok: false };
    }

    if (!isAuthenticated) {
      // Cache this combo rule immediately for accurate guest combo savings
      if (Number(poster.comboPrice) > 0) {
        const others = comboRulesRef.current.filter(
          (c) => String(c._id) !== String(poster._id)
        );
        comboRulesRef.current = [...others, poster];
      }

      const entries = readGuestEntries().map((e) => ({ ...e }));
      // Validate stock for ALL combo items before committing any change
      for (const ci of comboItems) {
        const prod = ci.product;
        const variant = resolveVariantClient(prod, ci.selectedUnit);
        const activeUnit = variant ? variant.unit : ci.selectedUnit || prod.unit;
        const availStock = variant ? variant.stock : prod.stock;
        const addQty = Math.max(1, Math.floor(Number(ci.quantity) || 1));

        if (!prod.isAvailable || availStock <= 0) {
          toast.error(`"${prod.name}" (${activeUnit}) in this combo is out of stock`);
          return { ok: false };
        }
        const idx = entries.findIndex(
          (i) =>
            String(i.product._id) === String(prod._id) &&
            normUnit(i.selectedUnit || i.product.unit) === normUnit(activeUnit)
        );
        const curQty = idx > -1 ? entries[idx].quantity : 0;
        const nextQty = curQty + addQty;
        if (nextQty > availStock) {
          toast.error(`Only ${availStock} left in stock for "${prod.name}" (${activeUnit})`);
          return { ok: false };
        }
        if (idx > -1) {
          entries[idx] = { product: prod, selectedUnit: activeUnit, quantity: nextQty };
        } else {
          entries.push({ product: prod, selectedUnit: activeUnit, quantity: nextQty });
        }
      }

      writeGuestEntries(entries);
      setCart(formatGuestCart(entries, comboRulesRef.current));
      toast.success(`Combo added to cart (${comboItems.length} item${comboItems.length === 1 ? '' : 's'})`);
      if (openDrawer) setDrawerOpen(true);
      return { ok: true };
    }

    try {
      const { data } = await api.post('/cart/add-combo', {
        posterId: poster._id,
        quantity: 1,
      });
      applyCartData(data);
      toast.success(data.message || 'Combo added to cart');
      if (openDrawer) setDrawerOpen(true);
      return { ok: true };
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add combo to cart');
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
      setCart(formatGuestCart(entries, comboRulesRef.current));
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
      setCart(formatGuestCart(entries, comboRulesRef.current));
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
