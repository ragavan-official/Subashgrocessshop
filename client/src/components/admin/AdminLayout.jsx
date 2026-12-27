import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusSquare,
  Package,
  Tags,
  Image as ImageIcon,
  ClipboardList,
  Users,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import SEO from '../SEO';
import { useToast } from '../../context/ToastContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products/add', label: 'Add Product', icon: PlusSquare },
  { to: '/admin/products', label: 'Manage Products', icon: Package, end: true },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/posters', label: 'Discount Posters', icon: ImageIcon },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/users', label: 'Users', icon: Users },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Close mobile sidebar cleanly on route change (e.g. browser Back/Forward)
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Close mobile sidebar on Escape key
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const handleLogout = () => {
    logout();
    toast.info('Logged out from admin panel');
    navigate('/', { replace: true });
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-5">
        <Link to="/admin" className="flex items-center gap-3" onClick={() => setSidebarOpen(false)}>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5 shadow-lg ring-1 ring-white/40">
            <img
              src="/logo-full.png"
              alt="Subash Groceries Shop"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-base font-extrabold leading-tight text-white">Subash Admin</p>
            <p className="text-[11px] font-medium text-brand-400">Store Manager</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-[background-color,color,box-shadow] duration-200 ${
                isActive
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-900/40'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Icon className="h-4.5 w-4.5 h-[18px] w-[18px] shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 border-t border-slate-800 p-4">
        <div className="rounded-xl bg-slate-800/80 px-3 py-2.5">
          <p className="truncate text-xs font-bold text-white">{user?.name}</p>
          <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
        </div>
        <Link
          to="/"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 py-2 text-xs font-bold text-slate-200 transition hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Store
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-500/15 py-2 text-xs font-bold text-red-400 transition hover:bg-red-500/25"
        >
          <LogOut className="h-3.5 w-3.5" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] overflow-x-clip bg-transparent">
      <SEO title="Admin Panel | Subash Groceries Shop" path="/admin" noindex />
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 lg:block xl:w-60 2xl:w-64">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 w-64 max-w-[82vw] lg:hidden"
              style={{
                paddingTop: 'env(safe-area-inset-top, 0px)',
                paddingBottom: 'env(safe-area-inset-bottom, 0px)',
              }}
            >
              {SidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/95 px-3 sm:h-16 sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open admin menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 sm:h-10 sm:w-10"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/admin" className="flex items-center gap-2 truncate">
            <img
              src="/logo-full.png"
              alt="Subash Groceries Shop"
              className="h-10 w-10 shrink-0 rounded-xl bg-white p-0.5 object-contain shadow-sm ring-1 ring-brand-200/70"
            />
            <span className="truncate text-sm font-extrabold text-slate-900">
              Subash <span className="text-brand-600">Admin</span>
            </span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700"
          >
            Store
          </Link>
        </header>

        <main className="flex-1 p-3 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] sm:p-5 lg:p-6 lg:pb-6 xl:p-7">
          <Outlet />
        </main>

        {/* Mobile Bottom Admin Navigation Bar (< lg) */}
        <nav
          aria-label="Admin mobile navigation"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 lg:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-5 px-1 py-1">
            {[
              { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
              { to: '/admin/products', label: 'Products', icon: Package, end: true },
              { to: '/admin/products/add', label: 'Add', icon: PlusSquare },
              { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
            ].map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold transition ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-500 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="mb-0.5 h-4 w-4" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold text-slate-500 transition hover:text-slate-900"
            >
              <Menu className="mb-0.5 h-4 w-4" />
              <span>More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
