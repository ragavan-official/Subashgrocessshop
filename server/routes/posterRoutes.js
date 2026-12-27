const express = require('express');
const multer = require('multer');
const router = express.Router();
const {
  getPublicPosters,
  getAllPostersAdmin,
  getPosterImage,
  createPoster,
  updatePoster,
  deletePoster,
} = require('../controllers/posterController');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

const ALLOWED_MIMES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
];

const posterUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 3 * 1024 * 1024, // 3MB max (well under MongoDB 16MB document cap)
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIMES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error('Only JPG, PNG, WebP, or GIF images are allowed');
      err.statusCode = 400;
      cb(err, false);
    }
  },
});

const handlePosterUpload = (req, res, next) => {
  posterUpload.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Poster image size must be 3MB or less' });
    }
    return res.status(err.statusCode || 400).json({
      message: err.message || 'Invalid poster image upload',
    });
  });
};

// Public routes
router.get('/', getPublicPosters);

// Admin list route MUST be declared before /:id/image
router.get('/admin', authMiddleware, adminMiddleware, getAllPostersAdmin);

// Public binary image route
router.get('/:id/image', getPosterImage);

// Admin write routes
router.post('/', authMiddleware, adminMiddleware, handlePosterUpload, createPoster);
router.put('/:id', authMiddleware, adminMiddleware, handlePosterUpload, updatePoster);
router.delete('/:id', authMiddleware, adminMiddleware, deletePoster);

module.exports = router;
