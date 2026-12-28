const mongoose = require('mongoose');
const Order = require('../models/Order');
const { ORDER_STATUSES, generateNextTrackingId } = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Poster = require('../models/Poster');
const User = require('../models/User');
const { computeComboSavings } = require('../utils/comboPricing');
const {
  getEffectivePrice,
  resolveVariant,
  MIN_ORDER_AMOUNT,
  FREE_DELIVERY_THRESHOLD,
  DELIVERY_FEE,
} = require('./cartController');

// @desc    Place a new order (prices & delivery calculated strictly on backend)
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res, next) => {
  const decremented = [];
  try {
    const { address, customerNote: rawCustomerNote } = req.body;
    const customerNote = String(rawCustomerNote || '').trim().slice(0, 300);

    if (!address || !address.name || !address.phone || !address.street || !address.city || !address.pincode) {
      return res.status(400).json({
        message: 'Complete delivery address (name, phone, street, city, pincode) is required',
      });
    }

    const method = 'Cash on Delivery';

    // If logged in, read from user's persisted cart (or optional product/qty ids); if guest, read product/qty ids ONLY (NEVER trust prices!)
    const isGuest = !req.user;
    const cart = isGuest ? null : await Cart.findOne({ user: req.user._id });
    const rawItems =
      cart && cart.items.length > 0
        ? cart.items.map((i) => ({
            productId: i.product,
            quantity: i.quantity,
            selectedUnit: i.selectedUnit || '',
          }))
        : Array.isArray(req.body.items)
        ? req.body.items.map((i) => ({
            productId: i.product || i.productId,
            quantity: i.quantity,
            selectedUnit: i.selectedUnit || i.unit || '',
          }))
        : [];

    if (rawItems.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    // Merge duplicate (productId, selectedUnit) pairs and validate quantities
    const lineMap = new Map();
    for (const item of rawItems) {
      const id = String(item.productId || '');
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid product in order' });
      }
      const qty = Math.floor(Number(item.quantity));
      if (Number.isNaN(qty) || qty <= 0) {
        return res.status(400).json({ message: 'Item quantity must be at least 1' });
      }
      const unitKey = String(item.selectedUnit || '').trim();
      const mapKey = `${id}::${unitKey.toLowerCase()}`;
      const existing = lineMap.get(mapKey);
      if (existing) existing.quantity += qty;
      else lineMap.set(mapKey, { productId: id, selectedUnit: unitKey, quantity: qty });
    }

    const rollbackDecrements = async () => {
      for (const dec of decremented) {
        if (dec.isVariant) {
          await Product.findOneAndUpdate(
            { _id: dec.productId, 'variants.unit': dec.unit },
            { $inc: { 'variants.$.stock': dec.quantity, stock: dec.quantity }, $set: { isAvailable: true } }
          );
        } else {
          await Product.findByIdAndUpdate(dec.productId, {
            $inc: { stock: dec.quantity },
            $set: { isAvailable: true },
          });
        }
      }
    };

    const orderItems = [];
    let subtotal = 0;

    // Atomically verify availability & decrement stock for each item / variant
    for (const { productId, selectedUnit, quantity } of lineMap.values()) {
      const existing = await Product.findById(productId);
      if (!existing) {
        await rollbackDecrements();
        return res.status(400).json({
          message: 'One of the products in your cart is no longer available',
        });
      }

      const variant = resolveVariant(existing, selectedUnit);
      const isVariant = Boolean(variant);
      const activeUnit = variant ? variant.unit : existing.unit;

      let updatedProduct;
      if (isVariant) {
        updatedProduct = await Product.findOneAndUpdate(
          {
            _id: productId,
            isAvailable: true,
            variants: { $elemMatch: { unit: activeUnit, stock: { $gte: quantity } } },
          },
          {
            $inc: { 'variants.$.stock': -quantity, stock: -quantity },
          },
          { new: true }
        );
      } else {
        updatedProduct = await Product.findOneAndUpdate(
          {
            _id: productId,
            isAvailable: true,
            stock: { $gte: quantity },
          },
          {
            $inc: { stock: -quantity },
          },
          { new: true }
        );
      }

      if (!updatedProduct) {
        await rollbackDecrements();
        const avail = variant ? variant.stock : existing.stock;
        const reason =
          avail <= 0 || !existing.isAvailable
            ? `"${existing.name}" (${activeUnit}) is out of stock`
            : `Only ${avail} left in stock for "${existing.name}" (${activeUnit})`;
        return res.status(400).json({ message: reason });
      }

      decremented.push({ productId, quantity, unit: activeUnit, isVariant });

      // Mark unavailable automatically when total stock hits 0
      if (updatedProduct.stock <= 0) {
        updatedProduct.stock = 0;
        updatedProduct.isAvailable = false;
        await updatedProduct.save();
      }

      const freshVariant = isVariant ? resolveVariant(updatedProduct, activeUnit) : null;
      const unitPrice = freshVariant ? getEffectivePrice(freshVariant) : getEffectivePrice(updatedProduct);
      subtotal += unitPrice * quantity;

      orderItems.push({
        product: updatedProduct._id,
        name: updatedProduct.name,
        price: unitPrice,
        quantity,
        unit: activeUnit,
        image: updatedProduct.image,
      });
    }

    // Apply server-verified combo bundle savings (NEVER trust client discounts)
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
    const { comboDiscount } = computeComboSavings(
      orderItems.map((oi) => ({
        productId: String(oi.product),
        selectedUnit: oi.unit,
        quantity: oi.quantity,
        unitPrice: oi.price,
      })),
      activeCombos
    );
    const discountedSubtotal = Number(Math.max(0, subtotal - comboDiscount).toFixed(2));

    if (discountedSubtotal < MIN_ORDER_AMOUNT) {
      await rollbackDecrements();
      const needed = Number((MIN_ORDER_AMOUNT - discountedSubtotal).toFixed(2));
      return res.status(400).json({
        message: `Minimum order amount is Rs.${MIN_ORDER_AMOUNT}. Add Rs.${needed} more to place your order.`,
      });
    }

    const deliveryCharge = discountedSubtotal > FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
    const totalAmount = Number((discountedSubtotal + deliveryCharge).toFixed(2));
    // Always generated server-side — never accept trackingId from the client
    const trackingId = await generateNextTrackingId();

    const lat = Number(address.location?.lat);
    const lng = Number(address.location?.lng);
    const hasValidGps =
      address.location &&
      address.location.lat !== null &&
      address.location.lng !== null &&
      address.location.lat !== undefined &&
      address.location.lng !== undefined &&
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180;

    const order = await Order.create({
      trackingId,
      user: isGuest ? null : req.user._id,
      isGuestOrder: isGuest,
      items: orderItems,
      totalAmount,
      comboDiscount,
      deliveryCharge,
      address: {
        name: String(address.name).trim(),
        phone: String(address.phone).trim(),
        street: String(address.street).trim(),
        city: String(address.city).trim(),
        pincode: String(address.pincode).trim(),
        ...(hasValidGps ? { location: { lat, lng } } : {}),
      },
      paymentMethod: method,
      customerNote,
      orderStatus: 'Pending',
    });

    // Clear user's cart after order is placed
    if (cart) {
      cart.items = [];
      await cart.save();
    }

    // Save address convenience on user profile if logged in and not set yet
    if (req.user && (!req.user.address || !req.user.address.street)) {
      await User.findByIdAndUpdate(req.user._id, {
        address: {
          street: order.address.street,
          city: order.address.city,
          pincode: order.address.pincode,
        },
      });
    }

    // Pre-filled WhatsApp confirmation URLs (zero secrets; uses public shop number or customer phone)
    const normalizeWaPhone = (raw) => {
      const digits = String(raw || '').replace(/\D/g, '');
      if (digits.length === 10) return `91${digits}`;
      return digits;
    };
    const itemsSummary = order.items
      .map((i) => `- ${i.quantity}x ${i.name} (Rs.${i.price * i.quantity})`)
      .join('\n');
    const mapLine = hasValidGps
      ? `Map Pin: https://www.google.com/maps?q=${lat},${lng}`
      : null;
    const waMessage = [
      'Subash Groceries Shop - Order Confirmed!',
      `Order / Tracking ID: ${order.trackingId}`,
      `Customer: ${order.address.name} (${order.address.phone})`,
      `Address: ${order.address.street}, ${order.address.city} - ${order.address.pincode}`,
      ...(mapLine ? [mapLine] : []),
      ...(order.customerNote ? [`Customer Message: ${order.customerNote}`] : []),
      `Payment: ${order.paymentMethod}`,
      'Items:',
      itemsSummary,
      ...(order.comboDiscount > 0 ? [`Combo Savings: -Rs.${order.comboDiscount}`] : []),
      `Delivery: ${order.deliveryCharge === 0 ? 'FREE' : `Rs.${order.deliveryCharge}`}`,
      `Total: Rs.${order.totalAmount}`,
    ].join('\n');
    const shopWaPhone = normalizeWaPhone(process.env.SHOP_WHATSAPP || '919489204601');
    const customerWaPhone = normalizeWaPhone(order.address.phone);
    const encodedMsg = encodeURIComponent(waMessage);

    res.status(201).json({
      message: 'Order placed successfully!',
      trackingId: order.trackingId,
      isGuestOrder: isGuest,
      whatsappShopUrl: `https://wa.me/${shopWaPhone}?text=${encodedMsg}`,
      whatsappCustomerUrl: customerWaPhone
        ? `https://wa.me/${customerWaPhone}?text=${encodedMsg}`
        : null,
      order,
      subtotal,
    });
  } catch (error) {
    // Roll back stock decrements if order creation failed unexpectedly
    for (const dec of decremented) {
      try {
        if (dec.isVariant) {
          await Product.findOneAndUpdate(
            { _id: dec.productId, 'variants.unit': dec.unit },
            { $inc: { 'variants.$.stock': dec.quantity, stock: dec.quantity }, $set: { isAvailable: true } }
          );
        } else {
          await Product.findByIdAndUpdate(dec.productId, {
            $inc: { stock: dec.quantity },
            $set: { isAvailable: true },
          });
        }
      } catch (_rollbackErr) {
        // Ignore rollback failure inside catch
      }
    }
    next(error);
  }
};

// @desc    Get logged in user's orders
// @route   GET /api/orders/my-orders
// @access  Private
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single order by ID (owner or admin)
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    const order = await Order.findById(req.params.id).populate('user', 'name email phone');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (
      req.user.role !== 'admin' &&
      (!order.user || String(order.user._id) !== String(req.user._id))
    ) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }
    res.json({ order });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (admin)
// @route   GET /api/orders
// @access  Private/Admin
const getAllOrders = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && ORDER_STATUSES.includes(req.query.status)) {
      filter.orderStatus = req.query.status;
    }

    const orders = await Order.find(filter)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({ orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status (admin)
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const { orderStatus } = req.body;
    if (!orderStatus || !ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).json({
        message: `Invalid status. Allowed values: ${ORDER_STATUSES.join(', ')}`,
      });
    }

    const order = await Order.findById(req.params.id).populate('user', 'name email phone');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const previousStatus = order.orderStatus;
    if (previousStatus === orderStatus) {
      return res.json({ message: `Order is already ${orderStatus}`, order });
    }
    if (previousStatus === 'Cancelled' && orderStatus !== 'Cancelled') {
      return res.status(400).json({ message: 'Cancelled orders cannot be reopened because stock was already restored' });
    }

    order.orderStatus = orderStatus;
    await order.save();

    // Restore stock once if transitioning to Cancelled (variant-aware)
    if (previousStatus !== 'Cancelled' && orderStatus === 'Cancelled') {
      for (const item of order.items) {
        const prod = await Product.findById(item.product).lean();
        if (!prod) continue;
        const hasMatchingVariant =
          Array.isArray(prod.variants) &&
          prod.variants.some((v) => String(v.unit).toLowerCase() === String(item.unit || '').toLowerCase());
        if (hasMatchingVariant) {
          await Product.findOneAndUpdate(
            { _id: item.product, 'variants.unit': item.unit },
            { $inc: { 'variants.$.stock': item.quantity, stock: item.quantity }, $set: { isAvailable: true } }
          );
        } else {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { stock: item.quantity },
            $set: { isAvailable: true },
          });
        }
      }
    }

    res.json({ message: `Order status updated to ${orderStatus}`, order });
  } catch (error) {
    next(error);
  }
};

// @desc    Get dashboard stats (admin)
// @route   GET /api/orders/stats
// @access  Private/Admin
const getStats = async (_req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      totalUsers,
      totalOrders,
      todayOrders,
      revenueAgg,
      statusAgg,
      recentOrders,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ stock: { $gt: 0, $lte: 5 } }),
      Product.countDocuments({ stock: 0 }),
      User.countDocuments({ role: 'user' }),
      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: startOfToday } }),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        { $group: { _id: null, revenue: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
      ]),
      Order.find()
        .populate('user', 'name email phone')
        .sort({ createdAt: -1 })
        .limit(6),
    ]);

    const statusBreakdown = {};
    for (const s of ORDER_STATUSES) statusBreakdown[s] = 0;
    for (const row of statusAgg) statusBreakdown[row._id] = row.count;

    res.json({
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      totalUsers,
      totalOrders,
      todayOrders,
      totalRevenue: revenueAgg[0]?.revenue || 0,
      statusBreakdown,
      recentOrders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Public order tracking by Tracking ID (NO address, phone, or user details exposed)
// @route   GET /api/orders/track/:trackingId
// @access  Public
const getEstimatedDeliveryText = (orderStatus) => {
  switch (orderStatus) {
    case 'Delivered':
      return 'Delivered';
    case 'Cancelled':
      return 'Order Cancelled';
    default:
      return null;
  }
};

const trackOrder = async (req, res, next) => {
  try {
    const raw = String(req.params.trackingId || '').trim().toUpperCase();
    if (!raw || !/^SG\d+$/.test(raw)) {
      return res.status(404).json({
        message: 'Tracking ID not found. Please check and try again.',
      });
    }

    const order = await Order.findOne({ trackingId: raw })
      .select('trackingId orderStatus createdAt items totalAmount')
      .lean();

    if (!order) {
      return res.status(404).json({
        message: 'Tracking ID not found. Please check and try again.',
      });
    }

    const itemsCount = Array.isArray(order.items)
      ? order.items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0)
      : 0;

    // Return ONLY safe public tracking fields (never address, phone, email, or user)
    res.json({
      trackingId: order.trackingId,
      status: order.orderStatus,
      createdAt: order.createdAt,
      itemsCount,
      totalAmount: order.totalAmount,
      estimatedDelivery: getEstimatedDeliveryText(order.orderStatus),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  getStats,
  trackOrder,
};
