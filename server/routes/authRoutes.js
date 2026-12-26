const express = require('express');
const router = express.Router();
const {
  register,
  login,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  getProfile,
  updateProfile,
  getAllUsers,
} = require('../controllers/authController');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');
const { createIpRateLimiter } = require('../middleware/ipRateLimit');

// Separate per-route-group IP counters (15 allowed / 5 min, block 5 min on 16th)
const registerLimiter = createIpRateLimiter('register');
const loginLimiter = createIpRateLimiter('login');
const forgotPasswordLimiter = createIpRateLimiter('forgot-password');
const verifyOtpLimiter = createIpRateLimiter('verify-reset-otp');
const resetPasswordLimiter = createIpRateLimiter('reset-password');

router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);
router.post('/forgot-password', forgotPasswordLimiter, forgotPassword);
router.post('/verify-reset-otp', verifyOtpLimiter, verifyResetOtp);
router.post('/reset-password', resetPasswordLimiter, resetPassword);
router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, updateProfile);
router.get('/users', authMiddleware, adminMiddleware, getAllUsers);

module.exports = router;
