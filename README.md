# Subash Groceries Shop

**Fresh Groceries, Delivered Fast** — A full-stack MERN Grocery Delivery Web Application with React Bits animated UI, Tailwind CSS, JWT role-based authentication, Multer image uploads, a customer storefront, and an admin management dashboard.

## Tech Stack

- **Frontend:** React 18 (Vite), React Router v7, Axios, Context API, Tailwind CSS, Framer Motion, Lucide Icons, custom React Bits components (`client/src/components/reactbits/`)
- **Backend:** Node.js, Express.js REST API
- **Database:** MongoDB with Mongoose
- **Auth & Security:** JWT (`jsonwebtoken`), `bcryptjs`, role-based middleware (`authMiddleware`, `adminMiddleware`)
- **Uploads:** Multer storing product & category images in `server/uploads/`

## Project Structure

```
subash/
├── client/
│   ├── src/
│   │   ├── api/                    # Axios instance with Bearer token interceptor
│   │   ├── components/
│   │   │   ├── reactbits/          # BlurText, SplitText, GradientText, Aurora, SpotlightCard,
│   │   │   │                       # TiltedCard, AnimatedList, FadeContent, Magnet, StarBorder,
│   │   │   │                       # CountUp, Dock
│   │   │   ├── common/             # SplashScreen, Navbar, MobileDock, CartDrawer, ProductCard,
│   │   │   │                       # CategoryCard, SkeletonCard, Confetti, StatusBadge, Footer
│   │   │   └── admin/              # AdminLayout sidebar shell
│   │   ├── context/                # AuthContext, CartContext, ToastContext
│   │   ├── pages/                  # Storefront, Auth, Cart, Checkout, OrderSuccess, MyOrders, Profile
│   │   │   └── admin/              # Dashboard, AddProduct, ManageProducts, Categories, Orders, Users
│   │   └── utils/                  # Price formatting, image URL resolver, delivery rules
│   └── vite.config.js
└── server/
    ├── config/                     # MongoDB connection
    ├── controllers/                # Auth, Category, Product, Cart, Order logic
    ├── middleware/                 # authMiddleware, adminMiddleware, uploadMiddleware, errorHandler
    ├── models/                     # User, Category, Product, Cart, Order
    ├── routes/                     # REST route definitions
    ├── seed/                       # Seed script + local SVG artwork generator
    ├── uploads/                    # Uploaded & seeded grocery images
    ├── .env.example
    └── server.js
```

## Prerequisites

- **Node.js** v18+ (tested on v25)
- **MongoDB** running locally on `127.0.0.1:27017` (or MongoDB Atlas URI)
  - On macOS with Homebrew: `brew services start mongodb-community@7.0`

## Installation & Setup

### 1. Clone / open the project

```bash
cd /Users/ragavan/Desktop/subash
```

### 2. Configure Backend Environment

Copy `server/.env.example` to `server/.env` (a local `.env` is already included for development):

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/subash_groceries
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

*(Optional)* Client environment variables (`client/.env`) if deploying backend on a separate host:

```env
VITE_API_URL=http://localhost:5000/api
VITE_ASSET_URL=http://localhost:5000
```

By default, `client/vite.config.js` proxies `/api` and `/uploads` to `http://localhost:5000`.

### 3. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 4. Seed the Database

Make sure MongoDB is running, then run:

```bash
cd server
npm run seed
```

This generates crisp local grocery illustrations inside `server/uploads/` and seeds:
- **Admin account:** `admin@subash.com` / `admin123`
- **Demo customer:** `priya@subash.com` / `customer123`
- **7 categories:** Vegetables, Fruits, Dairy, Bakery, Snacks, Beverages, Household
- **20 grocery products** priced in Rs. (including 1 Out-of-Stock item to test disabled Add to Cart)
- **3 sample orders** so the Admin Dashboard displays live stats immediately

### 5. Run the App

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend Client (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

## REST API Endpoints

| Group | Method & Path | Access | Notes |
|---|---|---|---|
| **Auth** | `POST /api/auth/register` | Public | Registers a `"user"` account & returns JWT |
| | `POST /api/auth/login` | Public | Returns JWT token & user profile |
| | `GET /api/auth/profile` | Auth | Returns current user |
| | `PUT /api/auth/profile` | Auth | Updates name, phone, address |
| | `GET /api/auth/users` | Admin | Lists all registered users (no passwords) |
| **Categories** | `GET /api/categories` | Public | Lists categories with product counts |
| | `POST /api/categories` | Admin | Supports Multer image upload (`image`) |
| | `PUT /api/categories/:id` | Admin | Updates name and/or image |
| | `DELETE /api/categories/:id` | Admin | Prevents deletion if products reference it |
| **Products** | `GET /api/products` | Public | Supports `?category=Vegetables&sort=price_asc` |
| | `GET /api/products/search?q=` | Public | Searches name, description, and category |
| | `GET /api/products/:id` | Public | Single product detail |
| | `POST /api/products` | Admin | Multipart form-data image upload (`image`) |
| | `PUT /api/products/:id` | Admin | Edit details, stock, availability, image |
| | `DELETE /api/products/:id` | Admin | Deletes product |
| **Cart** | `GET /api/cart` | Auth | Returns populated cart & backend-computed totals |
| | `POST /api/cart/add` | Auth | Checks stock availability before adding |
| | `PUT /api/cart/update` | Auth | Updates item quantity (or removes at 0) |
| | `DELETE /api/cart/remove/:productId` | Auth | Removes item from cart |
| **Orders** | `POST /api/orders` | Auth | Computes total & delivery fee on server, atomically reduces stock |
| | `GET /api/orders/my-orders` | Auth | Logged-in user's order history |
| | `GET /api/orders/:id` | Auth | Owner or admin single order detail |
| | `GET /api/orders` | Admin | Lists all orders (optional `?status=`) |
| | `PUT /api/orders/:id/status` | Admin | Updates status (`Pending` → `Confirmed` → `Packed` → `Out for Delivery` → `Delivered`, or `Cancelled` restoring stock once) |
| | `GET /api/orders/stats` | Admin | Total revenue, orders, today's orders, products, users, breakdown |

## Business Rules Enforced

- **Delivery charge:** Flat `Rs.40`, **FREE** when order subtotal is strictly above `Rs.499`.
- **Server-side pricing:** Totals, discounts, and delivery fees are computed exclusively on the backend. Frontend prices are never trusted.
- **Atomic stock deduction:** Placing an order atomically checks `stock >= quantity` and decrements stock (with automatic rollback if any item fails). When stock hits `0`, `isAvailable` becomes `false` and the UI disables Add to Cart with `"Out of Stock"`.
- **Order cancellation:** Cancelling a non-cancelled order automatically restores item stock once; cancelled orders cannot be reopened.
