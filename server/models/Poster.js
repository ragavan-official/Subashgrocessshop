const mongoose = require('mongoose');

const posterSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      maxlength: [80, 'Title must be 80 characters or less'],
      default: '',
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: [160, 'Subtitle must be 160 characters or less'],
      default: '',
    },
    link: {
      type: String,
      trim: true,
      maxlength: [300, 'Link must be 300 characters or less'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    // Stored directly in MongoDB so posters persist across Render redeploys/restarts
    imageData: {
      type: Buffer,
      required: [true, 'Poster image is required'],
      select: false,
    },
    imageMime: {
      type: String,
      required: [true, 'Poster image type is required'],
      enum: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'],
    },
  },
  { timestamps: true }
);

posterSchema.index({ isActive: 1, order: 1, createdAt: -1 });

module.exports = mongoose.model('Poster', posterSchema);
