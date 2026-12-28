const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Poster = require('../models/Poster');
const { computeComboSavings } = require('../utils/comboPricing');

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

const formatCartResponse = async (cart) => {
  const validItems = (cart?.items || []).filter((item) => item.product !== null);
  let subtotal = 0;
  let totalItems = 0;

  const lineItemsForCombo = [];
  const items = validItems.map((item) => {
    const prod = item.product;
    const variant = resolveVariant(prod, item.selectedUnit);
    const activeUnit = variant ? variant.unit : item.selectedUnit || prod.unit;
    const unitPrice = variant ? getEffectivePrice(variant) : getEffectivePrice(prod);
    const availableStock = variant ? variant.stock : prod.stock;
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;
    totalItems += item.quantity;
    lineItemsForCombo.push({
      productId: String(prod._id),
      selectedUnit: activeUnit,
      quantity: item.quantity,
      unitPrice,
    });
    return {
      product: prod,
      selectedUnit: activeUnit,
      availableStock,
      quantity: item.quantity,
      unitPrice,
      lineTotal,
    };
  });

  // Apply server-verified combo bundle savings whenever matching active combo products are in cart
  let comboDiscount = 0;
  let appliedCombos = [];
  if (lineItemsForCombo.length > 0) {
    const activeCombos = await Poster.find({
      isActive: true,
      comboPrice: { $gt: 0 },
      'comboItems.0': { $exists: true },
    })
      .populate({
        path: 'comboItems.product',
        select: 'price discountPrice unit variants',
      })
      .lean();
    const matched = computeComboSavings(lineItemsForCombo, activeCombos);
    comboDiscount = matched.comboDiscount;
    appliedCombos = matched.appliedCombos;
  }

  const discountedSubtotal = Number(Math.max(0, subtotal - comboDiscount).toFixed(2));
  // Delivery fare is only applied once effective subtotal reaches the valid minimum order amount
  const deliveryCharge =
    discountedSubtotal < MIN_ORDER_AMOUNT
      ? 0
      : discountedSubtotal > FREE_DELIVERY_THRESHOLD
      ? 0
      : DELIVERY_FEE;
  const totalAmount = Number((discountedSubtotal + deliveryCharge).toFixed(2));

  return {
    items,
    totalItems,
    subtotal,
    comboDiscount,
    appliedCombos,
    discountedSubtotal,
    deliveryCharge,
    totalAmount,
    minOrderAmount: MIN_ORDER_AMOUNT,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
  };
};

const loadPopulatedCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    populate: { path: 'category', select: 'name' },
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
      cart = { items: [] };
    } else {
      const hadOrphan = cart.items.some((i) => !i.product);
      if (hadOrphan) {
        cart.items = cart.items.filter((i) => Boolean(i.product));
        await cart.save();
      }
    }
    res.json(await formatCartResponse(cart));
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
      cart = new Cart({ user: req.user._id, items: [] });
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
      ...(await formatCartResponse(populated)),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add all products from an active discount combo poster to cart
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
      })
      .lean();

    if (!poster) {
      return res.status(404).json({ message: 'Discount combo not found' });
    }

    const validItems = (poster.comboItems || []).filter((ci) => ci && ci.product && ci.product._id);
    if (validItems.length === 0) {
      return res.status(400).json({ message: 'This poster has no combo products attached yet' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    // Validate stock for ALL combo items before modifying the cart (atomic all-or-nothing)
    const pendingUpdates = [];
    for (const ci of validItems) {
      const prod = ci.product;
      const variant = resolveVariant(prod, ci.selectedUnit);
      const activeUnit = variant ? variant.unit : prod.unit;
      const availStock = variant ? variant.stock : prod.stock;
      const addQty = Math.max(1, Math.floor(Number(ci.quantity) || 1)) * bundleQty;

      if (!prod.isAvailable || availStock <= 0) {
        return res.status(400).json({
          message: `"${prod.name}" (${activeUnit}) in this combo is out of stock`,
        });
      }

      const existingIdx = cart.items.findIndex(
        (i) =>
          String(i.product) === String(prod._id) &&
          String(i.selectedUnit || prod.unit).toLowerCase() === String(activeUnit).toLowerCase()
      );
      const curQty = existingIdx > -1 ? cart.items[existingIdx].quantity : 0;
      const nextQty = curQty + addQty;
      if (nextQty > availStock) {
        return res.status(400).json({
          message: `Only ${availStock} left in stock for "${prod.name}" (${activeUnit})`,
        });
      }
      pendingUpdates.push({ productId: prod._id, activeUnit, existingIdx, nextQty });
    }

    for (const u of pendingUpdates) {
      if (u.existingIdx > -1) {
        cart.items[u.existingIdx].quantity = u.nextQty;
      } else {
        cart.items.push({
          product: u.productId,
          quantity: u.nextQty,
          selectedUnit: u.activeUnit,
        });
      }
    }

    await cart.save();
    const populated = await loadPopulatedCart(req.user._id);
    res.json({
      message: `Combo added to cart (${pendingUpdates.length} item${pendingUpdates.length === 1 ? '' : 's'})`,
      ...(await formatCartResponse(populated)),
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
          ...(await formatCartResponse(populated)),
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
      ...(await formatCartResponse(populated)),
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
      return res.json(await formatCartResponse({ items: [] }));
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
      ...(await formatCartResponse(populated)),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  addComboToCart,
  updateCartItem,
  removeFromCart,
  getEffectivePrice,
  resolveVariant,
  MIN_ORDER_AMOUNT,
  FREE_DELIVERY_THRESHOLD,
  DELIVERY_FEE,
};
