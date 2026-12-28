const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unit: {
      type: String,
      default: '',
    },
    image: {
      type: String,
      default: '',
    },
  },
  { _id: false }
);

const orderAddressSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
  },
  { _id: false }
);

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Packed',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const orderSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
      uppercase: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isGuestOrder: {
      type: Boolean,
      default: false,
    },
    items: {
      type: [orderItemSchema],
      validate: [(val) => val.length > 0, 'Order must contain at least one item'],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    comboDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },
    deliveryCharge: {
      type: Number,
      required: true,
      min: 0,
      default: 40,
    },
    address: {
      type: orderAddressSchema,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ['Cash on Delivery', 'UPI'],
      required: true,
      default: 'Cash on Delivery',
    },
    customerNote: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Pending',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1 });

// Atomic counter for sequential SG1001, SG1002... tracking IDs
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 1000 },
});
const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

const generateNextTrackingId = async () => {
  // Ensure counter starts at least at highest existing numeric SG#### id
  const existingCounter = await Counter.findById('orderTrackingId');
  if (!existingCounter) {
    const ordersWithTracking = await mongoose.models.Order.find(
      { trackingId: /^SG\d+$/ },
      { trackingId: 1 }
    ).lean();
    let maxSeq = 1000;
    for (const o of ordersWithTracking) {
      const n = parseInt(String(o.trackingId).slice(2), 10);
      if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
    }
    try {
      await Counter.create({ _id: 'orderTrackingId', seq: maxSeq });
    } catch (_dup) {
      // Another concurrent call initialized it
    }
  }
  const updated = await Counter.findByIdAndUpdate(
    'orderTrackingId',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `SG${updated.seq}`;
};

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
module.exports.generateNextTrackingId = generateNextTrackingId;
module.exports.Counter = Counter;
