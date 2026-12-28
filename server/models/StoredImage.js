const mongoose = require('mongoose');

// Stores uploaded category, subcategory, and product images directly in MongoDB
// so uploads persist permanently across Render free-tier sleeps, restarts, and redeploys.
const storedImageSchema = new mongoose.Schema(
  {
    data: {
      type: Buffer,
      required: [true, 'Image binary data is required'],
      select: false,
    },
    mimeType: {
      type: String,
      required: [true, 'Image MIME type is required'],
      enum: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    },
    originalName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StoredImage', storedImageSchema);
