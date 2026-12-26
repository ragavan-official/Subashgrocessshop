import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingCart,
  Search,
  User,
  LogOut,
  ShieldCheck,
  Package,
  Truck,
  Menu,
  X,
  ChevronDown,
  Plus,
  Loader2,
  ArrowRight,
  Sparkles,
  PhoneCall,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatRs, getEffectivePrice, getImageUrl } from '../../utils/format';

const QUICK_SEARCHES = ['Tomatoes', 'Milk', 'Apples', 'Bread', 'Almonds', 'Tea'];

function highlightMatch(text, query) {
  const q = query.trim();
  if (!q) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = String(text).split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark
        key={idx}
        className="rounded bg-brand-400/30 px-0.5 font-extrabold text-inherit"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart, setDrawerOpen, addToCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchText, setSearchText] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [addingId, setAddingId] = useState(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [overDarkStage, setOverDarkStage] = useState(location.pathname === '/');

  const searchWrapRef = useRef(null);
  const mobileSearchWrapRef = useRef(null);
  const profileWrapRef = useRef(null);

  // Switch smoothly between dark emerald header over ScrollStoryHome and light frosted header below / other routes
  useEffect(() => {
    let rafId = null;
    const computeTheme = () => {
      rafId = null;
      const next =
        location.pathname === '/'
          ? window.scrollY < Math.max(200, window.innerHeight - 130)
          : false;
      setOverDarkStage((prev) => (prev === next ? prev : next));
    };
    const onScrollOrResize = () => {
      if (rafId === null) rafId = requestAnimationFrame(computeTheme);
    };
    computeTheme();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [location.pathname]);

  // Close popovers on route change
  useEffect(() => {
    setSearchFocused(false);
    setProfileOpen(false);
    setMenuOpen(false);
    setActiveSuggestion(-1);
  }, [location.pathname, location.search]);

  // Close dropdowns on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      const inDesktopSearch = searchWrapRef.current?.contains(e.target);
      const inMobileSearch = mobileSearchWrapRef.current?.contains(e.target);
      if (!inDesktopSearch && !inMobileSearch) {
        setSearchFocused(false);
        setActiveSuggestion(-1);
      }
      if (profileWrapRef.current && !profileWrapRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Debounced live product search suggestions
  useEffect(() => {
    const q = searchText.trim();
    if (!q) {
      setSuggestions([]);
      setSearching(false);
      setActiveSuggestion(-1);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        const { data } = await api.get(
          `/products/search?q=${encodeURIComponent(q)}`,
          { signal: controller.signal }
        );
        setSuggestions(data.products || []);
        setActiveSuggestion(-1);
      } catch (err) {
        if (err.name !== 'CanceledError') setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 160);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchText]);

  const submitSearch = (overrideQuery) => {
    const q = (overrideQuery !== undefined ? overrideQuery : searchText).trim();
    setSearchFocused(false);
    setMenuOpen(false);
    setActiveSuggestion(-1);
    if (q) {
      navigate(`/products?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/products');
    }
  };

  const handleSearchKeyDown = (e) => {
    const shown = suggestions.slice(0, 6);
    if (!searchFocused || shown.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestion((i) => (i + 1) % shown.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestion((i) => (i <= 0 ? shown.length - 1 : i - 1));
    } else if (e.key === 'Enter' && activeSuggestion >= 0) {
      e.preventDefault();
      const chosen = shown[activeSuggestion];
      setSearchFocused(false);
      navigate(`/product/${chosen._id}`);
    } else if (e.key === 'Escape') {
      setSearchFocused(false);
      setActiveSuggestion(-1);
    }
  };

  const handleQuickAdd = async (e, product) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.isAvailable || product.stock <= 0 || addingId === product._id) return;
    setAddingId(product._id);
    await addToCart(product._id, 1, false, product);
    setAddingId(null);
  };

  const handleLogout = () => {
    logout();
    toast.info('Logged out successfully');
    setProfileOpen(false);
    setMenuOpen(false);
    navigate('/', { replace: true });
  };

  const handleTrackClick = () => {
    setMenuOpen(false);
    setProfileOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  const handleContactClick = (e) => {
    e?.preventDefault();
    setMenuOpen(false);
    setProfileOpen(false);
    const footerEl = document.getElementById('contact-us');
    if (footerEl) {
      footerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const navLinks = [
    { to: '/', label: 'Home', active: location.pathname === '/' },
    {
      to: '/products',
      label: 'Products',
      active:
        location.pathname.startsWith('/products') ||
        location.pathname.startsWith('/categories'),
    },
    {
      to: '/track',
      label: 'Track',
      icon: Truck,
      active: location.pathname.startsWith('/track'),
    },
    ...(isAuthenticated
      ? [{ to: '/orders', label: 'Orders', active: location.pathname.startsWith('/orders') }]
      : []),
    {
      to: '#contact-us',
      label: 'Contact Us',
      icon: PhoneCall,
      active: false,
      onClick: handleContactClick,
    },
  ];

  const isDark = overDarkStage;

  // Adaptive color classes (solid emerald/white on mobile eliminates live header blur lag; frosted blur on md+ desktop)
  const headerClasses = isDark
    ? 'border-b border-[#22C55E]/20 bg-[#0B1F14] text-[#F6EEDC] shadow-[0_10px_26px_rgba(0,0,0,0.32)] md:bg-[#0B1F14]/95'
    : 'border-b border-white/80 bg-white/95 text-slate-900 shadow-[0_8px_24px_rgba(20,83,45,0.08)] md:bg-white/85';

  const dropdownClasses = isDark
    ? 'border border-[#22C55E]/30 bg-[#0F291A] text-[#F6EEDC] shadow-[0_20px_50px_rgba(0,0,0,0.5)] md:bg-[#0F291A]/95 md:backdrop-blur-md'
    : 'border border-white/85 bg-white text-slate-900 shadow-[0_20px_50px_rgba(15,23,42,0.14)] md:bg-white/95 md:backdrop-blur-md';

  const visibleSuggestions = suggestions.slice(0, 6);

  const renderSuggestions = () => (
    <motion.div
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.985, transition: { duration: 0.14, ease: [0.22, 1, 0.36, 1] } }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: 'top center' }}
      className={`absolute inset-x-0 top-[calc(100%+8px)] z-[60] max-h-[60dvh] overflow-y-auto rounded-2xl will-change-transform ${dropdownClasses}`}
    >
      {!searchText.trim() ? (
        <div className="p-3.5">
          <p
            className={`mb-2.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${
              isDark ? 'text-[#22C55E]' : 'text-brand-700'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-accent-500" />
            Popular Searches
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setSearchText(term);
                  submitSearch(term);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  isDark
                    ? 'border border-[#F6EEDC]/15 bg-[#143723] text-[#F6EEDC]/90 hover:border-[#22C55E] hover:text-[#22C55E]'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700'
                }`}
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      ) : searching ? (
        <div className="flex items-center justify-center gap-2 px-4 py-7 text-xs font-semibold opacity-75">
          <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
          Searching groceries...
        </div>
      ) : visibleSuggestions.length === 0 ? (
        <div className="px-4 py-7 text-center">
          <p className="text-sm font-bold">No products found for “{searchText.trim()}”</p>
          <p className={`mt-1 text-xs ${isDark ? 'text-[#F6EEDC]/55' : 'text-slate-500'}`}>
            Try tomatoes, milk, apples, bread, or tea
          </p>
        </div>
      ) : (
        <>
          <ul className={`divide-y ${isDark ? 'divide-[#F6EEDC]/10' : 'divide-slate-100'}`}>
            {visibleSuggestions.map((product, idx) => {
              const outOfStock = !product.isAvailable || product.stock <= 0;
              const price = getEffectivePrice(product);
              const isHighlighted = idx === activeSuggestion;
              return (
                <li key={product._id}>
                  <div
                    role="option"
                    aria-selected={isHighlighted}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActiveSuggestion(idx)}
                    onClick={() => {
                      setSearchFocused(false);
                      navigate(`/product/${product._id}`);
                    }}
                    className={`flex cursor-pointer items-center gap-3 px-3.5 py-2.5 transition ${
                      isHighlighted
                        ? isDark
                          ? 'bg-[#19462c]'
                          : 'bg-brand-50'
                        : isDark
                        ? 'hover:bg-[#153924]'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <img
                      src={getImageUrl(product.image)}
                      alt={product.name}
                      className="h-11 w-11 shrink-0 rounded-xl bg-white/90 object-cover ring-1 ring-black/5"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold leading-tight">
                        {highlightMatch(product.name, searchText)}
                      </p>
                      <p
                        className={`mt-0.5 truncate text-[11px] font-medium ${
                          isDark ? 'text-[#F6EEDC]/60' : 'text-slate-500'
                        }`}
                      >
                        {product.category?.name || 'Grocery'} · {product.unit}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <div className="text-right">
                        <p
                          className={`text-sm font-extrabold leading-none ${
                            isDark ? 'text-[#22C55E]' : 'text-slate-900'
                          }`}
                        >
                          {formatRs(price)}
                        </p>
                        {product.discountPrice && product.discountPrice < product.price && (
                          <p
                            className={`text-[10px] line-through ${
                              isDark ? 'text-[#F6EEDC]/40' : 'text-slate-400'
                            }`}
                          >
                            {formatRs(product.price)}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={outOfStock || addingId === product._id}
                        onClick={(e) => handleQuickAdd(e, product)}
                        title={outOfStock ? 'Out of Stock' : 'Add to cart'}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl transition ${
                          outOfStock
                            ? 'cursor-not-allowed opacity-35'
                            : 'bg-brand-600 text-white hover:bg-brand-500'
                        }`}
                      >
                        {addingId === product._id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => submitSearch()}
            className={`flex w-full items-center justify-between border-t px-4 py-2.5 text-xs font-bold transition ${
              isDark
                ? 'border-[#F6EEDC]/10 bg-[#0B1F14]/70 text-[#F59E0B] hover:bg-[#0B1F14]'
                : 'border-slate-100 bg-slate-50/90 text-brand-700 hover:bg-brand-50'
            }`}
          >
            <span>
              View all {suggestions.length} result{suggestions.length === 1 ? '' : 's'} for “{searchText.trim()}”
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </>
      )}
    </motion.div>
  );

  return (
    <header
      className={`sticky top-0 z-50 transition-[background-color,border-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:h-[4.25rem] md:backdrop-blur-md ${headerClasses}`}
    >
      <div className="mx-auto flex h-[3.25rem] max-w-7xl items-center gap-2.5 px-3 sm:px-6 md:h-full md:gap-3 lg:gap-4">
        {/* Brand */}
        <Link to="/" className="group flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-white shadow-[0_6px_18px_rgba(34,197,94,0.28)] ring-1 ring-brand-200/80 transition-transform duration-200 group-hover:scale-105 sm:h-[52px] sm:w-[52px] sm:rounded-2xl">
            <img
              src="/logo-mark.png"
              alt="Subash Groceries Shop"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-none">
            <span className="block text-[15px] font-extrabold tracking-tight sm:text-[17px]">
              Subash <span className={isDark ? 'text-[#22C55E]' : 'text-brand-600'}>Groceries</span>
            </span>
            <span
              className={`mt-1 hidden text-[10px] font-semibold uppercase tracking-[0.14em] sm:block ${
                isDark ? 'text-[#F59E0B]' : 'text-accent-600'
              }`}
            >
              Fresh Market
            </span>
          </div>
        </Link>

        {/* Smart Search Bar with Live Product Suggestions (Desktop/Tablet) */}
        <div ref={searchWrapRef} className="relative hidden flex-1 max-w-xs xl:max-w-md md:block">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitSearch();
            }}
            className="relative"
          >
            <Search
              className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors ${
                searchFocused
                  ? 'text-brand-500'
                  : isDark
                  ? 'text-[#F6EEDC]/50'
                  : 'text-slate-400'
              }`}
            />
            <input
              type="text"
              value={searchText}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchText(e.target.value);
                setSearchFocused(true);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search tomatoes, milk, bread..."
              aria-label="Search groceries"
              autoComplete="off"
              className={`w-full rounded-full py-2 pl-10 pr-9 text-sm outline-none transition ${
                isDark
                  ? 'border border-[#F6EEDC]/15 bg-[#12301f]/90 text-[#F6EEDC] placeholder:text-[#F6EEDC]/45 focus:border-[#22C55E] focus:ring-2 focus:ring-[#22C55E]/25'
                  : 'border border-slate-200/90 bg-white/85 text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100'
              }`}
            />
            {searchText && (
              <button
                type="button"
                onClick={() => {
                  setSearchText('');
                  setSuggestions([]);
                }}
                aria-label="Clear search"
                className={`absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 transition ${
                  isDark
                    ? 'text-[#F6EEDC]/60 hover:bg-[#19462c] hover:text-white'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                }`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          <AnimatePresence>{searchFocused && renderSuggestions()}</AnimatePresence>
        </div>

        {/* Sleek Segmented Center Nav Pill (Desktop) */}
        <nav
          aria-label="Primary navigation"
          className={`ml-auto hidden items-center gap-0.5 rounded-full p-1 lg:flex ${
            isDark
              ? 'border border-[#F6EEDC]/15 bg-[#12301f]/80'
              : 'border border-slate-200/80 bg-slate-100/75'
          }`}
        >
          {navLinks.map(({ to, label, icon: Icon, active, onClick }) =>
            onClick ? (
              <a
                key={label}
                href={to}
                onClick={onClick}
                className={`relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-bold transition-colors xl:px-3.5 ${
                  isDark
                    ? 'text-[#F6EEDC]/80 hover:text-[#F6EEDC]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {Icon && (
                  <Icon
                    className={`relative z-10 h-3.5 w-3.5 ${
                      isDark ? 'text-[#22C55E]' : 'text-brand-600'
                    }`}
                  />
                )}
                <span className="relative z-10">{label}</span>
              </a>
            ) : (
              <Link
                key={to}
                to={to}
                onClick={to === '/track' ? handleTrackClick : undefined}
                className={`relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-bold transition-colors duration-300 ease-out xl:px-3.5 ${
                  active
                    ? isDark
                      ? 'text-[#0B1F14]'
                      : 'text-white'
                    : isDark
                    ? 'text-[#F6EEDC]/80 hover:text-[#F6EEDC]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={{ type: 'spring', stiffness: 340, damping: 34, mass: 0.75 }}
                    className={`absolute inset-0 rounded-full will-change-transform transition-[background-color,box-shadow] duration-300 ease-out ${
                      isDark
                        ? 'bg-[#22C55E] shadow-[0_4px_14px_rgba(34,197,94,0.4)]'
                        : 'bg-brand-600 shadow-sm'
                    }`}
                  />
                )}
                {Icon && (
                  <Icon
                    className={`relative z-10 h-3.5 w-3.5 ${
                      active ? '' : isDark ? 'text-[#F59E0B]' : 'text-accent-500'
                    }`}
                  />
                )}
                <span className="relative z-10">{label}</span>
              </Link>
            )
          )}
        </nav>

        {/* Right Action Cluster */}
        <div className="ml-auto flex items-center gap-2 lg:ml-1">
          {/* Tablet quick track & contact buttons (md–lg) */}
          <Link
            to="/track"
            onClick={handleTrackClick}
            title="Track Delivery"
            aria-label="Track Delivery"
            className={`hidden h-9 w-9 items-center justify-center rounded-full border transition md:flex lg:hidden ${
              isDark
                ? 'border-[#F6EEDC]/20 bg-[#12301f] text-[#F59E0B] hover:border-[#22C55E]'
                : 'border-slate-200 bg-white text-accent-600 hover:border-brand-300 hover:bg-brand-50'
            }`}
          >
            <Truck className="h-4 w-4" />
          </Link>
          <a
            href="#contact-us"
            onClick={handleContactClick}
            title="Contact Us"
            aria-label="Contact Us"
            className={`hidden h-9 w-9 items-center justify-center rounded-full border transition md:flex lg:hidden ${
              isDark
                ? 'border-[#F6EEDC]/20 bg-[#12301f] text-[#22C55E] hover:border-[#22C55E]'
                : 'border-slate-200 bg-white text-brand-600 hover:border-brand-300 hover:bg-brand-50'
            }`}
          >
            <PhoneCall className="h-4 w-4" />
          </a>

          {/* Cart Pill (live count) */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open cart drawer"
            className={`relative inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-bold transition-[transform,background-color,color,box-shadow] duration-200 ease-out active:scale-95 ${
              isDark
                ? 'bg-[#F59E0B] text-[#0B1F14] shadow-[0_8px_22px_rgba(245,158,11,0.3)] hover:bg-[#fbbf24]'
                : 'bg-brand-600 text-white shadow-glow hover:bg-brand-700'
            }`}
          >
            <ShoppingCart className="h-4 w-4" strokeWidth={2.4} />
            <span className="hidden sm:inline">Cart</span>
            <span
              className={`flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-extrabold transition-colors duration-200 ${
                isDark ? 'bg-[#0B1F14] text-[#F6EEDC]' : 'bg-accent-500 text-white'
              }`}
            >
              {cart.totalItems}
            </span>
          </button>

          {/* Profile Dropdown (consolidates Profile, Orders, Admin, Logout!) */}
          {isAuthenticated ? (
            <div ref={profileWrapRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className={`flex h-10 items-center gap-2 rounded-full border pl-1.5 pr-3 text-sm font-bold transition ${
                  isDark
                    ? 'border-[#F6EEDC]/20 bg-[#12301f]/90 text-[#F6EEDC] hover:border-[#22C55E]'
                    : 'border-slate-200 bg-white/90 text-slate-800 hover:border-brand-300'
                }`}
              >
                <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-extrabold text-white">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  {isAdmin && (
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-accent-500 ring-2 ring-white" />
                  )}
                </span>
                <span className="max-w-[84px] truncate">{user?.name?.split(' ')[0]}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 opacity-65 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    profileOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.975, transition: { duration: 0.14, ease: [0.22, 1, 0.36, 1] } }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: 'top right' }}
                    className={`absolute right-0 top-[calc(100%+10px)] z-[60] w-56 overflow-hidden rounded-2xl p-1.5 will-change-transform ${dropdownClasses}`}
                  >
                    <div
                      className={`mb-1 border-b px-3 py-2 ${
                        isDark ? 'border-[#F6EEDC]/10' : 'border-slate-100'
                      }`}
                    >
                      <p className="truncate text-sm font-extrabold">{user?.name}</p>
                      <p
                        className={`truncate text-[11px] ${
                          isDark ? 'text-[#F6EEDC]/55' : 'text-slate-500'
                        }`}
                      >
                        {user?.email}
                      </p>
                    </div>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setProfileOpen(false)}
                        className={`mb-0.5 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold transition ${
                          isDark
                            ? 'bg-[#F59E0B]/15 text-[#F59E0B] hover:bg-[#F59E0B]/25'
                            : 'bg-accent-50 text-accent-700 hover:bg-accent-100'
                        }`}
                      >
                        <ShieldCheck className="h-4 w-4" /> Admin Panel
                      </Link>
                    )}

                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                        isDark ? 'hover:bg-[#163d27]' : 'hover:bg-slate-100'
                      }`}
                    >
                      <User className="h-4 w-4 opacity-75" /> My Profile
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setProfileOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                        isDark ? 'hover:bg-[#163d27]' : 'hover:bg-slate-100'
                      }`}
                    >
                      <Package className="h-4 w-4 opacity-75" /> My Orders
                    </Link>
                    <Link
                      to="/track"
                      onClick={handleTrackClick}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                        isDark ? 'hover:bg-[#163d27]' : 'hover:bg-slate-100'
                      }`}
                    >
                      <Truck className="h-4 w-4 opacity-75" /> Track Delivery
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className={`mt-1 flex w-full items-center gap-2.5 rounded-xl border-t px-3 py-2 text-sm font-bold text-red-500 transition ${
                        isDark
                          ? 'border-[#F6EEDC]/10 hover:bg-red-500/15'
                          : 'border-slate-100 hover:bg-red-50'
                      }`}
                    >
                      <LogOut className="h-4 w-4" /> Logout
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="hidden shrink-0 items-center gap-1.5 md:flex">
              <Link
                to="/login"
                className={`whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-bold transition ${
                  isDark
                    ? 'text-[#F6EEDC]/85 hover:bg-[#12301f] hover:text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Login
              </Link>
              <Link
                to="/register"
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition ${
                  isDark
                    ? 'border border-[#22C55E]/50 bg-[#22C55E]/15 text-[#22C55E] hover:bg-[#22C55E] hover:text-[#0B1F14]'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                Sign Up
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle with smooth icon crossfade/rotate */}
          <button
            type="button"
            onClick={() => {
              setSearchFocused(false);
              setMenuOpen((v) => !v);
            }}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition-[transform,background-color,border-color,color] duration-200 active:scale-95 md:hidden ${
              isDark
                ? 'border-[#F6EEDC]/20 bg-[#12301f] text-[#F6EEDC]'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={menuOpen ? 'close' : 'open'}
                initial={{ opacity: 0, rotate: menuOpen ? -45 : 45, scale: 0.8 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: menuOpen ? 45 : -45, scale: 0.8 }}
                transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center justify-center"
              >
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* Always-visible Mobile Search Bar (with live product suggestions) */}
      <div ref={mobileSearchWrapRef} className="relative px-3 pb-2 pt-0.5 md:hidden">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitSearch();
          }}
          className="relative"
        >
          <Search
            className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors ${
              searchFocused
                ? 'text-brand-500'
                : isDark
                ? 'text-[#F6EEDC]/55'
                : 'text-slate-400'
            }`}
          />
          <input
            type="text"
            value={searchText}
            onFocus={() => {
              setMenuOpen(false);
              setSearchFocused(true);
            }}
            onChange={(e) => {
              setSearchText(e.target.value);
              setSearchFocused(true);
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search tomatoes, milk, bread..."
            aria-label="Search groceries"
            autoComplete="off"
            className={`h-9 w-full rounded-full pl-10 pr-9 text-sm outline-none transition ${
              isDark
                ? 'border border-[#F6EEDC]/20 bg-[#12301f] text-[#F6EEDC] placeholder:text-[#F6EEDC]/50 focus:border-[#22C55E] focus:ring-2 focus:ring-[#22C55E]/25'
                : 'border border-slate-200 bg-slate-50 text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100'
            }`}
          />
          {searchText && (
            <button
              type="button"
              onClick={() => {
                setSearchText('');
                setSuggestions([]);
              }}
              aria-label="Clear search"
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 transition ${
                isDark
                  ? 'text-[#F6EEDC]/65 hover:bg-[#19462c] hover:text-white'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        <AnimatePresence>{searchFocused && renderSuggestions()}</AnimatePresence>
      </div>

      {/* Mobile overlay drawer animated strictly with GPU transform + opacity (zero layout reflow!) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10, transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] } }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-6.125rem)] overflow-y-auto border-t shadow-2xl md:hidden ${
              isDark
                ? 'border-[#22C55E]/20 bg-[#0B1F14] text-[#F6EEDC]'
                : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            <div className="space-y-3 px-4 py-4">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/"
                  onClick={() => setMenuOpen(false)}
                  className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    isDark ? 'bg-[#12301f]' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  Home
                </Link>
                <Link
                  to="/products"
                  onClick={() => setMenuOpen(false)}
                  className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    isDark ? 'bg-[#12301f]' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  Products
                </Link>
                <Link
                  to="/track"
                  onClick={handleTrackClick}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-bold ${
                    isDark
                      ? 'border border-[#22C55E]/40 bg-[#12301f] text-[#22C55E]'
                      : 'border border-brand-200 bg-brand-50/80 text-brand-800'
                  }`}
                >
                  <Truck className="h-4 w-4 text-accent-500" /> Track
                </Link>
                <a
                  href="#contact-us"
                  onClick={handleContactClick}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-bold ${
                    isDark
                      ? 'border border-[#F59E0B]/40 bg-[#12301f] text-[#F59E0B]'
                      : 'border border-brand-200 bg-brand-50/80 text-brand-800'
                  }`}
                >
                  <PhoneCall className="h-4 w-4 text-brand-500" /> Contact Us
                </a>
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/orders"
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                        isDark ? 'bg-[#12301f]' : 'bg-slate-50 text-slate-700'
                      }`}
                    >
                      <Package className="h-4 w-4 text-brand-500" /> Orders
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                        isDark ? 'bg-[#12301f]' : 'bg-slate-50 text-slate-700'
                      }`}
                    >
                      <User className="h-4 w-4 text-brand-500" /> Profile
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-accent-500/20 px-3 py-2.5 text-sm font-bold text-accent-500"
                      >
                        <ShieldCheck className="h-4 w-4" /> Open Admin Panel
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2.5 text-sm font-bold text-red-500"
                    >
                      <LogOut className="h-4 w-4" /> Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl border border-brand-400/40 bg-brand-500/15 px-3 py-2.5 text-center text-sm font-bold text-brand-500"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl bg-brand-600 px-3 py-2.5 text-center text-sm font-bold text-white"
                    >
                      Sign Up
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
