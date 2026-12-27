const mongoose = require('mongoose');
const Poster = require('../models/Poster');

const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

function isValidImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // GIF: GIF8
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }
  return false;
}

function sanitizePosterLink(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';
  if (value.startsWith('/') && !value.startsWith('//')) {
    return value;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return value;
    }
  } catch {
    // fall through to invalid link error
  }
  const err = new Error('Poster link must start with / (internal path) or http(s)://');
  err.statusCode = 400;
  throw err;
}

function parseOrder(raw, fallback = 0) {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(-999, Math.min(9999, Math.trunc(num)));
}

function parseBool(raw, fallback = true) {
  if (raw === undefined || raw === null || raw === '') return fallback;
  if (typeof raw === 'boolean') return raw;
  return raw !== 'false' && raw !== '0';
}

function serializePoster(doc) {
  const v = new Date(doc.updatedAt || doc.createdAt || Date.now()).getTime();
  return {
    _id: doc._id,
    title: doc.title || '',
    subtitle: doc.subtitle || '',
    link: doc.link || '',
    isActive: Boolean(doc.isActive),
    order: Number(doc.order || 0),
    imageUrl: `/api/posters/${doc._id}/image?v=${v}`,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

// @desc    Get active discount posters (metadata only)
// @route   GET /api/posters
// @access  Public
const getPublicPosters = async (_req, res, next) => {
  try {
    const docs = await Poster.find({ isActive: true })
      .sort({ order: 1, createdAt: -1 })
      .lean();
    res.json({ posters: docs.map(serializePoster) });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all discount posters including hidden ones (Admin)
// @route   GET /api/posters/admin
// @access  Private/Admin
const getAllPostersAdmin = async (_req, res, next) => {
  try {
    const docs = await Poster.find().sort({ order: 1, createdAt: -1 }).lean();
    res.json({ posters: docs.map(serializePoster) });
  } catch (error) {
    next(error);
  }
};

// @desc    Serve discount poster image bytes from MongoDB
// @route   GET /api/posters/:id/image
// @access  Public
const getPosterImage = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Poster not found' });
    }
    const poster = await Poster.findById(req.params.id)
      .select('imageData imageMime')
      .lean();

    if (!poster || !poster.imageData) {
      return res.status(404).json({ message: 'Poster image not found' });
    }

    const contentType =
      poster.imageMime === 'image/jpg' ? 'image/jpeg' : poster.imageMime;
    const raw = poster.imageData;
    const imgBuffer = Buffer.isBuffer(raw)
      ? raw
      : raw?.buffer
        ? Buffer.from(raw.buffer, raw.byteOffset || 0, raw.length ?? raw.byteLength)
        : Buffer.from(raw);
    res.set({
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=86400',
    });
    res.send(imgBuffer);
  } catch (error) {
    next(error);
  }
};

// @desc    Upload a new discount poster (Admin)
// @route   POST /api/posters
// @access  Private/Admin
const createPoster = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a poster image' });
    }
    if (!ALLOWED_MIMES.has(req.file.mimetype) || !isValidImageSignature(req.file.buffer)) {
      return res.status(400).json({
        message: 'Only valid JPG, PNG, WebP, or GIF images are allowed',
      });
    }

    const link = sanitizePosterLink(req.body.link);
    const title = String(req.body.title || '').trim();
    const subtitle = String(req.body.subtitle || '').trim();
    const order = parseOrder(req.body.order, 0);
    const isActive = parseBool(req.body.isActive, true);

    const poster = await Poster.create({
      title,
      subtitle,
      link,
      order,
      isActive,
      imageData: req.file.buffer,
      imageMime: req.file.mimetype === 'image/jpg' ? 'image/jpeg' : req.file.mimetype,
    });

    res.status(201).json({
      message: 'Discount poster uploaded',
      poster: serializePoster(poster),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing discount poster (Admin)
// @route   PUT /api/posters/:id
// @access  Private/Admin
const updatePoster = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid poster ID' });
    }

    const poster = await Poster.findById(req.params.id);
    if (!poster) {
      return res.status(404).json({ message: 'Discount poster not found' });
    }

    if (req.body.title !== undefined) {
      poster.title = String(req.body.title).trim();
    }
    if (req.body.subtitle !== undefined) {
      poster.subtitle = String(req.body.subtitle).trim();
    }
    if (req.body.link !== undefined) {
      poster.link = sanitizePosterLink(req.body.link);
    }
    if (req.body.order !== undefined) {
      poster.order = parseOrder(req.body.order, poster.order);
    }
    if (req.body.isActive !== undefined) {
      poster.isActive = parseBool(req.body.isActive, poster.isActive);
    }

    if (req.file) {
      if (!ALLOWED_MIMES.has(req.file.mimetype) || !isValidImageSignature(req.file.buffer)) {
        return res.status(400).json({
          message: 'Only valid JPG, PNG, WebP, or GIF images are allowed',
        });
      }
      poster.imageData = req.file.buffer;
      poster.imageMime =
        req.file.mimetype === 'image/jpg' ? 'image/jpeg' : req.file.mimetype;
    }

    await poster.save();

    res.json({
      message: 'Discount poster updated',
      poster: serializePoster(poster),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a discount poster (Admin)
// @route   DELETE /api/posters/:id
// @access  Private/Admin
const deletePoster = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid poster ID' });
    }
    const deleted = await Poster.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Discount poster not found' });
    }
    res.json({ message: 'Discount poster deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicPosters,
  getAllPostersAdmin,
  getPosterImage,
  createPoster,
  updatePoster,
  deletePoster,
};
