const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Poster = require('../models/Poster');

const MIN_ORDER_AMOUNT = 100;
const FREE_DELIVERY_THRESHOLD = 499;
const DELIVERY_FEE = 20;

const getEffectivePrice = (itemOrProduct) => {
  if (!itemOrProduct) return 0;
  if (
    itemOrProduct.discountPrice !== null &&
    itemOrProduct.discountPrice !== undefined &&
    itemOrProduct.discountPrice > 0 &&
    itemOrProduct.discountPrice < itemOrProduct.price
  ) {
    return itemOrProduct.discountPrice;
  }
  return itemOrProduct.price;
};

// Resolve matching variant when product has variants[]; otherwise return null
const resolveVariant = (product, selectedUnit) => {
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

const evaluatePosterCombo = (poster) => {
  if (!poster || !poster._id) return null;
  const rawItems = Array.isArray(poster.comboItems) ? poster.comboItems : [];
  let regularTotal = 0;
  let maxBundles = Infinity;

  const comboItems = rawItems
    .filter((ci) => ci && ci.product && ci.product._id)
    .map((ci) => {
      const prod = ci.product;
      const variant = resolveVariant(prod, ci.selectedUnit);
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
  const unitPrice = rawComboPrice !== null ? rawComboPrice : roundedRegular;
  const comboSavings = Number(Math.max(0, roundedRegular - unitPrice).toFixed(2));
  const v = new Date(poster.updatedAt || poster.createdAt || Date.now()).getTime();

  return {
    posterId: String(poster._id),
    title: poster.title || 'Discount Combo',
    imageUrl: `/api/posters/${poster._id}/image?v=${v}`,
    unitPrice,
    regularTotal: roundedRegular,
    comboSavings,
    maxBundles: Number.isFinite(maxBundles) ? maxBundles : 0,
    comboItems,
  };
};

const formatCartResponse = (cart) => {
  const validItems = (cart?.items || []).filter((item) => item.product !== null);
  const validCombos = (cart?.combos || []).filter((c) => c.poster !== null);
  let subtotal = 0;
  let totalItems = 0;

  const items = validItems.map((item) => {
    const prod = item.product;
    const variant = resolveVariant(prod, item.selectedUnit);
    const activeUnit = variant ? variant.unit : item.selectedUnit || prod.unit;
    const unitPrice = variant ? getEffectivePrice(variant) : getEffectivePrice(prod);
    const availableStock = variant ? variant.stock : prod.stock;
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;
    totalItems += item.quantity;
    return {
      product: prod,
      selectedUnit: activeUnit,
      availableStock,
      quantity: item.quantity,
      unitPrice,
      lineTotal,
    };
  });

  // Combos carry ONLY their combo offer price (not official individual item prices)
  const combos = [];
  for (const entry of validCombos) {
    const info = evaluatePosterCombo(entry.poster);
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
  // Delivery fare is only applied once subtotal reaches the valid minimum order amount
  const deliveryCharge =
    subtotal < MIN_ORDER_AMOUNT
      ? 0
      : subtotal > FREE_DELIVERY_THRESHOLD
      ? 0
      : DELIVERY_FEE;
  const totalAmount = Number((subtotal + deliveryCharge).toFixed(2));

  return {
    items,
    combos,
    totalItems,
    subtotal,
    comboDiscount: 0,
    appliedCombos: [],
    discountedSubtotal: subtotal,
    deliveryCharge,
    totalAmount,
    minOrderAmount: MIN_ORDER_AMOUNT,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
  };
};

const loadPopulatedCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId })
    .populate({
      path: 'items.product',
      populate: { path: 'category', select: 'name' },
    })
    .populate({
      path: 'combos.poster',
      select: 'title comboItems comboPrice isActive updatedAt createdAt',
      populate: {
        path: 'comboItems.product',
        select: 'name price discountPrice unit stock isAvailable image variants category',
        populate: { path: 'category', select: 'name' },
      },
    });
  return cart;
};

// @desc    Get user's cart
// @route   GET /api/cart
// @access  Private
const getCart = async (req, res, next) => {
  try {
    let cart = await loadPopulatedCart(req.user._id);
    if (!cart) {
      cart = { items: [], combos: [] };
    } else {
      const hadOrphanItem = cart.items.some((i) => !i.product);
      const hadOrphanCombo = (cart.combos || []).some((c) => !c.poster || !c.poster.isActive);
      if (hadOrphanItem || hadOrphanCombo) {
        cart.items = cart.items.filter((i) => Boolean(i.product));
        cart.combos = (cart.combos || []).filter((c) => Boolean(c.poster && c.poster.isActive));
        await cart.save();
      }
    }
    res.json(formatCartResponse(cart));
  } catch (error) {
    next(error);
  }
};

// @desc    Add product (and optional selectedUnit variant) to cart
// @route   POST /api/cart/add
// @access  Private
const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1, selectedUnit } = req.body;
    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Valid productId is required' });
    }

    const qty = Math.max(1, Math.floor(Number(quantity)));
    if (Number.isNaN(qty)) {
      return res.status(400).json({ message: 'Quantity must be a positive number' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const variant = resolveVariant(product, selectedUnit);
    const activeUnit = variant ? variant.unit : product.unit;
    const availableStock = variant ? variant.stock : product.stock;

    if (!product.isAvailable || availableStock <= 0) {
      return res.status(400).json({
        message: `${product.name} (${activeUnit}) is currently out of stock`,
      });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [], combos: [] });
    }

    const existingIndex = cart.items.findIndex(
      (i) =>
        String(i.product) === String(productId) &&
        String(i.selectedUnit || product.unit).toLowerCase() === String(activeUnit).toLowerCase()
    );
    const currentQty = existingIndex > -1 ? cart.items[existingIndex].quantity : 0;
    const newQty = currentQty + qty;

    if (newQty > availableStock) {
      return res.status(400).json({
        message: `Only ${availableStock} left in stock for ${product.name} (${activeUnit})`,
      });
    }

    if (existingIndex > -1) {
      cart.items[existingIndex].quantity = newQty;
    } else {
      cart.items.push({ product: productId, quantity: newQty, selectedUnit: activeUnit });
    }

    await cart.save();
    const populated = await loadPopulatedCart(req.user._id);
    res.json({
      message: `${product.name} (${activeUnit}) added to cart`,
      ...formatCartResponse(populated),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a discount combo poster as ONE combo line at its combo offer price
// @route   POST /api/cart/add-combo
// @access  Private
const addComboToCart = async (req, res, next) => {
  try {
    const { posterId, quantity = 1 } = req.body;
    if (!posterId || !mongoose.Types.ObjectId.isValid(posterId)) {
      return res.status(400).json({ message: 'Valid combo posterId is required' });
    }
    const bundleQty = Math.min(20, Math.max(1, Math.floor(Number(quantity) || 1)));

    const poster = await Poster.findOne({ _id: posterId, isActive: true })
      .populate({
        path: 'comboItems.product',
        select: 'name price discountPrice unit stock isAvailable image variants',
      })
      .lean();

    const info = evaluatePosterCombo(poster);
    if (!info) {
      return res.status(400).json({ message: 'Discount combo not found or has no products' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [], combos: [] });
    }
    if (!Array.isArray(cart.combos)) cart.combos = [];

    const existingIdx = cart.combos.findIndex(
      (c) => String(c.poster) === String(posterId)
    );
    const curBundles = existingIdx > -1 ? cart.combos[existingIdx].quantity : 0;
    const nextBundles = curBundles + bundleQty;

    if (info.maxBundles < nextBundles) {
      return res.status(400).json({
        message:
          info.maxBundles <= 0
            ? 'One or more products in this combo are out of stock'
            : `Only ${info.maxBundles} combo pack(s) available in stock`,
      });
    }

    if (existingIdx > -1) {
      cart.combos[existingIdx].quantity = nextBundles;
    } else {
      cart.combos.push({ poster: posterId, quantity: nextBundles });
    }

    await cart.save();
    const populated = await loadPopulatedCart(req.user._id);
    res.json({
      message: `Combo added to cart at Rs.${info.unitPrice}`,
      ...formatCartResponse(populated),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update combo quantity in cart
// @route   PUT /api/cart/update-combo
// @access  Private
const updateCartCombo = async (req, res, next) => {
  try {
    const { posterId, quantity } = req.body;
    if (!posterId || !mongoose.Types.ObjectId.isValid(posterId)) {
      return res.status(400).json({ message: 'Valid combo posterId is required' });
    }
    const qty = Math.floor(Number(quantity));
    if (Number.isNaN(qty)) {
      return res.status(400).json({ message: 'Quantity must be a number' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const idx = (cart.combos || []).findIndex((c) => String(c.poster) === String(posterId));
    if (idx === -1) {
      return res.status(404).json({ message: 'Combo not found in cart' });
    }

    if (qty <= 0) {
      cart.combos.splice(idx, 1);
    } else {
      const poster = await Poster.findOne({ _id: posterId, isActive: true })
        .populate({ path: 'comboItems.product', select: 'name price discountPrice unit stock isAvailable variants' })
        .lean();
      const info = evaluatePosterCombo(poster);
      if (!info || info.maxBundles <= 0) {
        return res.status(400).json({ message: 'This combo is no longer in stock' });
      }
      if (qty > info.maxBundles) {
        return res.status(400).json({
          message: `Only ${info.maxBundles} combo pack(s) available in stock`,
        });
      }
      cart.combos[idx].quantity = qty;
    }

    await cart.save();
    const populated = await loadPopulatedCart(req.user._id);
    res.json({
      message: 'Cart updated',
      ...formatCartResponse(populated),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove combo from cart
// @route   DELETE /api/cart/remove-combo/:posterId
// @access  Private
const removeComboFromCart = async (req, res, next) => {
  try {
    const { posterId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(posterId)) {
      return res.status(400).json({ message: 'Invalid combo posterId' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.json(formatCartResponse({ items: [], combos: [] }));
    }

    cart.combos = (cart.combos || []).filter((c) => String(c.poster) !== String(posterId));
    await cart.save();

    const populated = await loadPopulatedCart(req.user._id);
    res.json({
      message: 'Combo removed from cart',
      ...formatCartResponse(populated),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update item quantity in cart
// @route   PUT /api/cart/update
// @access  Private
const updateCartItem = async (req, res, next) => {
  try {
    const { productId, quantity, selectedUnit } = req.body;
    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Valid productId is required' });
    }

    const qty = Math.floor(Number(quantity));
    if (Number.isNaN(qty)) {
      return res.status(400).json({ message: 'Quantity must be a number' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const normalizedUnit = String(selectedUnit || '').trim().toLowerCase();
    const itemIndex = cart.items.findIndex((i) => {
      if (String(i.product) !== String(productId)) return false;
      if (!normalizedUnit) return true;
      return String(i.selectedUnit || '').trim().toLowerCase() === normalizedUnit;
    });
    if (itemIndex === -1) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }

    if (qty <= 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      const product = await Product.findById(productId);
      if (!product) {
        cart.items.splice(itemIndex, 1);
        await cart.save();
        const populated = await loadPopulatedCart(req.user._id);
        return res.status(404).json({
          message: 'Product is no longer available and was removed from your cart',
          ...formatCartResponse(populated),
        });
      }

      const variant = resolveVariant(product, cart.items[itemIndex].selectedUnit || selectedUnit);
      const activeUnit = variant ? variant.unit : product.unit;
      const availableStock = variant ? variant.stock : product.stock;

      if (!product.isAvailable || availableStock <= 0) {
        return res.status(400).json({ message: `${product.name} (${activeUnit}) is out of stock` });
      }
      if (qty > availableStock) {
        return res.status(400).json({
          message: `Only ${availableStock} available in stock for ${product.name} (${activeUnit})`,
        });
      }
      cart.items[itemIndex].quantity = qty;
    }

    await cart.save();
    const populated = await loadPopulatedCart(req.user._id);
    res.json({
      message: 'Cart updated',
      ...formatCartResponse(populated),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove item (optionally specific unit variant) from cart
// @route   DELETE /api/cart/remove/:productId?unit=500g
// @access  Private
const removeFromCart = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const unitQuery = String(req.query.unit || '').trim().toLowerCase();
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.json(formatCartResponse({ items: [], combos: [] }));
    }

    cart.items = cart.items.filter((i) => {
      if (String(i.product) !== String(productId)) return true;
      if (!unitQuery) return false;
      return String(i.selectedUnit || '').trim().toLowerCase() !== unitQuery;
    });
    await cart.save();

    const populated = await loadPopulatedCart(req.user._id);
    res.json({
      message: 'Item removed from cart',
      ...formatCartResponse(populated),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  addComboToCart,
  updateCartCombo,
  removeComboFromCart,
  updateCartItem,
  removeFromCart,
  getEffectivePrice,
  resolveVariant,
  evaluatePosterCombo,
  MIN_ORDER_AMOUNT,
  FREE_DELIVERY_THRESHOLD,
  DELIVERY_FEE,
};
