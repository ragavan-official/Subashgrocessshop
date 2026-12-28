const express = require('express');
const router = express.Router();
const {
  getCart,
  addToCart,
  addComboToCart,
  updateCartItem,
  removeFromCart,
} = require('../controllers/cartController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/', getCart);
router.post('/add', addToCart);
router.post('/add-combo', addComboToCart);
router.put('/update', updateCartItem);
router.delete('/remove/:productId', removeFromCart);

module.exports = router;
