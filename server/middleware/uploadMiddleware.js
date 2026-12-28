const multer = require('multer');
const path = require('path');
const StoredImage = require('../models/StoredImage');

const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const ALLOWED_EXTS = new Set(['.jpeg', '.jpg', '.png', '.webp', '.gif']);

function isValidImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47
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

// Use memoryStorage so uploads are persisted in MongoDB instead of Render's ephemeral disk
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_MIMES.has(file.mimetype) && ALLOWED_EXTS.has(ext)) {
      cb(null, true);
    } else {
      const err = new Error('Only image files (JPG, JPEG, PNG, WEBP, GIF) are allowed');
      err.statusCode = 400;
      cb(err, false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
});

async function saveImageBuffer(file) {
  if (!file || !file.buffer) {
    const err = new Error('Uploaded image file is empty');
    err.statusCode = 400;
    throw err;
  }
  if (!ALLOWED_MIMES.has(file.mimetype) || !isValidImageSignature(file.buffer)) {
    const err = new Error('Only valid JPG, JPEG, PNG, WEBP, or GIF images are allowed');
    err.statusCode = 400;
    throw err;
  }
  const normalizedMime = file.mimetype === 'image/jpg' ? 'image/jpeg' : file.mimetype;
  const doc = await StoredImage.create({
    data: file.buffer,
    mimeType: normalizedMime,
    originalName: String(file.originalname || '').slice(0, 120),
  });
  return `/api/images/${doc._id}`;
}

upload.saveImageBuffer = saveImageBuffer;

module.exports = upload;
