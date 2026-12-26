import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  Loader2,
  Check,
  XCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import api from '../api/axios';

const TOTAL_STAGES = 4;
const STAGE_LABELS = ['Fresh Groceries', 'Categories', 'Track Delivery', 'Daily Menu'];
const MIN_LOCK_MS = 460;
const INERTIA_GAP_MS = 130;
const SMOOTH_EASE = [0.22, 1, 0.36, 1];

const TIMELINE_STEPS = [
  'Pending',
  'Confirmed',
  'Packed',
  'Out for Delivery',
  'Delivered',
];

const DB_CATEGORIES = [
  'Vegetables',
  'Fruits',
  'Dairy',
  'Bakery',
  'Snacks',
  'Beverages',
  'Household',
];

const PRODUCTS = [
  {
    id: 'milk',
    name: 'Milk',
    category: 'Dairy',
    label: 'Milk — Dairy',
    dropDelay: 0.12,
    startX: -12,
    bagDesktop: { x: -38, y: -62, r: -8 },
    bagMobile: { x: -29, y: -48, r: -8 },
    spreadDesktop: { x: -205, y: 12, r: -6 },
    spreadMobile: { x: -104, y: 4, r: -5 },
  },
  {
    id: 'bread',
    name: 'Bread',
    category: 'Bakery',
    label: 'Bread — Bakery',
    dropDelay: 0.32,
    startX: 16,
    bagDesktop: { x: 40, y: -56, r: 9 },
    bagMobile: { x: 31, y: -43, r: 9 },
    spreadDesktop: { x: 205, y: 12, r: 8 },
    spreadMobile: { x: 104, y: 4, r: 6 },
  },
  {
    id: 'carrot',
    name: 'Carrot',
    category: 'Vegetables',
    label: 'Carrot — Vegetables',
    dropDelay: 0.52,
    startX: -8,
    bagDesktop: { x: -18, y: -82, r: -14 },
    bagMobile: { x: -14, y: -64, r: -14 },
    spreadDesktop: { x: -122, y: -158, r: 12 },
    spreadMobile: { x: -46, y: -116, r: 10 },
  },
  {
    id: 'banana',
    name: 'Banana',
    category: 'Fruits',
    label: 'Banana — Fruits',
    dropDelay: 0.72,
    startX: 10,
    bagDesktop: { x: 22, y: -80, r: 15 },
    bagMobile: { x: 17, y: -62, r: 15 },
    spreadDesktop: { x: 180, y: -130, r: 12 },
    spreadMobile: { x: 96, y: -96, r: 8 },
  },
  {
    id: 'tomato',
    name: 'Tomato',
    category: 'Vegetables',
    label: 'Tomato — Vegetables',
    dropDelay: 0.92,
    startX: 0,
    bagDesktop: { x: 1, y: -50, r: -4 },
    bagMobile: { x: 1, y: -38, r: -4 },
    spreadDesktop: { x: -205, y: -118, r: -10 },
    spreadMobile: { x: -98, y: -90, r: -8 },
  },
];

const LEADER_LABELS = [
  {
    id: 'veg',
    text: 'VEGETABLES',
    category: 'Vegetables',
    desktopPos: 'left-[4%] top-[24%]',
    mobilePos: 'left-2 top-[24%]',
    line: { x1: 22, y1: 27, x2: 38, y2: 37 },
    delay: 0.14,
  },
  {
    id: 'fruits',
    text: 'FRUITS',
    category: 'Fruits',
    desktopPos: 'right-[4%] top-[24%]',
    mobilePos: 'right-2 top-[24%]',
    line: { x1: 78, y1: 27, x2: 62, y2: 37 },
    delay: 0.24,
  },
  {
    id: 'dairy',
    text: 'DAIRY & BAKERY',
    category: 'Dairy',
    desktopPos: 'left-[3%] bottom-[32%]',
    mobilePos: 'left-2 bottom-[28%]',
    line: { x1: 22, y1: 63, x2: 37, y2: 53 },
    delay: 0.34,
  },
  {
    id: 'snacks',
    text: 'SNACKS & HOUSEHOLD',
    category: 'Snacks',
    desktopPos: 'right-[3%] bottom-[32%]',
    mobilePos: 'right-2 bottom-[28%]',
    line: { x1: 78, y1: 63, x2: 63, y2: 53 },
    delay: 0.44,
  },
];

const FINAL_TILES = [
  { label: 'VEGETABLES', category: 'Vegetables', icon: 'veg' },
  { label: 'FRUITS', category: 'Fruits', icon: 'fruits' },
  { label: 'DAIRY', category: 'Dairy', icon: 'dairy' },
  { label: 'BAKERY', category: 'Bakery', icon: 'bakery' },
  { label: 'SNACKS', category: 'Snacks', icon: 'snacks' },
  { label: 'HOUSEHOLD', category: 'Household', icon: 'household' },
];

const clamp = (val, min = 0, max = 1) => Math.max(min, Math.min(max, val));

/* ---------- Inline SVG Grocery Illustrations ---------- */

function GrocerySvg({ id, className = 'w-10 h-10' }) {
  switch (id) {
    case 'tomato':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="36" r="21" fill="#EF4444" />
          <circle cx="25" cy="29" r="5" fill="#FCA5A5" opacity="0.65" />
          <path d="M32 16 C28 10 21 12 24 19 L32 16 Z" fill="#22C55E" />
          <path d="M32 16 C36 10 43 12 40 19 L32 16 Z" fill="#16A34A" />
          <path d="M32 16 L32 8" stroke="#15803D" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'carrot':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M36 16 C38 8 46 6 44 15 C50 10 54 17 44 20" fill="#22C55E" />
          <path d="M36 16 C30 9 25 12 31 19" fill="#16A34A" />
          <path
            d="M42 20 C46 24 23 54 16 56 C12 57 12 50 15 44 C20 34 36 14 42 20 Z"
            fill="#F59E0B"
          />
          <path d="M30 28 L35 32 M24 37 L29 40 M19 46 L23 48" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'banana':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 14 C14 35 31 53 51 48 C40 46 26 36 25 14 Z" fill="#FACC15" />
          <path d="M22 12 C21 31 35 46 53 41 C43 40 31 31 28 12 Z" fill="#FDE047" />
          <rect x="17" y="9" width="11" height="5" rx="2.5" fill="#78350F" transform="rotate(-14 22 11)" />
        </svg>
      );
    case 'milk':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 22 L25 10 L39 10 L46 22 Z" fill="#38BDF8" />
          <rect x="18" y="22" width="28" height="33" rx="4" fill="#F8FAFC" />
          <rect x="18" y="34" width="28" height="14" fill="#BAE6FD" />
          <path d="M32 36 C32 36 37 41 37 44 C37 47 27 47 27 44 C27 41 32 36 32 36 Z" fill="#0284C7" />
          <rect x="26" y="7" width="12" height="4" rx="2" fill="#0284C7" />
        </svg>
      );
    case 'bread':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="12" y="24" width="40" height="27" rx="8" fill="#D97706" />
          <ellipse cx="22" cy="24" rx="10" ry="8" fill="#F59E0B" />
          <ellipse cx="42" cy="24" rx="10" ry="8" fill="#F59E0B" />
          <ellipse cx="32" cy="22" rx="12" ry="9" fill="#FBBF24" />
          <rect x="19" y="31" width="26" height="15" rx="5" fill="#FDE68A" />
        </svg>
      );
    default:
      return null;
  }
}

function TileIcon({ icon }) {
  switch (icon) {
    case 'veg':
      return <GrocerySvg id="tomato" className="h-9 w-9 sm:h-10 sm:w-10" />;
    case 'fruits':
      return <GrocerySvg id="banana" className="h-9 w-9 sm:h-10 sm:w-10" />;
    case 'dairy':
      return <GrocerySvg id="milk" className="h-9 w-9 sm:h-10 sm:w-10" />;
    case 'bakery':
      return <GrocerySvg id="bread" className="h-9 w-9 sm:h-10 sm:w-10" />;
    case 'snacks':
      return (
        <svg viewBox="0 0 64 64" className="h-9 w-9 sm:h-10 sm:w-10" aria-hidden="true">
          <path d="M18 14 L46 14 L43 52 L21 52 Z" fill="#F59E0B" />
          <rect x="16" y="10" width="32" height="6" rx="2" fill="#D97706" />
          <rect x="19" y="50" width="26" height="5" rx="2" fill="#D97706" />
          <circle cx="32" cy="33" r="9" fill="#FEF08A" />
        </svg>
      );
    case 'household':
      return (
        <svg viewBox="0 0 64 64" className="h-9 w-9 sm:h-10 sm:w-10" aria-hidden="true">
          <rect x="19" y="21" width="26" height="33" rx="6" fill="#22C55E" />
          <rect x="25" y="12" width="14" height="10" rx="3" fill="#16A34A" />
          <rect x="24" y="8" width="16" height="5" rx="2" fill="#F59E0B" />
          <rect x="24" y="31" width="16" height="14" rx="3" fill="#F6EEDC" />
        </svg>
      );
    default:
      return null;
  }
}

function GroceryBagBackSvg({ open = false }) {
  return (
    <svg
      viewBox="0 0 220 220"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      aria-hidden="true"
    >
      {/* Lightweight static shadow ellipse instead of animated CSS drop-shadow */}
      <ellipse cx="110" cy="206" rx="68" ry="10" fill="rgba(0,0,0,0.34)" />
      {/* GPU-composited group transform instead of CPU SVG path/rx/ry transitions */}
      <g
        style={{
          transformOrigin: '110px 70px',
          transform: open ? 'scale3d(1.12, 1.18, 1)' : 'scale3d(1, 1, 1)',
          transition: 'transform 420ms cubic-bezier(0.22,1,0.36,1)',
        }}
      >
        <path
          d="M76 70 C76 22 144 22 144 70"
          fill="none"
          stroke="#B45309"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <ellipse cx="110" cy="68" rx="60" ry="14" fill="#0D3B22" />
      </g>
    </svg>
  );
}

function GroceryBagFrontSvg({ open = false }) {
  return (
    <svg
      viewBox="0 0 220 220"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bagGradSmooth" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
      </defs>
      <g
        style={{
          transformOrigin: '110px 204px',
          transform: open ? 'scale3d(1.06, 1.02, 1)' : 'scale3d(1, 1, 1)',
          transition: 'transform 420ms cubic-bezier(0.22,1,0.36,1)',
        }}
      >
        {/* Front green bag body overlaps bottom halves of dropped groceries */}
        <path
          d="M48 70 L172 70 L182 190 C183 198 176 204 168 204 L52 204 C44 204 37 198 38 190 Z"
          fill="url(#bagGradSmooth)"
        />
        <path
          d="M44 66 L176 66 L172 84 L48 84 Z"
          fill="#15803D"
        />
        <path d="M158 84 L172 84 L180 194 C180 199 175 204 168 204 L162 204 Z" fill="#14532D" opacity="0.45" />
        <circle cx="110" cy="142" r="28" fill="#0B1F14" fillOpacity="0.22" />
        <path d="M110 158 C94 150 90 132 108 122 C110 134 110 144 110 158 Z" fill="#F6EEDC" />
        <path d="M110 158 C126 148 130 130 112 126 C111 138 110 148 110 158 Z" fill="#BBF7D0" />
        {/* Front curved orange handle */}
        <path
          d="M76 80 C76 32 144 32 144 80"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="9"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function DeliveryBoxSvg({ sealed = false }) {
  return (
    <svg viewBox="0 0 220 200" className="h-full w-full" aria-hidden="true">
      <ellipse cx="110" cy="186" rx="70" ry="9" fill="rgba(0,0,0,0.34)" />
      <motion.g
        initial={{ rotate: -48 }}
        animate={{ rotate: sealed ? 0 : -48 }}
        transition={{ duration: 0.75, ease: SMOOTH_EASE }}
        style={{ transformOrigin: '44px 74px' }}
      >
        <polygon points="44,74 110,74 98,42 36,52" fill="#D97706" />
      </motion.g>
      <motion.g
        initial={{ rotate: 48 }}
        animate={{ rotate: sealed ? 0 : 48 }}
        transition={{ duration: 0.75, ease: SMOOTH_EASE }}
        style={{ transformOrigin: '176px 74px' }}
      >
        <polygon points="110,74 176,74 184,52 122,42" fill="#B45309" />
      </motion.g>
      <rect x="44" y="74" width="132" height="106" rx="10" fill="#F59E0B" />
      <rect x="134" y="74" width="42" height="106" rx="8" fill="#D97706" opacity="0.55" />
      <motion.rect
        x="100"
        y="74"
        width="20"
        rx="2"
        fill="#22C55E"
        initial={{ height: 18, opacity: 0.35 }}
        animate={{ height: sealed ? 106 : 18, opacity: sealed ? 1 : 0.35 }}
        transition={{ delay: sealed ? 0.25 : 0, duration: 0.55, ease: SMOOTH_EASE }}
      />
      <circle cx="80" cy="134" r="14" fill="#0B1F14" opacity="0.2" />
      <path d="M74 135 L79 140 L87 129" fill="none" stroke="#F6EEDC" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="58" y="158" width="46" height="6" rx="3" fill="#0B1F14" opacity="0.22" />
    </svg>
  );
}

function DeliveryRiderSvg({ className = 'w-16 h-12' }) {
  return (
    <svg viewBox="0 0 96 68" className={className} aria-hidden="true">
      <rect x="8" y="18" width="24" height="22" rx="4" fill="#22C55E" />
      <rect x="12" y="25" width="16" height="3" rx="1.5" fill="#F6EEDC" />
      <circle cx="48" cy="15" r="7" fill="#F6EEDC" />
      <path d="M40 14 C41 6 56 6 56 15 Z" fill="#F59E0B" />
      <path d="M44 23 L54 25 L62 35 L42 36 Z" fill="#22C55E" />
      <path d="M22 46 L68 46 L74 34 L62 34 L54 42 L26 42 Z" fill="#F6EEDC" />
      <circle cx="28" cy="52" r="9" fill="#0B1F14" stroke="#F6EEDC" strokeWidth="3.5" />
      <circle cx="68" cy="52" r="9" fill="#0B1F14" stroke="#F6EEDC" strokeWidth="3.5" />
      <circle cx="28" cy="52" r="2.5" fill="#22C55E" />
      <circle cx="68" cy="52" r="2.5" fill="#F59E0B" />
      <circle cx="77" cy="36" r="3.5" fill="#FDE047" />
    </svg>
  );
}

/* ---------- Main Discrete Smooth Scroll-Story Component ---------- */

export default function ScrollStoryHome() {
  const navigate = useNavigate();
  const stageRef = useRef(null);
  const stageNumRef = useRef(0);
  const lockRef = useRef(false);
  const minLockDoneRef = useRef(true);
  const minLockTimerRef = useRef(null);
  const inertiaTimerRef = useRef(null);
  const touchStartYRef = useRef(null);

  const [stage, setStage] = useState(0); // 0, 1, 2, 3
  stageNumRef.current = stage;
  const [loaded, setLoaded] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [hoveredProduct, setHoveredProduct] = useState(null);

  // Section 2 search state
  const [searchTerm, setSearchTerm] = useState('');

  // Section 3 tracking state
  const [trackingInput, setTrackingInput] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackResult, setTrackResult] = useState(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onMq);

    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });

    const t = setTimeout(() => setLoaded(true), 80);
    return () => {
      mq.removeEventListener('change', onMq);
      window.removeEventListener('resize', onResize);
      clearTimeout(t);
    };
  }, []);

  const triggerLock = useCallback(() => {
    lockRef.current = true;
    minLockDoneRef.current = false;
    clearTimeout(minLockTimerRef.current);
    clearTimeout(inertiaTimerRef.current);

    minLockTimerRef.current = setTimeout(() => {
      minLockDoneRef.current = true;
      // If no wheel inertia arrived recently, release immediately
      if (!inertiaTimerRef.current) {
        lockRef.current = false;
      }
    }, reducedMotion ? 160 : MIN_LOCK_MS);

    // Fallback release if no more wheel events arrive
    inertiaTimerRef.current = setTimeout(() => {
      inertiaTimerRef.current = null;
      if (minLockDoneRef.current) lockRef.current = false;
    }, reducedMotion ? 200 : MIN_LOCK_MS + 80);
  }, [reducedMotion]);

  const extendInertia = useCallback(() => {
    clearTimeout(inertiaTimerRef.current);
    inertiaTimerRef.current = setTimeout(() => {
      inertiaTimerRef.current = null;
      if (minLockDoneRef.current) lockRef.current = false;
    }, INERTIA_GAP_MS);
  }, []);

  const scrollPastStory = useCallback(() => {
    const nextEl = stageRef.current?.nextElementSibling;
    if (nextEl) {
      const top = nextEl.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }, [reducedMotion]);

  const alignStageTop = useCallback(() => {
    if (window.scrollY > 4) {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }, [reducedMotion]);

  const stepForward = useCallback(() => {
    if (lockRef.current) return;
    const cur = stageNumRef.current;
    if (cur < TOTAL_STAGES - 1) {
      alignStageTop();
      triggerLock();
      setStage(cur + 1);
    } else {
      scrollPastStory();
    }
  }, [alignStageTop, triggerLock, scrollPastStory]);

  const stepBackward = useCallback(() => {
    if (lockRef.current) return;
    const cur = stageNumRef.current;
    if (cur > 0) {
      alignStageTop();
      triggerLock();
      setStage(cur - 1);
    }
  }, [alignStageTop, triggerLock]);

  const jumpToStage = useCallback(
    (target) => {
      if (target === stageNumRef.current) return;
      triggerLock();
      setStage(target);
      alignStageTop();
    },
    [triggerLock, alignStageTop]
  );

  // Instant one-scroll = one-section handler (capture phase + inertia tail lock)
  useEffect(() => {
    const isInputTarget = (el) => {
      if (!el || !el.tagName) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
    };

    const isStoryInView = () => {
      const el = stageRef.current;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      // Active whenever the story stage covers the top portion of the viewport
      return rect.top >= -120 && rect.top <= 120 && rect.bottom > window.innerHeight * 0.4;
    };

    const handleWheel = (e) => {
      if (!isStoryInView()) return;
      if (isInputTarget(e.target)) return;
      if (Math.abs(e.deltaY) < 2) return;

      const cur = stageNumRef.current;
      // On Section 4 scrolling down, let natural page scroll flow smoothly into existing Home content
      if (cur === TOTAL_STAGES - 1 && e.deltaY > 0) {
        return;
      }
      // On Section 1 scrolling up, let default behavior run
      if (cur === 0 && e.deltaY < 0) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      if (lockRef.current) {
        extendInertia();
        return;
      }

      if (e.deltaY > 0) stepForward();
      else stepBackward();
    };

    const handleTouchStart = (e) => {
      if (!isStoryInView() || isInputTarget(e.target)) {
        touchStartYRef.current = null;
        return;
      }
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };

    const handleTouchEnd = (e) => {
      if (touchStartYRef.current === null) return;
      const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
      const deltaY = touchStartYRef.current - endY;
      touchStartYRef.current = null;

      if (Math.abs(deltaY) < 36 || lockRef.current) return;
      const cur = stageNumRef.current;
      if (deltaY > 0 && cur < TOTAL_STAGES - 1) {
        stepForward();
      } else if (deltaY < 0 && cur > 0) {
        stepBackward();
      }
    };

    const handleKeyDown = (e) => {
      if (!isStoryInView() || isInputTarget(e.target)) return;
      const cur = stageNumRef.current;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === 'ArrowDown' && cur < TOTAL_STAGES - 1)) {
        e.preventDefault();
        stepForward();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || (e.key === 'ArrowUp' && cur > 0)) {
        e.preventDefault();
        stepBackward();
      }
    };

    document.addEventListener('wheel', handleWheel, { passive: false, capture: true });
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(minLockTimerRef.current);
      clearTimeout(inertiaTimerRef.current);
      document.removeEventListener('wheel', handleWheel, { capture: true });
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchend', handleTouchEnd);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [stepForward, stepBackward, triggerLock, extendInertia]);

  const activeStepIndex = useMemo(() => {
    if (!trackResult || trackResult.status === 'Cancelled') return -1;
    return TIMELINE_STEPS.indexOf(trackResult.status);
  }, [trackResult]);

  const riderPct =
    trackResult && trackResult.status !== 'Cancelled' && activeStepIndex >= 0
      ? (activeStepIndex / (TIMELINE_STEPS.length - 1)) * 100
      : trackResult?.status === 'Cancelled'
      ? 12
      : 56;

  const handleProductNav = (category) => {
    navigate(`/products?category=${encodeURIComponent(category)}`);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (q) {
      navigate(`/products?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/products');
    }
  };

  const handleTrackSubmit = async (e) => {
    e.preventDefault();
    const cleaned = trackingInput.trim().toUpperCase();
    if (!cleaned) {
      setTrackError('Please enter your Tracking ID.');
      setTrackResult(null);
      return;
    }

    try {
      setTrackLoading(true);
      setTrackError('');
      const { data } = await api.get(`/orders/track/${encodeURIComponent(cleaned)}`);
      setTrackResult(data);
    } catch (err) {
      setTrackResult(null);
      if (err.response?.status === 404) {
        setTrackError('Tracking ID not found. Please check and try again.');
      } else {
        setTrackError(
          err.response?.data?.message || 'Unable to check tracking status right now.'
        );
      }
    } finally {
      setTrackLoading(false);
    }
  };

  const formatOrderDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const showBag = stage === 0 || stage === 1 || stage === 3;
  const spreadItems = stage === 1;
  const showFloatingItems = stage === 0 || stage === 1;

  const motionDuration = reducedMotion ? 0.01 : 0.4;
  const stageExitDuration = reducedMotion ? 0.01 : 0.24;

  return (
    <section
      ref={stageRef}
      aria-label="Subash Groceries interactive story"
      className="relative h-[calc(100dvh-6.125rem)] w-full overflow-hidden bg-[#0B1F14] text-[#F6EEDC] md:h-[calc(100dvh-4.25rem)]"
    >
      {/* Static radial-gradient layers crossfaded via opacity only (avoid holding 4 full-screen GPU layers in mobile RAM) */}
      {[
        'radial-gradient(ellipse 62% 52% at 50% 56%, rgba(34,197,94,0.2), transparent 72%), radial-gradient(circle at 12% 16%, rgba(245,158,11,0.1), transparent 40%)',
        'radial-gradient(ellipse 68% 58% at 50% 50%, rgba(34,197,94,0.24), transparent 72%), radial-gradient(circle at 86% 20%, rgba(245,158,11,0.14), transparent 42%)',
        'radial-gradient(ellipse 60% 48% at 50% 48%, rgba(245,158,11,0.16), transparent 70%), radial-gradient(circle at 18% 82%, rgba(34,197,94,0.16), transparent 44%)',
        'radial-gradient(ellipse 65% 52% at 50% 54%, rgba(34,197,94,0.22), transparent 70%), radial-gradient(circle at 50% 15%, rgba(245,158,11,0.12), transparent 44%)',
      ].map((bg, idx) => (
        <div
          key={idx}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500 ease-out"
          style={{
            background: bg,
            opacity: stage === idx ? 1 : 0,
          }}
        />
      ))}

      {/* Subtle dot grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: 'radial-gradient(rgba(246,238,220,0.35) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Right step dot rail */}
      <div className="absolute right-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-3 sm:right-5 sm:flex">
        {STAGE_LABELS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => jumpToStage(idx)}
            aria-label={`Go to ${label}`}
            title={label}
            className={`h-2.5 w-2.5 rounded-full border transition-all duration-300 ${
              stage === idx
                ? 'scale-125 border-[#22C55E] bg-[#22C55E] shadow-[0_0_12px_rgba(34,197,94,0.85)]'
                : 'border-[#F6EEDC]/40 bg-transparent hover:border-[#F59E0B]'
            }`}
          />
        ))}
      </div>

      {/* =======================================================
          SHARED CENTER VISUAL: Grocery Bag + 5 Clickable Items
      ======================================================== */}
      <motion.div
        animate={{
          opacity: showBag ? 1 : 0,
          scale:
            stage === 3
              ? isMobile ? 0.68 : 0.84
              : stage === 2
              ? 0.75
              : stage === 1 && isMobile
              ? 0.88
              : stage === 0 && isMobile
              ? 0.78
              : 1,
          y:
            stage === 0
              ? isMobile ? -26 : 52
              : stage === 1
              ? isMobile ? -18 : 26
              : stage === 3
              ? isMobile ? 4 : 18
              : 32,
        }}
        transition={{ duration: reducedMotion ? 0.01 : 0.48, ease: SMOOTH_EASE }}
        className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
      >
        <motion.div
          animate={
            loaded && stage === 0 && !reducedMotion
              ? { scaleY: [1, 0.94, 1.03, 1], scaleX: [1, 1.04, 0.98, 1] }
              : { scaleY: 1, scaleX: 1 }
          }
          transition={{ duration: 0.55, delay: 1.05, ease: 'easeOut' }}
          className="relative flex items-center justify-center"
          style={{
            width: isMobile ? 168 : 220,
            height: isMobile ? 168 : 220,
            transformOrigin: 'center bottom',
          }}
        >
          {/* Layer 1: Bag back rim & back handle */}
          <GroceryBagBackSvg open={stage === 1} />

          {/* Layer 2: Pure naked inline SVG groceries falling INTO the bag (NO glass card!) */}
          <div className="pointer-events-none absolute inset-0 z-10">
            {PRODUCTS.map((item) => {
              const bagTarget = isMobile ? item.bagMobile : item.bagDesktop;
              const spreadTarget = isMobile ? item.spreadMobile : item.spreadDesktop;
              const fallStartY = reducedMotion ? bagTarget.y : -270;

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => handleProductNav(item.category)}
                  onMouseEnter={() => setHoveredProduct(item)}
                  onMouseLeave={() => setHoveredProduct((cur) => (cur?.id === item.id ? null : cur))}
                  onFocus={() => setHoveredProduct(item)}
                  onBlur={() => setHoveredProduct((cur) => (cur?.id === item.id ? null : cur))}
                  aria-label={`${item.name} — ${item.category}`}
                  tabIndex={showFloatingItems ? 0 : -1}
                  initial={{
                    opacity: 0,
                    x: item.startX,
                    y: fallStartY,
                    rotate: item.startX > 0 ? 22 : -22,
                    scale: 0.85,
                  }}
                  animate={{
                    opacity: loaded && showFloatingItems ? 1 : 0,
                    x: spreadItems ? spreadTarget.x : loaded ? bagTarget.x : item.startX,
                    y: spreadItems ? spreadTarget.y : loaded ? bagTarget.y : fallStartY,
                    rotate: spreadItems ? spreadTarget.r : loaded ? bagTarget.r : 0,
                    scale: showFloatingItems ? (spreadItems ? 1.15 : 1) : 0.6,
                  }}
                  whileHover={{ scale: spreadItems ? 1.3 : 1.18, y: (spreadItems ? spreadTarget.y : bagTarget.y) - 10 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{
                    duration: reducedMotion ? 0.01 : stage === 0 ? 0.78 : 0.68,
                    delay: !loaded || (stage === 0 && !spreadItems) ? (reducedMotion ? 0 : item.dropDelay) : 0,
                    ease: stage === 0 ? [0.22, 1.28, 0.36, 1] : SMOOTH_EASE,
                  }}
                  style={{ pointerEvents: showFloatingItems ? 'auto' : 'none' }}
                  className="group absolute left-1/2 top-1/2 -ml-6 -mt-6 flex h-12 w-12 cursor-pointer items-center justify-center bg-transparent p-0 will-change-transform focus:outline-none sm:-ml-8 sm:-mt-8 sm:h-16 sm:w-16"
                >
                  <GrocerySvg
                    id={item.id}
                    className="h-12 w-12 transition-transform duration-150 group-focus-visible:ring-2 group-focus-visible:ring-[#F59E0B] sm:h-16 sm:w-16"
                  />
                  <span
                    className={`pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#22C55E]/60 bg-[#0B1F14]/95 px-2.5 py-1 font-jost text-[10px] font-semibold uppercase tracking-wider text-[#F6EEDC] shadow-lg transition-opacity duration-150 ${
                      hoveredProduct?.id === item.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {item.label}
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Layer 3: Bag front green body overlaps lower half so groceries sit genuinely INSIDE */}
          <GroceryBagFrontSvg open={stage === 1} />
        </motion.div>
      </motion.div>

      {/* =======================================================
          ACTIVE STAGE CONTENT (Simultaneous GPU Crossfade + Slide — zero blank beat)
      ======================================================== */}
      <AnimatePresence initial={false}>
        {/* SECTION 1 — GROCERIES INTO THE BAG (with Search Bar moved from Section 2) */}
        {stage === 0 && (
          <motion.div
            key="stage-0"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, transition: { duration: stageExitDuration, ease: SMOOTH_EASE } }}
            transition={{ duration: motionDuration, ease: SMOOTH_EASE }}
            className="absolute inset-0 z-10 mx-auto flex max-w-7xl flex-col justify-between px-4 pb-[9.5rem] pt-3 sm:px-8 sm:pt-10 md:pb-20 lg:px-12"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 font-jost text-[10px] font-semibold uppercase tracking-[0.2em] text-[#22C55E] sm:text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                Section 1 — Fresh Groceries
              </span>
              <span className="hidden font-jost text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F6EEDC]/55 md:inline">
                Tap any floating item to browse
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between py-1 md:my-auto md:grid md:flex-none md:grid-cols-12 md:items-center md:gap-4">
              <div className="relative z-30 md:col-span-4">
                <h1 className="font-castoro text-[1.35rem] leading-[1.1] text-[#F6EEDC] sm:text-4xl lg:text-[2.75rem]">
                  Groceries, packed one item at a time.
                </h1>
                {/* Story Search Bar (placed in Section 1) */}
                <form
                  onSubmit={handleSearchSubmit}
                  className="mt-2.5 flex max-w-sm items-center gap-1.5 rounded-full border border-[#F6EEDC]/30 bg-[#102b1c] p-1 shadow-[0_8px_22px_rgba(0,0,0,0.4)] focus-within:border-[#22C55E] sm:mt-4 sm:gap-2 sm:p-1.5"
                >
                  <Search className="ml-2.5 h-3.5 w-3.5 shrink-0 text-[#22C55E] sm:ml-3 sm:h-4 sm:w-4" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search vegetables, fruits, dairy..."
                    aria-label="Search groceries"
                    className="min-h-[32px] min-w-0 flex-1 bg-transparent text-xs text-[#F6EEDC] outline-none placeholder:text-[#F6EEDC]/55 sm:min-h-[38px] sm:text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[32px] shrink-0 cursor-pointer rounded-full bg-[#F59E0B] px-3.5 font-jost text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0B1F14] transition hover:bg-[#fbbf24] sm:min-h-[38px] sm:px-5 sm:text-[11px]"
                  >
                    Search
                  </button>
                </form>
                <p className="mt-1.5 font-jost text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F59E0B] md:hidden">
                  {hoveredProduct ? hoveredProduct.label : 'Tap any item above the bag'}
                </p>
              </div>

              <div className="min-h-[120px] max-h-[240px] flex-1 md:col-span-4 md:h-auto md:max-h-none md:min-h-0" />

              <div className="relative z-30 md:col-span-4 md:text-right">
                <h2 className="font-castoro text-lg leading-tight text-[#22C55E] sm:text-3xl">
                  Fresh to your door.
                </h2>
                <p className="mt-1 text-[11px] leading-snug text-[#F6EEDC]/80 sm:mt-1.5 sm:text-sm sm:leading-relaxed md:ml-auto md:max-w-xs">
                  Vegetables, fruits, dairy, bakery and daily essentials — picked fresh, packed
                  carefully and delivered fast.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/products')}
                  className="mt-2.5 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full bg-[#22C55E] px-5 py-2 font-jost text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0B1F14] shadow-[0_10px_28px_rgba(34,197,94,0.35)] transition hover:bg-[#16a34a] hover:text-white sm:mt-3.5 sm:min-h-[44px] sm:px-6 sm:text-xs"
                >
                  Order Now <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              </div>
            </div>

            <span className="hidden font-jost text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F6EEDC]/60 md:inline">
              {hoveredProduct ? hoveredProduct.label : 'Tomato · Carrot · Banana · Milk · Bread'}
            </span>
          </motion.div>
        )}

        {/* SECTION 2 — CATEGORIES WITH LEADER LINES & SEARCH */}
        {stage === 1 && (
          <motion.div
            key="stage-1"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -14, transition: { duration: stageExitDuration, ease: SMOOTH_EASE } }}
            transition={{ duration: motionDuration, ease: SMOOTH_EASE }}
            className="absolute inset-0 z-10 mx-auto flex max-w-7xl flex-col justify-between px-3 pb-36 pt-4 sm:px-8 sm:pt-10 md:pb-20 lg:px-12"
          >
            <div className="text-center">
              <span className="font-jost text-[11px] font-semibold uppercase tracking-[0.22em] text-[#22C55E] sm:text-xs">
                Section 2 — Shop by Category
              </span>
              <h2 className="mt-1 font-castoro text-2xl leading-tight text-[#F6EEDC] sm:text-4xl lg:text-5xl">
                Everything your home needs.
              </h2>
            </div>

            {/* Animated SVG Leader Lines (desktop/tablet only so mobile never collides) */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
            >
              {LEADER_LABELS.map((lbl) => (
                <g key={lbl.id}>
                  <motion.line
                    x1={lbl.line.x1}
                    y1={lbl.line.y1}
                    x2={lbl.line.x2}
                    y2={lbl.line.y2}
                    stroke="#22C55E"
                    strokeWidth="0.3"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 0.78 }}
                    transition={{
                      duration: reducedMotion ? 0.01 : 0.62,
                      delay: reducedMotion ? 0 : lbl.delay,
                      ease: SMOOTH_EASE,
                    }}
                  />
                  <motion.circle
                    cx={lbl.line.x2}
                    cy={lbl.line.y2}
                    r="0.75"
                    fill="#F59E0B"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                      duration: 0.3,
                      delay: reducedMotion ? 0 : lbl.delay + 0.35,
                    }}
                  />
                </g>
              ))}
            </svg>

            {/* Desktop/Tablet Floating Leader Labels */}
            {LEADER_LABELS.map((lbl) => (
              <motion.button
                key={lbl.id}
                type="button"
                onClick={() => handleProductNav(lbl.category)}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0.01 : 0.5,
                  delay: reducedMotion ? 0 : lbl.delay,
                  ease: SMOOTH_EASE,
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.96 }}
                className={`absolute z-30 hidden min-h-[42px] cursor-pointer rounded-full border border-[#22C55E]/50 bg-[#0B1F14] px-4 py-2 font-jost text-xs font-semibold uppercase tracking-[0.14em] text-[#F6EEDC] transition-colors hover:border-[#F59E0B] hover:bg-[#133322] hover:text-[#F59E0B] md:block ${lbl.desktopPos}`}
              >
                {lbl.text}
              </motion.button>
            ))}

            {/* Bottom Controls: Clean 2x2 Category Grid on Mobile + Category List on Desktop */}
            <div className="relative z-30 mx-auto w-full max-w-xl text-center">
              <div className="grid grid-cols-2 gap-2.5 md:hidden">
                {LEADER_LABELS.map((lbl) => (
                  <button
                    key={lbl.id}
                    type="button"
                    onClick={() => handleProductNav(lbl.category)}
                    className="min-h-[40px] cursor-pointer rounded-full border border-[#22C55E]/55 bg-[#0B1F14] px-3 py-2 font-jost text-[10px] font-semibold uppercase tracking-[0.12em] text-[#F6EEDC] transition-colors active:scale-95 active:border-[#F59E0B] active:bg-[#133322]"
                  >
                    {lbl.text}
                  </button>
                ))}
              </div>
              <p className="hidden font-jost text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F6EEDC]/60 md:block">
                {DB_CATEGORIES.join(' · ')}
              </p>
            </div>
          </motion.div>
        )}

        {/* SECTION 3 — TRACK DELIVERY */}
        {stage === 2 && (
          <motion.div
            key="stage-2"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, transition: { duration: stageExitDuration, ease: SMOOTH_EASE } }}
            transition={{ duration: motionDuration, ease: SMOOTH_EASE }}
            className="absolute inset-0 z-30 mx-auto flex max-w-4xl flex-col overflow-y-auto px-4 pb-40 pt-4 sm:px-8 sm:pt-8 md:pb-24"
          >
            <div className="my-auto w-full">
            <div className="text-center">
              <span className="font-jost text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F59E0B] sm:text-xs">
                Section 3 — Order to Doorstep
              </span>
              <h2 className="mt-1 font-castoro text-2xl leading-tight text-[#F6EEDC] sm:text-4xl lg:text-5xl">
                Packed fresh. Delivered fast.
              </h2>
            </div>

            <div className="mt-4 flex flex-col items-center gap-3 sm:mt-6 sm:flex-row sm:items-center sm:gap-6">
              <div className="h-24 w-24 shrink-0 sm:h-32 sm:w-32">
                <DeliveryBoxSvg sealed={stage === 2} />
              </div>

              <div className="w-full flex-1">
                <div className="relative h-14 w-full border-b-2 border-dashed border-[#22C55E]/45">
                  {/* GPU translateX track: width = container - rider width (64px) so x% lands accurately at 0..100% */}
                  <motion.div
                    initial={false}
                    animate={{ x: `${clamp(riderPct, 0, 100)}%` }}
                    transition={{ duration: reducedMotion ? 0.01 : 0.65, ease: SMOOTH_EASE }}
                    className="absolute inset-y-0 left-0 w-[calc(100%-4rem)] will-change-transform"
                  >
                    <div className="absolute bottom-0.5 left-0">
                      <DeliveryRiderSvg className="h-12 w-16" />
                    </div>
                  </motion.div>
                </div>

                <div className="mt-3 flex items-start justify-between gap-1">
                  {TIMELINE_STEPS.map((step, idx) => {
                    const isCancelled = trackResult?.status === 'Cancelled';
                    const completed = !isCancelled && activeStepIndex >= 0 && idx < activeStepIndex;
                    const current = !isCancelled && activeStepIndex === idx;
                    return (
                      <div key={step} className="flex flex-1 flex-col items-center text-center">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold transition-colors sm:h-7 sm:w-7 ${
                            completed
                              ? 'border-[#22C55E] bg-[#22C55E] text-[#0B1F14]'
                              : current
                              ? 'animate-pulse border-[#F59E0B] bg-[#F59E0B] text-[#0B1F14] shadow-[0_0_16px_rgba(245,158,11,0.85)]'
                              : 'border-[#F6EEDC]/30 bg-[#0B1F14] text-[#F6EEDC]/45'
                          }`}
                        >
                          {completed ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : idx + 1}
                        </span>
                        <span
                          className={`mt-1.5 font-jost text-[8px] font-semibold uppercase leading-tight tracking-normal sm:text-[10px] sm:tracking-wide ${
                            completed
                              ? 'text-[#22C55E]'
                              : current
                              ? 'text-[#F59E0B]'
                              : 'text-[#F6EEDC]/45'
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <form
              onSubmit={handleTrackSubmit}
              className="mx-auto mt-5 flex w-full max-w-xl flex-col gap-2 sm:flex-row sm:items-center sm:rounded-full sm:border sm:border-[#F6EEDC]/30 sm:bg-[#102b1c] sm:p-1.5 sm:shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
            >
              <input
                type="text"
                value={trackingInput}
                onChange={(e) => {
                  setTrackingInput(e.target.value);
                  if (trackError) setTrackError('');
                }}
                placeholder="Enter your Tracking ID, e.g. SG1001"
                aria-label="Tracking ID"
                className="min-h-[44px] flex-1 rounded-full border border-[#F6EEDC]/30 bg-[#102b1c] px-4 text-sm text-[#F6EEDC] outline-none placeholder:text-[#F6EEDC]/50 focus:border-[#22C55E] sm:min-h-[46px] sm:border-0 sm:bg-transparent"
              />
              <button
                type="submit"
                disabled={trackLoading}
                className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#22C55E] px-7 font-jost text-xs font-semibold uppercase tracking-[0.18em] text-[#0B1F14] transition hover:bg-[#16a34a] hover:text-white disabled:opacity-60"
              >
                {trackLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Checking
                  </>
                ) : (
                  'Track'
                )}
              </button>
            </form>

            {trackError && (
              <div
                role="alert"
                className="mx-auto mt-3 flex max-w-xl items-center justify-center gap-2 rounded-2xl border border-red-400/50 bg-red-950/70 px-4 py-2.5 text-center text-xs font-semibold text-red-200 sm:text-sm"
              >
                <XCircle className="h-4 w-4 shrink-0 text-red-400" />
                {trackError}
              </div>
            )}

            {trackResult && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: SMOOTH_EASE }}
                className={`mx-auto mt-4 w-full max-w-xl rounded-2xl border p-4 ${
                  trackResult.status === 'Cancelled'
                    ? 'border-red-400/60 bg-red-950/85'
                    : 'border-[#22C55E]/40 bg-[#102b1c]/95'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F6EEDC]/15 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-jost text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F6EEDC]/65">
                      ID:
                    </span>
                    <span className="font-mono text-sm font-bold text-[#F6EEDC]">
                      {trackResult.trackingId}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-jost text-[11px] font-semibold uppercase tracking-wider ${
                      trackResult.status === 'Cancelled'
                        ? 'bg-red-500/25 text-red-200 ring-1 ring-red-400/50'
                        : 'bg-[#22C55E]/20 text-[#22C55E] ring-1 ring-[#22C55E]/40'
                    }`}
                  >
                    {trackResult.status === 'Cancelled' ? (
                      <XCircle className="h-3.5 w-3.5" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" />
                    )}
                    {trackResult.status}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                  <div>
                    <p className="font-jost text-[10px] font-semibold uppercase tracking-wider text-[#F6EEDC]/50">
                      Order Date
                    </p>
                    <p className="mt-0.5 font-semibold text-[#F6EEDC]">
                      {formatOrderDate(trackResult.createdAt)}
                    </p>
                  </div>
                  <div>
                    <p className="font-jost text-[10px] font-semibold uppercase tracking-wider text-[#F6EEDC]/50">
                      Items
                    </p>
                    <p className="mt-0.5 font-semibold text-[#F6EEDC]">
                      {trackResult.itemsCount} item{trackResult.itemsCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div>
                    <p className="font-jost text-[10px] font-semibold uppercase tracking-wider text-[#F6EEDC]/50">
                      Total Amount
                    </p>
                    <p className="mt-0.5 font-semibold text-[#22C55E]">
                      Rs.{Number(trackResult.totalAmount || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
            </div>
          </motion.div>
        )}

        {/* SECTION 4 — FINAL LINE-UP */}
        {stage === 3 && (
          <motion.div
            key="stage-3"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, transition: { duration: stageExitDuration, ease: SMOOTH_EASE } }}
            transition={{ duration: motionDuration, ease: SMOOTH_EASE }}
            className="absolute inset-0 z-20 mx-auto flex max-w-6xl flex-col items-center justify-between px-3 pb-[9rem] pt-4 text-center sm:px-8 sm:pt-10 md:pb-20"
          >
            <div>
              <h2 className="font-castoro text-2xl leading-tight text-[#F6EEDC] sm:text-4xl lg:text-5xl">
                A basket for every home.
              </h2>
              <p className="mt-1 font-castoro text-base italic text-[#F59E0B] sm:text-xl">
                The daily essentials menu.
              </p>
            </div>

            <div className="my-auto grid w-full grid-cols-3 items-center gap-2 sm:gap-4 md:grid-cols-7">
              {FINAL_TILES.slice(0, 3).map((tile, i) => (
                <motion.button
                  key={tile.category}
                  type="button"
                  onClick={() => handleProductNav(tile.category)}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.34, delay: reducedMotion ? 0 : 0.04 + i * 0.035, ease: SMOOTH_EASE }}
                  whileHover={{ y: -4, scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  className="flex min-h-[74px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-[#F6EEDC]/20 bg-[#102b1c] p-2 transition-colors hover:border-[#22C55E] hover:bg-[#143925] sm:min-h-[112px] sm:gap-1.5 sm:p-4"
                >
                  <TileIcon icon={tile.icon} />
                  <span className="font-jost text-[9px] font-semibold uppercase tracking-[0.1em] text-[#F6EEDC] sm:text-[11px] sm:tracking-[0.14em]">
                    {tile.label}
                  </span>
                </motion.button>
              ))}

              <div className="col-span-3 h-28 md:col-span-1 md:h-40" />

              {FINAL_TILES.slice(3, 6).map((tile, i) => (
                <motion.button
                  key={tile.category}
                  type="button"
                  onClick={() => handleProductNav(tile.category)}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.34, delay: reducedMotion ? 0 : 0.1 + i * 0.035, ease: SMOOTH_EASE }}
                  whileHover={{ y: -4, scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  className="flex min-h-[74px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-[#F6EEDC]/20 bg-[#102b1c] p-2 transition-colors hover:border-[#22C55E] hover:bg-[#143925] sm:min-h-[112px] sm:gap-1.5 sm:p-4"
                >
                  <TileIcon icon={tile.icon} />
                  <span className="font-jost text-[9px] font-semibold uppercase tracking-[0.1em] text-[#F6EEDC] sm:text-[11px] sm:tracking-[0.14em]">
                    {tile.label}
                  </span>
                </motion.button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => navigate('/products')}
              className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full bg-[#F59E0B] px-7 py-3 font-jost text-xs font-semibold uppercase tracking-[0.18em] text-[#0B1F14] shadow-[0_12px_32px_rgba(245,158,11,0.32)] transition hover:bg-[#fbbf24]"
            >
              See All Products <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =======================================================
          BOTTOM NAVIGATION BAR: Backward / Step Counter / Forward
      ======================================================== */}
      <div className="absolute inset-x-0 bottom-[5.25rem] z-40 mx-auto flex w-fit max-w-[calc(100vw-1rem)] items-center gap-1.5 rounded-full border-2 border-[#22C55E]/40 bg-[#07160e] px-2 py-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.6)] sm:gap-2 sm:px-2.5 md:bottom-5 md:gap-3 md:bg-[#07160e]/95 md:backdrop-blur-sm">
        <button
          type="button"
          onClick={stepBackward}
          disabled={stage === 0}
          aria-label="Previous section"
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-[#F6EEDC]/45 bg-[#163d27] px-3 font-jost text-xs font-semibold uppercase tracking-[0.12em] text-[#F6EEDC] transition hover:border-[#22C55E] hover:bg-[#1f5235] disabled:cursor-not-allowed disabled:border-[#F6EEDC]/15 disabled:bg-[#0d2417] disabled:text-[#F6EEDC]/40 sm:h-10 sm:px-4 sm:tracking-[0.14em]"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2.6} />
          <span className="hidden sm:inline">Back</span>
        </button>

        <div className="flex items-center gap-2 px-1.5 sm:px-2">
          <span className="font-jost text-xs font-semibold tracking-[0.14em] text-[#F6EEDC]">
            0{stage + 1}
            <span className="text-[#F6EEDC]/55"> / 0{TOTAL_STAGES}</span>
          </span>
          <span className="hidden font-jost text-[10px] font-semibold uppercase tracking-[0.16em] text-[#22C55E] sm:inline">
            {STAGE_LABELS[stage]}
          </span>
        </div>

        <button
          type="button"
          onClick={stepForward}
          aria-label={stage < TOTAL_STAGES - 1 ? 'Next section' : 'Explore store below'}
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full bg-[#22C55E] px-3.5 font-jost text-xs font-semibold uppercase tracking-[0.12em] text-[#0B1F14] shadow-[0_6px_20px_rgba(34,197,94,0.4)] transition hover:bg-[#16a34a] hover:text-white sm:h-10 sm:px-4 sm:tracking-[0.14em]"
        >
          <span>{stage < TOTAL_STAGES - 1 ? 'Next' : 'Shop Below'}</span>
          <ChevronRight className="h-4 w-4" strokeWidth={2.6} />
        </button>
      </div>
    </section>
  );
}
