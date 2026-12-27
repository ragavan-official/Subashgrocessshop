const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      maxlength: [50, 'Category name cannot exceed 50 characters'],
    },
    image: {
      type: String,
      default: '/uploads/cat-vegetables.svg',
      trim: true,
    },
    subcategories: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: [50, 'Subcategory name cannot exceed 50 characters'],
        },
      ],
      default: [],
    },
    subcategoryImages: {
      type: [
        {
          name: { type: String, required: true, trim: true, maxlength: 50 },
          image: { type: String, required: true, trim: true },
        },
      ],
      _id: false,
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

module.exports = mongoose.model('Category', categorySchema);
