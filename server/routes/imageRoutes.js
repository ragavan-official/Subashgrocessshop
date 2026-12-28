const express = require('express');
const mongoose = require('mongoose');
const StoredImage = require('../models/StoredImage');

const router = express.Router();

// @desc    Serve persisted category, subcategory, or product image bytes from MongoDB
// @route   GET /api/images/:id
// @access  Public
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Image not found' });
    }

    const img = await StoredImage.findById(req.params.id)
      .select('data mimeType')
      .lean();

    if (!img || !img.data) {
      return res.status(404).json({ message: 'Image not found' });
    }

    const raw = img.data;
    const imgBuffer = Buffer.isBuffer(raw)
      ? raw
      : raw?.buffer
        ? Buffer.from(raw.buffer, raw.byteOffset || 0, raw.length ?? raw.byteLength)
        : Buffer.from(raw);

    res.set({
      'Content-Type': img.mimeType,
      'X-Content-Type-Options': 'nosniff',
      // Each upload gets a unique immutable ObjectId
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    res.send(imgBuffer);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
