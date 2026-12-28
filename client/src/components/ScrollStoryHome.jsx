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
const MIN_LOCK_MS = 380;
const INERTIA_GAP_MS = 120;
const SMOOTH_EASE = [0.16, 1, 0.3, 1];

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
    id: 'rice',
    name: 'Rice Bag',
    category: '/dal-rice-atta',
    label: 'Rice Bag — Dal, Rice & Atta',
    dropDelay: 0.12,
    startX: -12,
    bagDesktop: { x: -38, y: -62, r: -8 },
    bagMobile: { x: -29, y: -48, r: -8 },
    spreadDesktop: { x: -205, y: 12, r: -6 },
    spreadMobile: { x: -104, y: 4, r: -5 },
  },
  {
    id: 'masala',
    name: 'Masala Pack',
    category: '/masala-spices',
    label: 'Masala — Spices',
    dropDelay: 0.32,
    startX: 16,
    bagDesktop: { x: 40, y: -56, r: 9 },
    bagMobile: { x: 31, y: -43, r: 9 },
    spreadDesktop: { x: 205, y: 12, r: 8 },
    spreadMobile: { x: 104, y: 4, r: 6 },
  },
  {
    id: 'dal',
    name: 'Dal Bowl',
    category: '/dal-rice-atta',
    label: 'Dal & Pulses',
    dropDelay: 0.52,
    startX: -8,
    bagDesktop: { x: -18, y: -82, r: -14 },
    bagMobile: { x: -14, y: -64, r: -14 },
    spreadDesktop: { x: -122, y: -158, r: 12 },
    spreadMobile: { x: -46, y: -116, r: 10 },
  },
  {
    id: 'turmeric',
    name: 'Spice Jar',
    category: '/masala-spices',
    label: 'Turmeric & Spices',
    dropDelay: 0.72,
    startX: 10,
    bagDesktop: { x: 22, y: -80, r: 15 },
    bagMobile: { x: 17, y: -62, r: 15 },
    spreadDesktop: { x: 180, y: -130, r: 12 },
    spreadMobile: { x: 96, y: -96, r: 8 },
  },
  {
    id: 'atta',
    name: 'Atta Bag',
    category: '/dal-rice-atta',
    label: 'Atta — Grains & Flour',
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
    id: 'grains',
    text: 'DAL, RICE & ATTA',
    category: '/dal-rice-atta',
    desktopPos: 'left-[4%] top-[24%]',
    mobilePos: 'left-2 top-[24%]',
    line: { x1: 22, y1: 27, x2: 38, y2: 37 },
    delay: 0.14,
  },
  {
    id: 'masala',
    text: 'MASALA & SPICES',
    category: '/masala-spices',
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
  { label: 'DAL & RICE', category: '/dal-rice-atta', icon: 'rice' },
  { label: 'MASALA', category: '/masala-spices', icon: 'masala' },
  { label: 'DAIRY', category: 'Dairy', icon: 'dairy' },
  { label: 'BAKERY', category: 'Bakery', icon: 'bakery' },
  { label: 'SNACKS', category: 'Snacks', icon: 'snacks' },
  { label: 'HOUSEHOLD', category: 'Household', icon: 'household' },
];

const FOUNDERS = [
  { name: 'Subash', image: '/founders/founder-subash.webp' },
  { name: 'Thukka Muthu', image: '/founders/founder-thukka-muthu.webp' },
];

const clamp = (val, min = 0, max = 1) => Math.max(min, Math.min(max, val));

/* ---------- Inline SVG Grocery Illustrations (Masala, Spices, Rice Bag, Dal & Atta) ---------- */

function GrocerySvg({ id, className = 'w-10 h-10' }) {
  switch (id) {
    case 'rice':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="58" rx="18" ry="3.5" fill="rgba(18,53,36,0.14)" />
          {/* Tied sack top */}
          <path d="M24 14 L21 7 C26 9 30 9 32 7 C34 9 38 9 43 7 L40 14 Z" fill="#D9C39E" />
          <rect x="23" y="13" width="18" height="4" rx="2" fill="#B45309" />
          {/* Cream burlap rice sack body */}
          <path
            d="M22 17 C14 23 11 38 14 52 C15 55 18 57 22 57 L42 57 C46 57 49 55 50 52 C53 38 50 23 42 17 Z"
            fill="#F5E6C8"
            stroke="#C9AE7E"
            strokeWidth="1.5"
          />
          <rect x="13" y="31" width="38" height="13" rx="3" fill="#16A34A" />
          <text
            x="32"
            y="40.5"
            textAnchor="middle"
            fontSize="9"
            fontWeight="800"
            fontFamily="Jost, sans-serif"
            fill="#FFFFFF"
            letterSpacing="0.8"
          >
            RICE
          </text>
          <path d="M25 25 Q32 22 39 25" fill="none" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="29" cy="49" r="1.4" fill="#B45309" opacity="0.65" />
          <circle cx="35" cy="50" r="1.4" fill="#B45309" opacity="0.65" />
        </svg>
      );
    case 'masala':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="58" rx="16" ry="3.5" fill="rgba(18,53,36,0.14)" />
          {/* Vibrant red & gold masala spice pouch */}
          <path d="M16 10 L48 10 L45 55 L19 55 Z" fill="#DC2626" />
          <rect x="15" y="9" width="34" height="6" rx="2" fill="#F59E0B" />
          <rect x="18" y="51" width="28" height="5" rx="2" fill="#991B1B" />
          {/* Golden inner badge */}
          <rect x="21" y="21" width="22" height="22" rx="5" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.5" />
          {/* Chilli silhouette inside badge */}
          <path d="M36 27 C37 33 32 38 25 38 C29 36 32 32 33 27 Z" fill="#DC2626" />
          <path d="M34 27 C35 24 37 23 39 23" fill="none" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" />
          <rect x="21" y="45" width="22" height="3.5" rx="1.5" fill="#FACC15" />
        </svg>
      );
    case 'dal':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="57" rx="17" ry="3.5" fill="rgba(18,53,36,0.14)" />
          {/* Mound of golden yellow dal */}
          <path d="M12 31 C16 16 48 16 52 31 Z" fill="#F59E0B" />
          <path d="M18 28 C21 20 43 20 46 28 Z" fill="#FACC15" />
          <circle cx="24" cy="25" r="2" fill="#FEF08A" />
          <circle cx="32" cy="23" r="2.2" fill="#FEF08A" />
          <circle cx="40" cy="26" r="1.9" fill="#D97706" />
          <circle cx="29" cy="28" r="1.8" fill="#B45309" opacity="0.6" />
          <circle cx="36" cy="28" r="1.7" fill="#B45309" opacity="0.6" />
          {/* Warm terracotta bowl */}
          <path d="M10 31 L54 31 C52 47 43 55 32 55 C21 55 12 47 10 31 Z" fill="#B45309" />
          <rect x="10" y="30" width="44" height="4.5" rx="2.2" fill="#D97706" />
          <path d="M19 41 Q32 45 45 41" fill="none" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
    case 'turmeric':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="58" rx="15" ry="3.5" fill="rgba(18,53,36,0.14)" />
          {/* Lid */}
          <rect x="21" y="9" width="22" height="8" rx="3" fill="#92400E" />
          <rect x="23" y="10" width="18" height="2.5" rx="1.2" fill="#D97706" opacity="0.65" />
          {/* Clear glass spice jar */}
          <rect x="17" y="17" width="30" height="39" rx="8" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.5" />
          {/* Golden turmeric powder fill */}
          <path d="M18.5 26 C24 23 40 23 45.5 26 L45.5 48 C45.5 52 42 54.5 38 54.5 L26 54.5 C22 54.5 18.5 52 18.5 48 Z" fill="#EAB308" />
          <rect x="18.5" y="34" width="27" height="12" rx="2" fill="#FFFFFF" />
          <rect x="22" y="38" width="20" height="2.2" rx="1" fill="#B45309" />
          <rect x="25" y="42" width="14" height="1.8" rx="0.9" fill="#16A34A" />
          {/* Glass shine */}
          <rect x="21" y="21" width="3" height="11" rx="1.5" fill="#FFFFFF" opacity="0.7" />
        </svg>
      );
    case 'atta':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="58" rx="17" ry="3.5" fill="rgba(18,53,36,0.14)" />
          {/* Kraft atta flour bag */}
          <path d="M18 11 L46 11 L49 54 C49 56 47 57 44 57 L20 57 C17 57 15 56 15 54 Z" fill="#D97706" />
          <path d="M18 11 L46 11 L45 17 L19 17 Z" fill="#92400E" />
          {/* Cream front panel */}
          <rect x="19" y="22" width="26" height="25" rx="4" fill="#FFF8E7" />
          {/* Wheat stalk icon */}
          <path d="M32 43 L32 27" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="28.5" cy="31" rx="3" ry="1.8" fill="#F59E0B" transform="rotate(-35 28.5 31)" />
          <ellipse cx="35.5" cy="31" rx="3" ry="1.8" fill="#F59E0B" transform="rotate(35 35.5 31)" />
          <ellipse cx="28.5" cy="37" rx="3" ry="1.8" fill="#F59E0B" transform="rotate(-35 28.5 37)" />
          <ellipse cx="35.5" cy="37" rx="3" ry="1.8" fill="#F59E0B" transform="rotate(35 35.5 37)" />
          <rect x="17" y="49" width="30" height="4.5" rx="2" fill="#16A34A" />
        </svg>
      );
    case 'dairy':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="58" rx="15" ry="3.5" fill="rgba(18,53,36,0.14)" />
          <path d="M18 22 L25 10 L39 10 L46 22 Z" fill="#38BDF8" />
          <rect x="18" y="22" width="28" height="33" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="18.75" y="34" width="26.5" height="14" fill="#BAE6FD" />
          <path d="M32 36 C32 36 37 41 37 44 C37 47 27 47 27 44 C27 41 32 36 32 36 Z" fill="#0284C7" />
          <rect x="26" y="7" width="12" height="4" rx="2" fill="#0284C7" />
        </svg>
      );
    case 'bakery':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="55" rx="19" ry="3.5" fill="rgba(18,53,36,0.14)" />
          <rect x="12" y="24" width="40" height="27" rx="8" fill="#D97706" />
          <ellipse cx="22" cy="24" rx="10" ry="8" fill="#F59E0B" />
          <ellipse cx="42" cy="24" rx="10" ry="8" fill="#F59E0B" />
          <ellipse cx="32" cy="22" rx="12" ry="9" fill="#FBBF24" />
          <rect x="19" y="31" width="26" height="15" rx="5" fill="#FEF3C7" />
        </svg>
      );
    default:
      return null;
  }
}

function TileIcon({ icon }) {
  switch (icon) {
    case 'rice':
      return <GrocerySvg id="rice" className="h-9 w-9 sm:h-10 sm:w-10" />;
    case 'masala':
      return <GrocerySvg id="masala" className="h-9 w-9 sm:h-10 sm:w-10" />;
    case 'dairy':
      return <GrocerySvg id="dairy" className="h-9 w-9 sm:h-10 sm:w-10" />;
    case 'bakery':
      return <GrocerySvg id="bakery" className="h-9 w-9 sm:h-10 sm:w-10" />;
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
      {/* Soft natural ground shadow under the bag */}
      <ellipse cx="110" cy="206" rx="70" ry="10" fill="rgba(18,53,36,0.16)" />
      <ellipse cx="110" cy="206" rx="52" ry="5.5" fill="rgba(18,53,36,0.12)" />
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
        <ellipse cx="110" cy="68" rx="60" ry="14" fill="#14532D" />
      </g>
    </svg>
  );
}

function GroceryBagFrontSvg({ open = false }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      aria-hidden="true"
      style={{
        transformOrigin: '50% 92.7%',
        transform: open ? 'scale3d(1.06, 1.02, 1)' : 'scale3d(1, 1, 1)',
        transition: 'transform 420ms cubic-bezier(0.22,1,0.36,1)',
      }}
    >
      <svg viewBox="0 0 220 220" className="h-full w-full">
        <defs>
          <linearGradient id="bagGradSmooth" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
        </defs>
        {/* Front green bag body overlaps bottom halves of dropped groceries */}
        <path
          d="M48 70 L172 70 L182 190 C183 198 176 204 168 204 L52 204 C44 204 37 198 38 190 Z"
          fill="url(#bagGradSmooth)"
        />
        <path d="M44 66 L176 66 L172 84 L48 84 Z" fill="#15803D" />
        <path d="M158 84 L172 84 L180 194 C180 199 175 204 168 204 L162 204 Z" fill="#14532D" opacity="0.32" />
        {/* Front curved orange handle */}
        <path
          d="M76 80 C76 32 144 32 144 80"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="9"
          strokeLinecap="round"
        />
      </svg>

      {/* Real HTML rounded-square logo badge rendered reliably across all browsers (face, crown & text clearly visible) */}
      <div
        className="absolute left-1/2 flex h-[44%] w-[44%] -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-[22%] bg-white p-0.5 shadow-[0_8px_20px_rgba(18,53,36,0.28)] ring-[3px] ring-[#F59E0B]"
        style={{ top: '65%' }}
      >
        <img
          src="/logo-full.png?v=2"
          alt="Subash Groceries Shop logo"
          className="h-full w-full object-contain"
          decoding="async"
        />
      </div>
    </div>
  );
}

function DeliveryBoxSvg({ sealed = false }) {
  return (
    <svg viewBox="0 0 220 200" className="h-full w-full" aria-hidden="true">
      <ellipse cx="110" cy="186" rx="70" ry="9" fill="rgba(18,53,36,0.16)" />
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
      <rect x="134" y="74" width="42" height="106" rx="8" fill="#D97706" opacity="0.5" />
      <motion.rect
        x="100"
        y="74"
        width="20"
        rx="2"
        fill="#16A34A"
        initial={{ height: 18, opacity: 0.4 }}
        animate={{ height: sealed ? 106 : 18, opacity: sealed ? 1 : 0.4 }}
        transition={{ delay: sealed ? 0.25 : 0, duration: 0.55, ease: SMOOTH_EASE }}
      />
      <circle cx="80" cy="134" r="14" fill="#123524" opacity="0.18" />
      <path d="M74 135 L79 140 L87 129" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="58" y="158" width="46" height="6" rx="3" fill="#123524" opacity="0.16" />
    </svg>
  );
}

function DeliveryRiderSvg({ className = 'w-16 h-12' }) {
  return (
    <svg viewBox="0 0 96 68" className={className} aria-hidden="true">
      <rect x="8" y="18" width="24" height="22" rx="4" fill="#16A34A" />
      <rect x="12" y="25" width="16" height="3" rx="1.5" fill="#FFFFFF" />
      <circle cx="48" cy="15" r="7" fill="#355846" />
      <path d="M40 14 C41 6 56 6 56 15 Z" fill="#F59E0B" />
      <path d="M44 23 L54 25 L62 35 L42 36 Z" fill="#16A34A" />
      <path d="M22 46 L68 46 L74 34 L62 34 L54 42 L26 42 Z" fill="#355846" />
      <circle cx="28" cy="52" r="9" fill="#123524" stroke="#EFFFF3" strokeWidth="3.5" />
      <circle cx="68" cy="52" r="9" fill="#123524" stroke="#EFFFF3" strokeWidth="3.5" />
      <circle cx="28" cy="52" r="2.5" fill="#22C55E" />
      <circle cx="68" cy="52" r="2.5" fill="#F59E0B" />
      <circle cx="77" cy="36" r="3.5" fill="#F59E0B" />
    </svg>
  );
}

/* ---------- Main Discrete Smooth Scroll-Story Component ---------- */

export default function ScrollStoryHome() {
  const navigate = useNavigate();
  const stageRef = useRef(null);
  const mobileSlotRef = useRef(null);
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
  const [mobileBagOffset, setMobileBagOffset] = useState({ y: -38, scale: 0.64 });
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

  // Measure the exact open slot between the search hint and "Fresh to your door." on mobile
  // so the bag + floating items never cover text on any phone height or browser toolbar layout
  useEffect(() => {
    if (!isMobile || stage !== 0) return undefined;
    const measure = () => {
      const stageEl = stageRef.current;
      const slotEl = mobileSlotRef.current;
      if (!stageEl || !slotEl) return;
      const sRect = stageEl.getBoundingClientRect();
      const slotRect = slotEl.getBoundingClientRect();
      if (!sRect.height || !slotRect.height) return;
      // Bag (168px) + items peeking above (~40px) ≈ 208px visual height
      const fittedScale = clamp((slotRect.height - 6) / 208, 0.48, 0.78);
      // Place slightly higher in the open slot so there is clear space above "Fresh to your door."
      const visualCenterY = slotRect.top + slotRect.height / 2 - 16 * fittedScale;
      const stageCenterY = sRect.top + sRect.height / 2;
      setMobileBagOffset({
        y: Math.round(visualCenterY - stageCenterY),
        scale: Number(fittedScale.toFixed(2)),
      });
    };
    measure();
    const raf = requestAnimationFrame(measure);
    const t = window.setTimeout(measure, 180);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [isMobile, stage]);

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

    const isDesktopScrollDevice = () => {
      if (typeof window === 'undefined') return false;
      return (
        window.matchMedia('(min-width: 768px)').matches &&
        window.matchMedia('(hover: hover) and (pointer: fine)').matches
      );
    };

    const handleWheel = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        return;
      }
      // Laptop / desktop only: on mobile screens, only the Back/Next buttons change sections
      if (!isDesktopScrollDevice()) return;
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
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(minLockTimerRef.current);
      clearTimeout(inertiaTimerRef.current);
      document.removeEventListener('wheel', handleWheel, { capture: true });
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

  const handleProductNav = (target) => {
    if (String(target || '').startsWith('/')) {
      navigate(target);
      return;
    }
    navigate(`/products?category=${encodeURIComponent(target)}`);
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

  const motionDuration = reducedMotion ? 0.01 : 0.36;
  const stageExitDuration = reducedMotion ? 0.01 : 0.2;

  return (
    <section
      ref={stageRef}
      aria-label="Subash Groceries interactive story"
      style={{ transform: 'translateZ(0)' }}
      className="relative h-[calc(100dvh-6.5rem)] w-full touch-pan-y overflow-hidden bg-gradient-to-br from-[#F7FDF3] to-[#EAF7E3] text-[#123524] md:h-[calc(100dvh-7.5rem)]"
    >
      {/* Lightweight 2-layer morning glow (cuts mobile fill-rate vs 4 stacked full-screen gradients) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 10% 14%, rgba(34,197,94,0.14), transparent 46%), radial-gradient(circle at 90% 14%, rgba(245,158,11,0.14), transparent 44%), radial-gradient(circle at 82% 88%, rgba(255,248,231,0.92), transparent 52%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500 ease-out"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 50%, rgba(255,248,231,0.88), transparent 74%)',
          opacity: stage === 1 || stage === 2 ? 1 : 0,
        }}
      />

      {/* Subtle very light green dotted pattern */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(22,163,74,0.15) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          transform: 'translateZ(0)',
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
            className={`h-2.5 w-2.5 rounded-full border transition-transform duration-200 ${
              stage === idx
                ? 'scale-125 border-[#16A34A] bg-[#16A34A] shadow-[0_2px_8px_rgba(22,163,74,0.28)]'
                : 'border-[#16A34A]/35 bg-[#EFFFF3] hover:border-[#F59E0B]'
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
              ? mobileBagOffset.scale
              : 1,
          y:
            stage === 0
              ? isMobile ? mobileBagOffset.y : 68
              : stage === 1
              ? isMobile ? -18 : 26
              : stage === 3
              ? isMobile ? 4 : 18
              : 32,
        }}
        transition={{ duration: reducedMotion ? 0.01 : 0.42, ease: SMOOTH_EASE }}
        style={{ backfaceVisibility: 'hidden', willChange: 'transform, opacity' }}
        className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
      >
        <div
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
                    duration: reducedMotion ? 0.01 : stage === 0 ? 0.56 : 0.46,
                    delay:
                      !loaded || (stage === 0 && !spreadItems)
                        ? reducedMotion
                          ? 0
                          : isMobile
                          ? item.dropDelay * 0.5
                          : item.dropDelay * 0.7
                        : 0,
                    ease: SMOOTH_EASE,
                  }}
                  style={{
                    pointerEvents: showFloatingItems ? 'auto' : 'none',
                    backfaceVisibility: 'hidden',
                  }}
                  className="group absolute left-1/2 top-1/2 -ml-6 -mt-6 flex h-12 w-12 cursor-pointer items-center justify-center bg-transparent p-0 will-change-transform focus:outline-none sm:-ml-8 sm:-mt-8 sm:h-16 sm:w-16"
                >
                  <GrocerySvg
                    id={item.id}
                    className="h-12 w-12 transition-transform duration-150 group-focus-visible:ring-2 group-focus-visible:ring-[#F59E0B] sm:h-16 sm:w-16"
                  />
                  <span
                    className={`pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#16A34A]/25 bg-white/95 px-2.5 py-1 font-jost text-[10px] font-semibold uppercase tracking-wider text-[#123524] shadow-[0_6px_16px_rgba(18,53,36,0.14)] transition-opacity duration-150 ${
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
        </div>
      </motion.div>

      {/* =======================================================
          ACTIVE STAGE CONTENT (Simultaneous GPU Crossfade + Slide — zero blank beat)
      ======================================================== */}
      <AnimatePresence initial={false}>
        {/* SECTION 1 — GROCERIES INTO THE BAG (with Search Bar moved from Section 2) */}
        {stage === 0 && (
          <motion.div
            key="stage-0"
            initial={{ opacity: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reducedMotion ? 0 : -10, transition: { duration: stageExitDuration, ease: SMOOTH_EASE } }}
            transition={{ duration: motionDuration, ease: SMOOTH_EASE }}
            style={{ backfaceVisibility: 'hidden', willChange: 'transform, opacity' }}
            className="absolute inset-0 z-10 mx-auto flex max-w-7xl flex-col justify-between px-4 pb-[9rem] pt-2 sm:px-8 sm:pt-4 md:pb-20 lg:px-12"
          >
            <div className="relative z-30 flex items-start justify-between gap-2 md:grid md:grid-cols-3 md:items-start">
              <div className="flex flex-col gap-1 pt-0.5 md:pt-1">
                <span className="inline-flex items-center gap-1.5 font-jost text-[10px] font-semibold uppercase tracking-[0.16em] text-[#16A34A] sm:text-xs sm:tracking-[0.2em]">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F59E0B]" />
                  <span>Section 1 — Fresh Groceries</span>
                </span>
                <span className="font-jost text-[9px] font-semibold uppercase tracking-[0.16em] text-[#D97706] md:hidden">
                  Founders
                </span>
              </div>

              {/* Founders Portraits: Subash & Thukka Muthu */}
              <div className="flex shrink-0 items-start justify-center gap-2 sm:gap-3.5 md:gap-4">
                {FOUNDERS.map((founder, idx) => (
                  <motion.figure
                    key={founder.name}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -10, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: reducedMotion ? 0.01 : 0.48,
                      delay: reducedMotion ? 0 : 0.06 + idx * 0.08,
                      ease: SMOOTH_EASE,
                    }}
                    className="flex flex-col items-center"
                  >
                    <div className="h-[64px] w-[64px] overflow-hidden rounded-xl bg-white shadow-[0_8px_20px_rgba(18,53,36,0.14)] ring-2 ring-[#F59E0B]/80 sm:h-[88px] sm:w-[88px] sm:rounded-2xl lg:h-[118px] lg:w-[118px]">
                      <img
                        src={founder.image}
                        alt={`${founder.name} — Founder of Subash Groceries Shop`}
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <figcaption className="mt-1 rounded-full bg-gradient-to-r from-[#123524] to-[#16A34A] px-2.5 py-0.5 font-jost text-[8px] font-bold uppercase tracking-[0.12em] text-[#FDE68A] shadow-sm ring-1 ring-[#F59E0B]/70 sm:text-[9px] lg:text-[10px]">
                      Founder
                    </figcaption>
                  </motion.figure>
                ))}
              </div>

              <span className="hidden pt-1 text-right font-jost text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6B7F72] md:block">
                Tap any floating item to browse
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between py-1 md:my-auto md:grid md:flex-none md:grid-cols-12 md:items-center md:gap-4">
              <div className="relative z-30 md:col-span-4">
                <h2 className="font-castoro text-[1.25rem] leading-[1.1] text-[#123524] sm:text-4xl lg:text-[2.75rem]">
                  Groceries, packed one item at a time.
                </h2>
                {/* Story Search Bar (placed in Section 1) */}
                <form
                  onSubmit={handleSearchSubmit}
                  className="mt-1.5 flex max-w-sm items-center gap-1.5 rounded-full border border-[#16A34A]/[0.18] bg-white p-1 shadow-[0_8px_24px_rgba(18,53,36,0.08)] focus-within:border-[#16A34A] focus-within:ring-2 focus-within:ring-[#16A34A]/20 sm:mt-4 sm:gap-2 sm:p-1.5"
                >
                  <Search className="ml-2.5 h-3.5 w-3.5 shrink-0 text-[#16A34A] sm:ml-3 sm:h-4 sm:w-4" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search dal, rice, masala, dairy..."
                    aria-label="Search groceries"
                    className="min-h-[30px] min-w-0 flex-1 bg-transparent text-xs text-[#123524] outline-none placeholder:text-[#8A9A90] sm:min-h-[38px] sm:text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[30px] shrink-0 cursor-pointer rounded-full bg-[#F59E0B] px-3.5 font-jost text-[10px] font-semibold uppercase tracking-[0.14em] text-white shadow-[0_4px_12px_rgba(245,158,11,0.28)] transition hover:bg-[#D97706] sm:min-h-[38px] sm:px-5 sm:text-[11px]"
                  >
                    Search
                  </button>
                </form>
                <p className="mt-1 font-jost text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D97706] md:hidden">
                  {hoveredProduct ? hoveredProduct.label : 'Tap any item above the bag'}
                </p>
              </div>

              <div
                ref={mobileSlotRef}
                className="min-h-[116px] flex-1 md:col-span-4 md:h-auto md:min-h-0"
              />

              <div className="relative z-30 md:col-span-4 md:text-right">
                <h2 className="font-castoro text-[1.15rem] leading-tight text-[#16A34A] sm:text-3xl">
                  Fresh to your door.
                </h2>
                <p className="mt-0.5 text-[11px] leading-snug text-[#355846] sm:mt-1.5 sm:text-sm sm:leading-relaxed md:ml-auto md:max-w-xs">
                  Dal, rice, atta, masala, spices, dairy, bakery and daily essentials — packed
                  carefully and delivered fast.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/products')}
                  className="mt-2 inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2 font-jost text-[11px] font-semibold uppercase tracking-[0.16em] text-white shadow-[0_10px_24px_rgba(22,163,74,0.28)] transition hover:from-[#16A34A] hover:to-[#15803D] sm:mt-3.5 sm:min-h-[44px] sm:px-6 sm:text-xs"
                >
                  Order Now <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              </div>
            </div>

            <span className="hidden font-jost text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6B7F72] md:inline">
              {hoveredProduct ? hoveredProduct.label : 'Tomato · Carrot · Banana · Milk · Bread'}
            </span>
          </motion.div>
        )}

        {/* SECTION 2 — CATEGORIES WITH LEADER LINES & SEARCH */}
        {stage === 1 && (
          <motion.div
            key="stage-1"
            initial={{ opacity: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reducedMotion ? 0 : -10, transition: { duration: stageExitDuration, ease: SMOOTH_EASE } }}
            transition={{ duration: motionDuration, ease: SMOOTH_EASE }}
            style={{ backfaceVisibility: 'hidden', willChange: 'transform, opacity' }}
            className="absolute inset-0 z-10 mx-auto flex max-w-7xl flex-col justify-between px-3 pb-36 pt-4 sm:px-8 sm:pt-10 md:pb-20 lg:px-12"
          >
            <div className="text-center">
              <span className="font-jost text-[11px] font-semibold uppercase tracking-[0.22em] text-[#16A34A] sm:text-xs">
                Section 2 — Shop by Category
              </span>
              <h2 className="mt-1 font-castoro text-2xl leading-tight text-[#123524] sm:text-4xl lg:text-5xl">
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
                    stroke="#16A34A"
                    strokeWidth="0.3"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 0.45 }}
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
                className={`absolute z-30 hidden min-h-[42px] cursor-pointer rounded-full border border-[#16A34A]/[0.22] bg-white/[0.86] px-4 py-2 font-jost text-xs font-semibold uppercase tracking-[0.14em] text-[#123524] shadow-[0_6px_18px_rgba(18,53,36,0.08)] transition-colors hover:border-[#F59E0B] hover:bg-[#FFF8E7] hover:text-[#123524] md:block ${lbl.desktopPos}`}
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
                    className="min-h-[40px] cursor-pointer rounded-full border border-[#16A34A]/[0.22] bg-white/[0.88] px-3 py-2 font-jost text-[10px] font-semibold uppercase tracking-[0.12em] text-[#123524] shadow-[0_4px_14px_rgba(18,53,36,0.08)] transition-colors active:scale-95 active:border-[#F59E0B] active:bg-[#FFF8E7]"
                  >
                    {lbl.text}
                  </button>
                ))}
              </div>
              <p className="hidden font-jost text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B7F72] md:block">
                {DB_CATEGORIES.join(' · ')}
              </p>
            </div>
          </motion.div>
        )}

        {/* SECTION 3 — TRACK DELIVERY */}
        {stage === 2 && (
          <motion.div
            key="stage-2"
            initial={{ opacity: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reducedMotion ? 0 : -10, transition: { duration: stageExitDuration, ease: SMOOTH_EASE } }}
            transition={{ duration: motionDuration, ease: SMOOTH_EASE }}
            style={{ backfaceVisibility: 'hidden', willChange: 'transform, opacity' }}
            className="absolute inset-0 z-30 mx-auto flex max-w-4xl flex-col overflow-y-auto px-4 pb-40 pt-4 sm:px-8 sm:pt-8 md:pb-24"
          >
            <div className="my-auto w-full">
            <div className="text-center">
              <span className="font-jost text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D97706] sm:text-xs">
                Section 3 — Order to Doorstep
              </span>
              <h2 className="mt-1 font-castoro text-2xl leading-tight text-[#123524] sm:text-4xl lg:text-5xl">
                Packed fresh. Delivered fast.
              </h2>
            </div>

            <div className="mt-4 flex flex-col items-center gap-3 sm:mt-6 sm:flex-row sm:items-center sm:gap-6">
              <div className="h-24 w-24 shrink-0 sm:h-32 sm:w-32">
                <DeliveryBoxSvg sealed={stage === 2} />
              </div>

              <div className="w-full flex-1">
                <div className="relative h-14 w-full border-b-2 border-dashed border-[#16A34A]/40">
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
                              ? 'border-[#16A34A] bg-[#16A34A] text-white'
                              : current
                              ? 'border-[#F59E0B] bg-[#F59E0B] text-white shadow-[0_6px_16px_rgba(245,158,11,0.3)] ring-4 ring-[#F59E0B]/20'
                              : 'border-[#16A34A]/25 bg-[#EFFFF3] text-[#6B7F72]'
                          }`}
                        >
                          {completed ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : idx + 1}
                        </span>
                        <span
                          className={`mt-1.5 font-jost text-[8px] font-semibold uppercase leading-tight tracking-normal sm:text-[10px] sm:tracking-wide ${
                            completed
                              ? 'text-[#15803D]'
                              : current
                              ? 'text-[#D97706]'
                              : 'text-[#6B7F72]'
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
              className="mx-auto mt-5 flex w-full max-w-xl flex-col gap-2 sm:flex-row sm:items-center sm:rounded-full sm:border sm:border-[#16A34A]/[0.22] sm:bg-white sm:p-1.5 sm:shadow-[0_8px_24px_rgba(18,53,36,0.08)] sm:focus-within:border-[#16A34A] sm:focus-within:ring-2 sm:focus-within:ring-[#16A34A]/20"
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
                className="min-h-[44px] flex-1 rounded-full border border-[#16A34A]/[0.22] bg-white px-4 text-sm text-[#123524] shadow-[0_4px_14px_rgba(18,53,36,0.06)] outline-none placeholder:text-[#8A9A90] focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/20 sm:min-h-[46px] sm:border-0 sm:bg-transparent sm:shadow-none sm:focus:ring-0"
              />
              <button
                type="submit"
                disabled={trackLoading}
                className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#16A34A] px-7 font-jost text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-[0_8px_20px_rgba(22,163,74,0.24)] transition hover:bg-[#15803D] disabled:opacity-60"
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
                className="mx-auto mt-3 flex max-w-xl items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-center text-xs font-semibold text-red-700 shadow-sm sm:text-sm"
              >
                <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                {trackError}
              </div>
            )}

            {trackResult && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: SMOOTH_EASE }}
                className={`mx-auto mt-4 w-full max-w-xl rounded-2xl border p-4 shadow-[0_10px_28px_rgba(18,53,36,0.08)] ${
                  trackResult.status === 'Cancelled'
                    ? 'border-red-200 bg-red-50/95'
                    : 'border-[#16A34A]/[0.22] bg-white/[0.88]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#16A34A]/15 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-jost text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B7F72]">
                      ID:
                    </span>
                    <span className="font-mono text-sm font-bold text-[#123524]">
                      {trackResult.trackingId}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-jost text-[11px] font-semibold uppercase tracking-wider ${
                      trackResult.status === 'Cancelled'
                        ? 'bg-red-100 text-red-700 ring-1 ring-red-200'
                        : 'bg-[#EFFFF3] text-[#15803D] ring-1 ring-[#16A34A]/25'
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
                    <p className="font-jost text-[10px] font-semibold uppercase tracking-wider text-[#6B7F72]">
                      Order Date
                    </p>
                    <p className="mt-0.5 font-semibold text-[#355846]">
                      {formatOrderDate(trackResult.createdAt)}
                    </p>
                  </div>
                  <div>
                    <p className="font-jost text-[10px] font-semibold uppercase tracking-wider text-[#6B7F72]">
                      Items
                    </p>
                    <p className="mt-0.5 font-semibold text-[#355846]">
                      {trackResult.itemsCount} item{trackResult.itemsCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div>
                    <p className="font-jost text-[10px] font-semibold uppercase tracking-wider text-[#6B7F72]">
                      Total Amount
                    </p>
                    <p className="mt-0.5 font-semibold text-[#16A34A]">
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
            initial={{ opacity: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reducedMotion ? 0 : -10, transition: { duration: stageExitDuration, ease: SMOOTH_EASE } }}
            transition={{ duration: motionDuration, ease: SMOOTH_EASE }}
            style={{ backfaceVisibility: 'hidden', willChange: 'transform, opacity' }}
            className="absolute inset-0 z-20 mx-auto flex max-w-6xl flex-col items-center justify-between px-3 pb-[9rem] pt-4 text-center sm:px-8 sm:pt-10 md:pb-20"
          >
            <div>
              <h2 className="font-castoro text-2xl leading-tight text-[#123524] sm:text-4xl lg:text-5xl">
                A basket for every home.
              </h2>
              <p className="mt-1 font-castoro text-base italic text-[#D97706] sm:text-xl">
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
                  className="flex min-h-[74px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-[#16A34A]/[0.18] bg-gradient-to-br from-white/95 to-[#FFF8E7]/85 p-2 shadow-[0_8px_22px_rgba(18,53,36,0.08)] transition-colors hover:border-[#F59E0B]/60 hover:from-[#EFFFF3] hover:to-white sm:min-h-[112px] sm:gap-1.5 sm:p-4"
                >
                  <TileIcon icon={tile.icon} />
                  <span className="font-jost text-[9px] font-semibold uppercase tracking-[0.1em] text-[#123524] sm:text-[11px] sm:tracking-[0.14em]">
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
                  className="flex min-h-[74px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-[#16A34A]/[0.18] bg-gradient-to-br from-white/95 to-[#FFF8E7]/85 p-2 shadow-[0_8px_22px_rgba(18,53,36,0.08)] transition-colors hover:border-[#F59E0B]/60 hover:from-[#EFFFF3] hover:to-white sm:min-h-[112px] sm:gap-1.5 sm:p-4"
                >
                  <TileIcon icon={tile.icon} />
                  <span className="font-jost text-[9px] font-semibold uppercase tracking-[0.1em] text-[#123524] sm:text-[11px] sm:tracking-[0.14em]">
                    {tile.label}
                  </span>
                </motion.button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => navigate('/products')}
              className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full bg-[#F59E0B] px-7 py-3 font-jost text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-[0_10px_24px_rgba(245,158,11,0.28)] transition hover:bg-[#D97706]"
            >
              See All Products <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =======================================================
          BOTTOM NAVIGATION BAR: Backward / Step Counter / Forward
      ======================================================== */}
      <div className="absolute inset-x-0 bottom-[5.25rem] z-40 mx-auto flex w-fit max-w-[calc(100vw-1rem)] items-center gap-1.5 rounded-full border border-[#16A34A]/25 bg-white/[0.94] px-2 py-1.5 shadow-[0_10px_28px_rgba(18,53,36,0.12)] sm:gap-2 sm:px-2.5 md:bottom-5 md:gap-3">
        <button
          type="button"
          onClick={stepBackward}
          disabled={stage === 0}
          aria-label="Previous section"
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-[#16A34A]/25 bg-white px-3 font-jost text-xs font-semibold uppercase tracking-[0.12em] text-[#123524] transition-[transform,background-color,border-color] duration-150 hover:border-[#16A34A]/50 hover:bg-[#EFFFF3] active:scale-95 disabled:cursor-not-allowed disabled:border-[#16A34A]/15 disabled:bg-[#F7FDF3] disabled:text-[#6B7F72]/60 sm:h-10 sm:px-4 sm:tracking-[0.14em]"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2.6} />
          <span className="hidden sm:inline">Back</span>
        </button>

        <div className="flex items-center gap-2 px-1.5 sm:px-2">
          <span className="font-jost text-xs font-semibold tracking-[0.14em] text-[#123524]">
            0{stage + 1}
            <span className="text-[#6B7F72]"> / 0{TOTAL_STAGES}</span>
          </span>
          <span className="hidden font-jost text-[10px] font-semibold uppercase tracking-[0.16em] text-[#16A34A] sm:inline">
            {STAGE_LABELS[stage]}
          </span>
        </div>

        <button
          type="button"
          onClick={stepForward}
          aria-label={stage < TOTAL_STAGES - 1 ? 'Next section' : 'Explore store below'}
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full bg-[#16A34A] px-3.5 font-jost text-xs font-semibold uppercase tracking-[0.12em] text-white shadow-[0_6px_16px_rgba(22,163,74,0.24)] transition-[transform,background-color] duration-150 hover:bg-[#15803D] active:scale-95 sm:h-10 sm:px-4 sm:tracking-[0.14em]"
        >
          <span>{stage < TOTAL_STAGES - 1 ? 'Next' : 'Shop Below'}</span>
          <ChevronRight className="h-4 w-4" strokeWidth={2.6} />
        </button>
      </div>
    </section>
  );
}
