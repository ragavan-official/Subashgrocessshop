import { Suspense, lazy, useCallback, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';

import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';

import SplashScreen from './components/common/SplashScreen';
import AnnouncementBar from './components/common/AnnouncementBar';
import Navbar from './components/common/Navbar';
import MobileDock from './components/common/MobileDock';
import Footer from './components/common/Footer';
import CartDrawer from './components/common/CartDrawer';
import FloatingContactButtons from './components/common/FloatingContactButtons';
import ProtectedRoute from './components/common/ProtectedRoute';
import ScrollToTop from './components/common/ScrollToTop';
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminAddProduct = lazy(() => import('./pages/admin/AdminAddProduct'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'));
const AdminPosters = lazy(() => import('./pages/admin/AdminPosters'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));

function AdminFallback() {
  return (
    <div className="flex min-h-[60dvh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
    </div>
  );
}

import HomePage from './pages/HomePage';
import CategoriesPage from './pages/CategoriesPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderSuccessPage from './pages/OrderSuccessPage';
import MyOrdersPage from './pages/MyOrdersPage';
import TrackOrderPage from './pages/TrackOrderPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import CategoryLandingPage from './pages/CategoryLandingPage';
import ProfilePage from './pages/ProfilePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import NotFoundPage from './pages/NotFoundPage';

function AppShell() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isTrackRoute =
    location.pathname === '/track' ||
    location.pathname === '/track-order' ||
    location.pathname.startsWith('/track/');
  const isCatalogRoute =
    location.pathname.startsWith('/products') ||
    location.pathname.startsWith('/categories');

  return (
    <div className="flex min-h-[100dvh] w-full flex-col overflow-x-clip">
      <ScrollToTop />
      {!isAdminRoute && (
        <div className="sticky top-0 z-50 w-full">
          <AnnouncementBar />
          <Navbar />
        </div>
      )}
      <main className={`flex-1 ${!isAdminRoute ? 'pb-dock-safe md:pb-0' : ''}`}>
        <AnimatePresence
          mode="wait"
          onExitComplete={() => {
            if (window.location.hash) {
              const target = document.getElementById(window.location.hash.slice(1));
              if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                return;
              }
            }
            window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
          }}
        >
          <Routes location={location} key={isAdminRoute ? 'admin' : location.pathname}>
            {/* Public Storefront */}
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<CategoriesPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/track" element={<TrackOrderPage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route
              path="/dal-rice-atta"
              element={
                <CategoryLandingPage
                  path="/dal-rice-atta"
                  seoTitle="Dal, Rice & Atta in Melapalayam | Subash Groceries Shop"
                  seoDescription="Buy dal, rice, atta, pulses and grains online in Melapalayam, Tirunelveli from Subash Groceries Shop. Fresh grocery home delivery."
                  heading="Dal, Rice & Atta in Melapalayam"
                  lead="Quality dal, ponni & basmati rice, whole wheat atta, pulses, rava, and daily grains at Subash Groceries Shop in Melapalayam, Tirunelveli with fast home delivery."
                  bannerImage="/banners/02-grocery-grains.webp"
                  bannerAlt="Dal, Rice & Atta in Melapalayam - Subash Groceries Shop"
                  searchTerms={['dal', 'rice', 'atta', 'grain', 'pulse', 'wheat']}
                  highlights={['Toor Dal & Moong Dal', 'Rice & Basmati', 'Whole Wheat Atta', 'Pulses & Grains', 'Rava & Sooji']}
                />
              }
            />
            <Route
              path="/masala-spices"
              element={
                <CategoryLandingPage
                  path="/masala-spices"
                  seoTitle="Masala & Spices in Melapalayam | Subash Groceries Shop"
                  seoDescription="Buy turmeric, chilli powder, garam masala, coriander powder and Indian spices online in Melapalayam from Subash Groceries Shop."
                  heading="Masala & Spices in Melapalayam"
                  lead="Freshly packed turmeric, chilli powder, garam masala, coriander powder, pepper, cumin, and authentic Indian spices at Subash Groceries Shop in Melapalayam, Tirunelveli."
                  bannerImage="/banners/06-masala-spices.webp"
                  bannerAlt="Masala & Spices in Melapalayam - Subash Groceries Shop"
                  searchTerms={['masala', 'spice', 'turmeric', 'chilli', 'pepper', 'cumin']}
                  highlights={['Turmeric Powder', 'Red Chilli Powder', 'Garam Masala', 'Coriander Powder', 'Whole Spices']}
                />
              }
            />
            <Route path="/product/:id" element={<ProductDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/signup" element={<Navigate to="/register" replace />} />

            {/* Cart, Checkout & Order Success (guests can order without login!) */}
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-success/:id" element={<OrderSuccessPage />} />

            {/* Protected User Routes */}
            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <MyOrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Protected Admin Panel (lazy-loaded to keep storefront bundle fast) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <Suspense fallback={<AdminFallback />}>
                    <AdminLayout />
                  </Suspense>
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="products/add" element={<AdminAddProduct />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="posters" element={<AdminPosters />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="users" element={<AdminUsers />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AnimatePresence>
      </main>
      {!isAdminRoute && !isTrackRoute && !isCatalogRoute && <Footer />}
      {!isAdminRoute && <MobileDock />}
      {!isAdminRoute && <FloatingContactButtons />}
      {!isAdminRoute && <CartDrawer />}
    </div>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashFinish = useCallback(() => setShowSplash(false), []);

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <AnimatePresence
          mode="wait"
          onExitComplete={() => {
            if (window.location.hash) {
              const target = document.getElementById(window.location.hash.slice(1));
              if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                return;
              }
            }
            window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
          }}
        >
                {showSplash ? (
                  <SplashScreen key="splash" onFinish={handleSplashFinish} />
                ) : (
                  <AppShell key="app" />
                )}
              </AnimatePresence>
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
