const express = require('express');
const router = express.Router();
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  addSubcategory,
  renameSubcategory,
  deleteSubcategory,
} = require('../controllers/categoryController');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/', getCategories);
router.post(
  '/',
  authMiddleware,
  adminMiddleware,
  upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'subcategoryImages', maxCount: 25 },
  ]),
  createCategory
);
router.put('/:id', authMiddleware, adminMiddleware, upload.single('image'), updateCategory);
router.delete('/:id', authMiddleware, adminMiddleware, deleteCategory);

// Subcategory management (Admin)
router.post('/:id/subcategories', authMiddleware, adminMiddleware, upload.single('image'), addSubcategory);
router.put('/:id/subcategories', authMiddleware, adminMiddleware, upload.single('image'), renameSubcategory);
router.delete('/:id/subcategories/:subName', authMiddleware, adminMiddleware, deleteSubcategory);

module.exports = router;
