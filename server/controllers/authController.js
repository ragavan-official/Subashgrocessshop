const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendEmailOtp } = require('../utils/sendEmailOtp');

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_COOLDOWN_MS = 45 * 1000; // 45 seconds
const OTP_MAX_ATTEMPTS = 5;
const RESET_TOKEN_TTL_MS = 10 * 60 * 1000; // 10 minutes

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

const safeEqualHex = (a, b) => {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
};

const buildPhoneSuffixRegex = (rawPhone) => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  const last10 = digits.slice(-10);
  // Matches formatted variants such as "9840012345", "+91 98400 12345", "91-98400-12345"
  return new RegExp(`${last10.split('').join('[^0-9]*')}$`);
};

const findUserByIdentifier = async (rawIdentifier, selectFields = '') => {
  const value = String(rawIdentifier || '').trim();
  if (!value) return null;

  if (value.includes('@')) {
    const query = User.findOne({ email: value.toLowerCase() });
    return selectFields ? query.select(selectFields) : query;
  }

  const phoneRegex = buildPhoneSuffixRegex(value);
  if (!phoneRegex) return null;
  const query = User.findOne({ phone: { $regex: phoneRegex } });
  return selectFields ? query.select(selectFields) : query;
};

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  address: user.address || { street: '', city: '', pincode: '' },
  createdAt: user.createdAt,
});

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, phone, password, address } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Please provide name, email, phone, and password' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const phoneRegex = buildPhoneSuffixRegex(phone);
    if (phoneRegex) {
      const existingPhone = await User.findOne({ phone: { $regex: phoneRegex } });
      if (existingPhone) {
        return res
          .status(409)
          .json({ message: 'An account with this phone number already exists' });
      }
    }

    // Force role to 'user' on public registration
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      password: String(password),
      role: 'user',
      address:
        address && typeof address === 'object'
          ? {
              street: String(address.street || '').trim(),
              city: String(address.city || '').trim(),
              pincode: String(address.pincode || '').trim(),
            }
          : {},
    });

    res.status(201).json({
      message: 'Account created successfully',
      token: generateToken(user._id),
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user with either email or phone number & get JWT token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const rawIdentifier = req.body.identifier ?? req.body.email ?? req.body.phone;
    const { password } = req.body;

    if (!rawIdentifier || !password) {
      return res
        .status(400)
        .json({ message: 'Please provide your email or phone number and password' });
    }

    const user = await findUserByIdentifier(rawIdentifier, '+password');
    if (!user || !(await user.matchPassword(String(password)))) {
      return res.status(401).json({ message: 'Invalid email/phone number or password' });
    }

    res.json({
      message: 'Login successful',
      token: generateToken(user._id),
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request password-reset OTP sent to user's registered email via Resend
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
  try {
    const rawEmail = String(req.body.email ?? req.body.identifier ?? '').trim().toLowerCase();
    if (!rawEmail || !/^\S+@\S+\.\S+$/.test(rawEmail)) {
      return res.status(400).json({ message: 'Please enter a valid registered email address' });
    }

    const user = await User.findOne({ email: rawEmail }).select(
      '+resetOtpHash +resetOtpExpires +resetOtpAttempts +resetOtpLastSentAt'
    );
    if (!user) {
      return res
        .status(404)
        .json({ message: 'No account found with this email address' });
    }

    const now = Date.now();
    if (user.resetOtpLastSentAt) {
      const elapsed = now - new Date(user.resetOtpLastSentAt).getTime();
      if (elapsed < OTP_COOLDOWN_MS) {
        const waitSec = Math.ceil((OTP_COOLDOWN_MS - elapsed) / 1000);
        return res.status(429).json({
          message: `Please wait ${waitSec}s before requesting another OTP.`,
          retryAfterSeconds: waitSec,
        });
      }
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    user.resetOtpHash = sha256(otp);
    user.resetOtpExpires = new Date(now + OTP_TTL_MS);
    user.resetOtpAttempts = 0;
    user.resetOtpLastSentAt = new Date(now);
    user.resetTokenHash = null;
    user.resetTokenExpires = null;
    await user.save({ validateBeforeSave: false });

    let delivery;
    try {
      delivery = await sendEmailOtp({ email: user.email, name: user.name, otp });
    } catch (sendErr) {
      // Clear OTP if email delivery fails
      user.resetOtpHash = null;
      user.resetOtpExpires = null;
      user.resetOtpLastSentAt = null;
      await user.save({ validateBeforeSave: false });
      return res.status(sendErr.statusCode || 502).json({
        message: sendErr.message || 'Could not send OTP email right now',
      });
    }

    res.json({
      message: delivery.devMode
        ? `OTP generated (${delivery.maskedEmail}). Set RESEND_API_KEY in server/.env for live emails.`
        : `OTP sent to your email (${delivery.maskedEmail}).`,
      maskedEmail: delivery.maskedEmail,
      expiresInMinutes: 10,
      cooldownSeconds: Math.floor(OTP_COOLDOWN_MS / 1000),
      provider: delivery.provider,
      devMode: delivery.devMode,
      ...(delivery.devMode ? { devOtp: delivery.devOtp } : {}),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify email OTP and issue a short-lived single-use reset token
// @route   POST /api/auth/verify-reset-otp
// @access  Public
const verifyResetOtp = async (req, res, next) => {
  try {
    const rawEmail = String(req.body.email ?? req.body.identifier ?? '').trim().toLowerCase();
    const otp = String(req.body.otp || '').trim();

    if (!rawEmail || !/^\S+@\S+\.\S+$/.test(rawEmail) || !/^\d{6}$/.test(otp)) {
      return res
        .status(400)
        .json({ message: 'Please provide your email address and the 6-digit OTP' });
    }

    const user = await User.findOne({ email: rawEmail }).select(
      '+resetOtpHash +resetOtpExpires +resetOtpAttempts +resetTokenHash +resetTokenExpires'
    );
    if (!user || !user.resetOtpHash || !user.resetOtpExpires) {
      return res.status(400).json({ message: 'No active OTP found. Please request a new OTP.' });
    }

    if (new Date(user.resetOtpExpires).getTime() < Date.now()) {
      user.resetOtpHash = null;
      user.resetOtpExpires = null;
      user.resetOtpAttempts = 0;
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({ message: 'OTP has expired. Please request a new OTP.' });
    }

    if ((user.resetOtpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
      user.resetOtpHash = null;
      user.resetOtpExpires = null;
      user.resetOtpAttempts = 0;
      await user.save({ validateBeforeSave: false });
      return res.status(429).json({
        message: 'Too many invalid attempts. Please request a new OTP.',
      });
    }

    const incomingHash = sha256(otp);
    if (!safeEqualHex(incomingHash, user.resetOtpHash)) {
      user.resetOtpAttempts = (user.resetOtpAttempts || 0) + 1;
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - user.resetOtpAttempts);
      if (remaining === 0) {
        user.resetOtpHash = null;
        user.resetOtpExpires = null;
        user.resetOtpAttempts = 0;
      }
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({
        message:
          remaining > 0
            ? `Invalid OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
            : 'Invalid OTP. Maximum attempts reached — please request a new OTP.',
      });
    }

    // Issue single-use short-lived password reset token
    const jti = crypto.randomBytes(16).toString('hex');
    const resetToken = jwt.sign(
      { id: String(user._id), purpose: 'pwd_reset', jti },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    user.resetOtpHash = null;
    user.resetOtpExpires = null;
    user.resetOtpAttempts = 0;
    user.resetTokenHash = sha256(resetToken);
    user.resetTokenExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await user.save({ validateBeforeSave: false });

    res.json({
      message: 'OTP verified successfully. You can now set a new password.',
      resetToken,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset user password using verified single-use reset token
// @route   POST /api/auth/reset-password
// @access  Public (requires valid resetToken from verify-reset-otp)
const resetPassword = async (req, res, next) => {
  try {
    const { resetToken, newPassword } = req.body;
    if (!resetToken || !newPassword) {
      return res.status(400).json({ message: 'Reset token and new password are required' });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    let decoded;
    try {
      decoded = jwt.verify(String(resetToken), process.env.JWT_SECRET);
    } catch {
      return res
        .status(401)
        .json({ message: 'Reset session expired or invalid. Please verify OTP again.' });
    }

    if (decoded.purpose !== 'pwd_reset' || !decoded.id) {
      return res.status(401).json({ message: 'Invalid password reset token' });
    }

    const user = await User.findById(decoded.id).select(
      '+password +resetTokenHash +resetTokenExpires'
    );
    if (!user || !user.resetTokenHash || !user.resetTokenExpires) {
      return res
        .status(400)
        .json({ message: 'Reset link already used or expired. Please request a new OTP.' });
    }

    if (new Date(user.resetTokenExpires).getTime() < Date.now()) {
      user.resetTokenHash = null;
      user.resetTokenExpires = null;
      await user.save({ validateBeforeSave: false });
      return res
        .status(400)
        .json({ message: 'Reset session expired. Please request a new OTP.' });
    }

    if (!safeEqualHex(sha256(resetToken), user.resetTokenHash)) {
      return res.status(401).json({ message: 'Invalid password reset token' });
    }

    // pre('save') hook hashes the new password with bcrypt
    user.password = String(newPassword);
    user.resetTokenHash = null;
    user.resetTokenExpires = null;
    user.resetOtpHash = null;
    user.resetOtpExpires = null;
    user.resetOtpAttempts = 0;
    await user.save();

    res.json({ message: 'Password updated successfully! Please login with your new password.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged in user profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user: formatUser(user) });
  } catch (error) {
    next(error);
  }
};

// @desc    Update logged in user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (req.body.name) user.name = String(req.body.name).trim();
    if (req.body.phone) {
      const nextPhone = String(req.body.phone).trim();
      const phoneRegex = buildPhoneSuffixRegex(nextPhone);
      if (phoneRegex) {
        const conflict = await User.findOne({
          _id: { $ne: user._id },
          phone: { $regex: phoneRegex },
        });
        if (conflict) {
          return res
            .status(409)
            .json({ message: 'This phone number is already linked to another account' });
        }
      }
      user.phone = nextPhone;
    }
    if (req.body.address && typeof req.body.address === 'object') {
      user.address = {
        street: String(req.body.address.street ?? user.address?.street ?? '').trim(),
        city: String(req.body.address.city ?? user.address?.city ?? '').trim(),
        pincode: String(req.body.address.pincode ?? user.address?.pincode ?? '').trim(),
      };
    }

    await user.save();
    res.json({ message: 'Profile updated successfully', user: formatUser(user) });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (admin)
// @route   GET /api/auth/users
// @access  Private/Admin
const getAllUsers = async (_req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  getProfile,
  updateProfile,
  getAllUsers,
};
