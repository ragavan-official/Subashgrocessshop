const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

dotenv.config();

const app = express();

// Trust Render's reverse proxy so req.ip contains the real client IPv4/IPv6 address
app.set('trust proxy', 1);

// Connect to MongoDB
connectDB();

// CORS configuration
const defaultOrigins = [
  'http://localhost:5173',
  'https://subash-groceries-shop.onrender.com',
];
const envOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        return cb(null, true);
      }
      return cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
    exposedHeaders: ['Retry-After'],
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Static product/category uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check (no auth, no DB query — safe for UptimeRobot / Render health checks)
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Mount REST API routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/posters', require('./routes/posterRoutes'));
app.use('/api/images', require('./routes/imageRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));

// Error handlers
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Subash Groceries Shop API running on http://localhost:${PORT}`);
});
