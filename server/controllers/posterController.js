const mongoose = require('mongoose');
const Poster = require('../models/Poster');
const Product = require('../models/Product');
const { getEffectivePrice, resolveVariant } = require('./cartController');

const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

function isValidImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return true;
  }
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
    // fall through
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

function parseComboPrice(raw) {
  if (raw === undefined || raw === null || raw === '' || raw === 'null') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Number(num.toFixed(2));
}

async function parseAndValidateComboItems(raw) {
  if (raw === undefined || raw === null || raw === '') return [];
  let parsed = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      const err = new Error('Invalid combo items format');
      err.statusCode = 400;
      throw err;
    }
  }
  if (!Array.isArray(parsed)) {
    const err = new Error('Combo items must be a list');
    err.statusCode = 400;
    throw err;
  }

  // Merge duplicate (productId, selectedUnit) pairs
  const merged = new Map();
  for (const row of parsed) {
    const prodId = String(row?.product || row?.productId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(prodId)) continue;
    const qty = Math.min(99, Math.max(1, Math.floor(Number(row?.quantity) || 1)));
    const selectedUnit = String(row?.selectedUnit || row?.unit || '').trim().slice(0, 40);
    const key = `${prodId}::${selectedUnit.toLowerCase()}`;
    if (merged.has(key)) {
      merged.get(key).quantity = Math.min(99, merged.get(key).quantity + qty);
    } else {
      merged.set(key, { product: prodId, quantity: qty, selectedUnit });
    }
  }

  const clean = Array.from(merged.values());
  if (clean.length === 0) return [];

  // Verify every referenced product actually exists in DB and normalize selectedUnit
  const prodIds = Array.from(new Set(clean.map((c) => c.product)));
  const foundProds = await Product.find({ _id: { $in: prodIds } })
    .select('unit variants')
    .lean();
  const prodMap = new Map(foundProds.map((p) => [String(p._id), p]));

  const validated = [];
  for (const item of clean) {
    const prod = prodMap.get(String(item.product));
    if (!prod) continue;
    const variant = resolveVariant(prod, item.selectedUnit);
    validated.push({
      product: prod._id,
      quantity: item.quantity,
      selectedUnit: variant ? variant.unit : prod.unit || '',
    });
  }
  return validated;
}

function serializePoster(doc) {
  const v = new Date(doc.updatedAt || doc.createdAt || Date.now()).getTime();
  const rawCombo = Array.isArray(doc.comboItems) ? doc.comboItems : [];

  let regularTotal = 0;
  let comboInStock = true;
  const comboItems = rawCombo
    .filter((ci) => ci && ci.product && ci.product._id)
    .map((ci) => {
      const prod = ci.product;
      const variant = resolveVariant(prod, ci.selectedUnit);
      const activeUnit = variant ? variant.unit : ci.selectedUnit || prod.unit || '';
      const unitPrice = variant ? getEffectivePrice(variant) : getEffectivePrice(prod);
      const availableStock = variant ? variant.stock : prod.stock;
      const qty = Math.max(1, Math.floor(Number(ci.quantity) || 1));
      const inStock = Boolean(prod.isAvailable) && availableStock >= qty;
      if (!inStock) comboInStock = false;
      regularTotal += unitPrice * qty;
      return {
        product: prod,
        quantity: qty,
        selectedUnit: activeUnit,
        unitPrice,
        availableStock,
        inStock,
      };
    });

  if (comboItems.length === 0) comboInStock = false;

  const roundedRegular = Number(regularTotal.toFixed(2));
  const rawComboPrice =
    doc.comboPrice !== null && doc.comboPrice !== undefined && Number(doc.comboPrice) > 0
      ? Number(Number(doc.comboPrice).toFixed(2))
      : null;
  // Always honor the admin-entered combo offer price when present
  const effectiveComboPrice =
    comboItems.length > 0 && rawComboPrice !== null
      ? rawComboPrice
      : roundedRegular;
  const comboSavings =
    comboItems.length > 0 ? Number(Math.max(0, roundedRegular - effectiveComboPrice).toFixed(2)) : 0;

  return {
    _id: doc._id,
    title: doc.title || '',
    subtitle: doc.subtitle || '',
    link: doc.link || '',
    isActive: Boolean(doc.isActive),
    order: Number(doc.order || 0),
    imageUrl: `/api/posters/${doc._id}/image?v=${v}`,
    comboItems,
    comboPrice: rawComboPrice,
    regularTotal: roundedRegular,
    effectiveComboPrice,
    comboSavings,
    comboInStock,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

const POPULATE_COMBO = {
  path: 'comboItems.product',
  select: 'name price discountPrice unit stock isAvailable image variants category',
  populate: { path: 'category', select: 'name' },
};

// @desc    Get active discount posters / combos (metadata + populated combo products)
// @route   GET /api/posters
// @access  Public
const getPublicPosters = async (_req, res, next) => {
  try {
    const docs = await Poster.find({ isActive: true })
      .sort({ order: 1, createdAt: -1 })
      .populate(POPULATE_COMBO)
      .lean();
    res.json({ posters: docs.map(serializePoster) });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all discount posters / combos including hidden ones (Admin)
// @route   GET /api/posters/admin
// @access  Private/Admin
const getAllPostersAdmin = async (_req, res, next) => {
  try {
    const docs = await Poster.find()
      .sort({ order: 1, createdAt: -1 })
      .populate(POPULATE_COMBO)
      .lean();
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

// @desc    Upload a new discount poster / combo (Admin)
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
    const comboItems = await parseAndValidateComboItems(req.body.comboItems);
    const comboPrice = comboItems.length > 0 ? parseComboPrice(req.body.comboPrice) : null;

    const poster = await Poster.create({
      title,
      subtitle,
      link,
      order,
      isActive,
      comboItems,
      comboPrice,
      imageData: req.file.buffer,
      imageMime: req.file.mimetype === 'image/jpg' ? 'image/jpeg' : req.file.mimetype,
    });

    const populated = await Poster.findById(poster._id).populate(POPULATE_COMBO).lean();

    res.status(201).json({
      message: 'Discount poster uploaded',
      poster: serializePoster(populated),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing discount poster / combo (Admin)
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
    if (req.body.comboItems !== undefined) {
      poster.comboItems = await parseAndValidateComboItems(req.body.comboItems);
      if (poster.comboItems.length === 0) {
        poster.comboPrice = null;
      }
    }
    if (req.body.comboPrice !== undefined) {
      poster.comboPrice =
        poster.comboItems.length > 0 ? parseComboPrice(req.body.comboPrice) : null;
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
    const populated = await Poster.findById(poster._id).populate(POPULATE_COMBO).lean();

    res.json({
      message: 'Discount poster updated',
      poster: serializePoster(populated),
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
