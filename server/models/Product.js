const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema(
  {
    unit: {
      type: String,
      required: [true, 'Variant unit is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Variant price is required'],
      min: [1, 'Variant price must be greater than 0'],
    },
    discountPrice: {
      type: Number,
      default: null,
      min: [0, 'Discount price cannot be negative'],
    },
    stock: {
      type: Number,
      required: [true, 'Variant stock is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [100, 'Product name cannot exceed 100 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    subcategory: {
      type: String,
      default: '',
      trim: true,
      maxlength: [50, 'Subcategory name cannot exceed 50 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [1, 'Price must be greater than 0'],
    },
    discountPrice: {
      type: Number,
      default: null,
      min: [0, 'Discount price cannot be negative'],
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      trim: true,
      default: '500g',
    },
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    variants: {
      type: [variantSchema],
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ category: 1, subcategory: 1 });

// Keep top-level price/unit/stock/availability synced cleanly with variants or stock level
productSchema.pre('save', function (next) {
  if (Array.isArray(this.variants) && this.variants.length > 0) {
    const primary = this.variants[0];
    this.unit = primary.unit;
    this.price = primary.price;
    this.discountPrice =
      primary.discountPrice && primary.discountPrice > 0 && primary.discountPrice < primary.price
        ? primary.discountPrice
        : null;
    this.stock = this.variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock) || 0), 0);
    this.isAvailable = this.stock > 0;
  } else if (this.stock <= 0) {
    this.stock = 0;
    this.isAvailable = false;
  } else if (this.isModified('stock') && this.stock > 0 && !this.isModified('isAvailable')) {
    this.isAvailable = true;
  }
  next();
});

module.exports = mongoose.model('Product', productSchema);
