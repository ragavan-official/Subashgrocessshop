const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  getStats,
  trackOrder,
} = require('../controllers/orderController');
const { authMiddleware, optionalAuthMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

// Public tracking route (before authMiddleware; returns non-sensitive fields only)
router.get('/track/:trackingId', trackOrder);
// Allow both logged-in customers and guest checkout (prices & stock verified strictly server-side)
router.post('/', optionalAuthMiddleware, createOrder);

router.use(authMiddleware);

// Keep static routes before /:id
router.get('/my-orders', getMyOrders);
router.get('/stats', adminMiddleware, getStats);
router.get('/', adminMiddleware, getAllOrders);
router.get('/:id', getOrderById);
router.put('/:id/status', adminMiddleware, updateOrderStatus);

module.exports = router;
