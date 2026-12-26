import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, ArrowRight, Eye, EyeOff } from 'lucide-react';
import BackButton from '../common/BackButton';

/* ---------- Layered 3D Inline SVG Grocery Illustrations ---------- */

function Grocery3DSvg({ type, className = 'w-full h-full' }) {
  switch (type) {
    case 'tomato':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="tomBody" cx="34%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#ff8a80" />
              <stop offset="35%" stopColor="#ef4444" />
              <stop offset="82%" stopColor="#b91c1c" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </radialGradient>
            <radialGradient id="tomSpec" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="tomLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>
          </defs>
          <ellipse cx="48" cy="84" rx="26" ry="6" fill="rgba(15,23,42,0.16)" />
          <path d="M48 25 C22 25 14 43 17 59 C20 75 34 83 48 83 C62 83 76 75 79 59 C82 43 74 25 48 25 Z" fill="url(#tomBody)" />
          <ellipse cx="34" cy="40" rx="11" ry="8" transform="rotate(-24 34 40)" fill="url(#tomSpec)" />
          <ellipse cx="28" cy="52" rx="3.5" ry="2.2" transform="rotate(-15 28 52)" fill="#fff" opacity="0.55" />
          <path d="M48 28 C41 18 29 19 25 27 C34 25 40 27 48 31 C56 27 62 25 71 27 C67 19 55 18 48 28 Z" fill="url(#tomLeaf)" />
          <path d="M48 27 C45 14 46 10 51 9" stroke="#15803d" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <path d="M48 29 C38 22 36 33 41 37" stroke="#14532d" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.5" />
        </svg>
      );

    case 'carrot':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="carBody" x1="20%" y1="15%" x2="80%" y2="90%">
              <stop offset="0%" stopColor="#fdba74" />
              <stop offset="35%" stopColor="#f97316" />
              <stop offset="85%" stopColor="#c2410c" />
              <stop offset="100%" stopColor="#7c2d12" />
            </linearGradient>
            <linearGradient id="carTop" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="60%" stopColor="#16a34a" />
              <stop offset="100%" stopColor="#14532d" />
            </linearGradient>
          </defs>
          <ellipse cx="48" cy="86" rx="22" ry="5" fill="rgba(15,23,42,0.14)" />
          <path d="M58 26 C60 11 72 8 68 23 C79 14 84 26 67 30 Z" fill="url(#carTop)" />
          <path d="M55 26 C46 10 38 14 47 26 C35 19 32 30 48 31 Z" fill="url(#carTop)" />
          <path d="M62 29 C69 36 32 79 20 82 C13 83 14 72 20 62 C30 44 53 21 62 29 Z" fill="url(#carBody)" />
          <path d="M54 34 C44 45 31 61 24 72" stroke="#ffedd5" strokeWidth="4" strokeLinecap="round" opacity="0.5" fill="none" />
          <path d="M46 42 L53 47 M37 54 L44 58 M29 66 L35 69" stroke="#9a3412" strokeWidth="2.8" strokeLinecap="round" opacity="0.6" />
        </svg>
      );

    case 'banana':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="banMain" x1="15%" y1="15%" x2="85%" y2="85%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#a16207" />
            </linearGradient>
            <linearGradient id="banBack" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#854d0e" />
            </linearGradient>
          </defs>
          <ellipse cx="48" cy="83" rx="28" ry="5.5" fill="rgba(15,23,42,0.14)" />
          <path d="M26 20 C19 51 44 77 77 70 C59 68 38 52 35 20 Z" fill="url(#banBack)" />
          <path d="M33 17 C29 46 50 69 80 61 C63 59 45 45 41 17 Z" fill="url(#banMain)" />
          <path d="M38 24 C38 43 52 57 68 58" stroke="#fef9c3" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" fill="none" />
          <rect x="26" y="12" width="16" height="8" rx="4" transform="rotate(-14 34 16)" fill="#713f12" />
          <ellipse cx="78" cy="61" rx="3.5" ry="2.2" transform="rotate(-15 78 61)" fill="#422006" />
        </svg>
      );

    case 'milk':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="milkFront" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e2e8f0" />
            </linearGradient>
            <linearGradient id="milkSide" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
            <linearGradient id="milkTop" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <ellipse cx="49" cy="86" rx="26" ry="5.5" fill="rgba(15,23,42,0.16)" />
          {/* Side face for true 3D depth */}
          <polygon points="56,31 74,25 74,77 56,84" fill="url(#milkSide)" />
          {/* Front face */}
          <polygon points="22,31 56,31 56,84 22,84" fill="url(#milkFront)" />
          {/* Roof flap */}
          <polygon points="22,31 32,14 66,14 56,31" fill="url(#milkTop)" />
          <polygon points="56,31 66,14 74,25" fill="#0369a1" />
          {/* Blue label band */}
          <polygon points="22,52 56,52 56,69 22,69" fill="#bae6fd" />
          <polygon points="56,52 74,46 74,62 56,69" fill="#38bdf8" opacity="0.65" />
          <path d="M39 54 C39 54 46 61 46 65 C46 69 32 69 32 65 C32 61 39 54 39 54 Z" fill="#0284c7" />
          {/* Cap */}
          <rect x="40" y="9" width="16" height="6" rx="3" fill="#0369a1" />
          <rect x="40" y="8" width="16" height="4" rx="2" fill="#38bdf8" />
          {/* Gloss edge */}
          <line x1="25" y1="34" x2="25" y2="80" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
        </svg>
      );

    case 'bread':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="breadCrust" x1="15%" y1="10%" x2="85%" y2="95%">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="48%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <linearGradient id="breadInner" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
          </defs>
          <ellipse cx="48" cy="79" rx="32" ry="6" fill="rgba(15,23,42,0.16)" />
          <path d="M18 40 C12 24 30 16 48 16 C68 16 84 24 80 41 L77 69 C76 74 71 76 66 76 L32 76 C26 76 21 73 20 68 Z" fill="url(#breadCrust)" />
          {/* Front cut slice face */}
          <path d="M14 44 C8 30 22 23 34 23 C46 23 58 30 53 44 L51 70 C51 74 47 76 43 76 L24 76 C19 76 16 74 16 70 Z" fill="url(#breadInner)" stroke="#b45309" strokeWidth="3.5" />
          {/* Top score marks */}
          <path d="M52 24 L62 32 M64 30 L72 38" stroke="#fef3c7" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
          <ellipse cx="28" cy="40" rx="2.2" ry="2.2" fill="#d97706" opacity="0.35" />
          <ellipse cx="38" cy="54" rx="2.8" ry="2.2" fill="#d97706" opacity="0.3" />
          <ellipse cx="26" cy="60" rx="2" ry="1.8" fill="#d97706" opacity="0.28" />
        </svg>
      );

    case 'leaf':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="leafGrad" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#bbf7d0" />
              <stop offset="35%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#14532d" />
            </linearGradient>
          </defs>
          <ellipse cx="48" cy="83" rx="20" ry="4.5" fill="rgba(21,128,61,0.16)" />
          <path d="M22 76 C18 36 42 12 78 16 C82 54 58 80 22 76 Z" fill="url(#leafGrad)" />
          <path d="M22 76 C40 54 58 34 74 20" stroke="#dcfce7" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.9" />
          <path d="M39 56 L36 40 M49 46 L46 31 M44 50 L60 49 M55 39 L67 38" stroke="#dcfce7" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
        </svg>
      );

    case 'bag':
    default:
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="bagFront" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="55%" stopColor="#16a34a" />
              <stop offset="100%" stopColor="#14532d" />
            </linearGradient>
            <linearGradient id="bagSide" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#15803d" />
              <stop offset="100%" stopColor="#052e16" />
            </linearGradient>
          </defs>
          <ellipse cx="49" cy="86" rx="30" ry="6" fill="rgba(15,23,42,0.18)" />
          {/* Back handle */}
          <path d="M38 30 C38 14 58 14 58 30" stroke="#166534" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          {/* Side gusset */}
          <polygon points="62,28 77,33 74,79 62,84" fill="url(#bagSide)" />
          {/* Main front body */}
          <polygon points="20,28 62,28 62,84 22,84" fill="url(#bagFront)" />
          {/* Front handle */}
          <path d="M32 32 C32 16 52 16 52 32" stroke="#dcfce7" strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* Orange leaf emblem */}
          <circle cx="42" cy="57" r="11" fill="rgba(255,255,255,0.22)" />
          <path d="M36 62 C36 53 42 49 48 51 C48 58 43 63 36 62 Z" fill="#f97316" />
          {/* Top rim highlight */}
          <line x1="21" y1="29" x2="61" y2="29" stroke="#bbf7d0" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
}

/* ---------- 7 Floating 3D Grocery Items (Far / Mid / Near Depths) ---------- */
const FLOATING_ITEMS = [
  {
    id: 'tomato',
    type: 'tomato',
    depth: 32,
    floatDur: '5.1s',
    floatDelay: '-0.8s',
    rotate: '-10deg',
    className:
      'left-[2%] top-[10%] h-14 w-14 opacity-50 sm:left-[6%] sm:top-[16%] sm:h-20 sm:w-20 sm:opacity-95 lg:left-[12%] lg:h-24 lg:w-24 drop-shadow-[0_18px_28px_rgba(185,28,28,0.28)]',
  },
  {
    id: 'milk',
    type: 'milk',
    depth: 10,
    floatDur: '7.8s',
    floatDelay: '-2.1s',
    rotate: '11deg',
    className:
      'right-[3%] top-[9%] h-12 w-12 opacity-40 blur-[1.2px] sm:right-[7%] sm:top-[14%] sm:h-16 sm:w-16 sm:opacity-75 sm:blur-[1.6px] lg:right-[15%] lg:h-20 lg:w-20 drop-shadow-[0_14px_20px_rgba(2,132,199,0.2)]',
  },
  {
    id: 'carrot',
    type: 'carrot',
    depth: 22,
    floatDur: '6.2s',
    floatDelay: '-3.4s',
    rotate: '-16deg',
    className:
      'left-[3%] bottom-[16%] h-14 w-14 opacity-45 sm:left-[8%] sm:bottom-[14%] sm:h-20 sm:w-20 sm:opacity-90 lg:left-[16%] lg:bottom-[16%] lg:h-24 lg:w-24 drop-shadow-[0_16px_26px_rgba(234,88,12,0.26)]',
  },
  {
    id: 'banana',
    type: 'banana',
    depth: 20,
    floatDur: '6.6s',
    floatDelay: '-1.3s',
    rotate: '14deg',
    className:
      'right-[2%] top-[44%] h-12 w-12 opacity-40 sm:right-[5%] sm:top-[42%] sm:h-20 sm:w-20 sm:opacity-90 lg:right-[11%] lg:h-24 lg:w-24 drop-shadow-[0_14px_24px_rgba(202,138,4,0.26)]',
  },
  {
    id: 'bread',
    type: 'bread',
    depth: 18,
    floatDur: '5.8s',
    floatDelay: '-4.2s',
    rotate: '8deg',
    className:
      'left-[1%] top-[47%] h-11 w-11 opacity-35 blur-[0.8px] sm:left-[4%] sm:top-[46%] sm:h-16 sm:w-16 sm:opacity-80 sm:blur-[0.6px] lg:left-[9%] lg:h-20 lg:w-20 drop-shadow-[0_14px_22px_rgba(180,83,9,0.22)]',
  },
  {
    id: 'leaf',
    type: 'leaf',
    depth: 11,
    floatDur: '8.4s',
    floatDelay: '-0.4s',
    rotate: '-22deg',
    className:
      'left-[36%] top-[4%] h-10 w-10 opacity-35 blur-[1.4px] sm:left-[30%] sm:top-[6%] sm:h-14 sm:w-14 sm:opacity-70 sm:blur-[1.6px] drop-shadow-[0_10px_18px_rgba(22,163,74,0.22)]',
  },
  {
    id: 'bag',
    type: 'bag',
    depth: 35,
    floatDur: '5.3s',
    floatDelay: '-2.6s',
    rotate: '-7deg',
    className:
      'right-[3%] bottom-[10%] h-14 w-14 opacity-45 sm:right-[7%] sm:bottom-[10%] sm:h-24 sm:w-24 sm:opacity-95 lg:right-[13%] lg:bottom-[13%] lg:h-28 lg:w-28 drop-shadow-[0_22px_32px_rgba(21,128,61,0.3)]',
  },
];

/* ---------- Reusable 3D Auth Stage (Backdrop + Floating Items + Tilt Card) ---------- */
export function Auth3DStage({
  mode = 'login',
  heading,
  headingGradient = 'green',
  subtitle,
  shakeKey = 0,
  children,
}) {
  const stageRef = useRef(null);
  const bgGlowRef = useRef(null);
  const cardRef = useRef(null);
  const sheenRef = useRef(null);
  const logoLayerRef = useRef(null);
  const headingLayerRef = useRef(null);
  const itemRefs = useRef([]);

  const rafRef = useRef(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const tiltEnabledRef = useRef(false);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqPointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    const updateCapabilities = () => {
      const reduced = mqReduce.matches;
      setReducedMotion(reduced);
      tiltEnabledRef.current = !reduced && mqPointer.matches && window.innerWidth >= 768;

      if (!tiltEnabledRef.current) {
        targetRef.current = { x: 0, y: 0 };
        currentRef.current = { x: 0, y: 0 };
        if (cardRef.current) cardRef.current.style.transform = '';
        if (bgGlowRef.current) bgGlowRef.current.style.transform = '';
        if (logoLayerRef.current) logoLayerRef.current.style.transform = '';
        if (headingLayerRef.current) headingLayerRef.current.style.transform = '';
        if (sheenRef.current) sheenRef.current.style.opacity = '0';
        itemRefs.current.forEach((el) => {
          if (el) el.style.transform = '';
        });
      }
    };

    updateCapabilities();
    mqReduce.addEventListener('change', updateCapabilities);
    mqPointer.addEventListener('change', updateCapabilities);
    window.addEventListener('resize', updateCapabilities, { passive: true });

    const stageEl = stageRef.current;

    const animateFrame = () => {
      const cur = currentRef.current;
      const tgt = targetRef.current;
      cur.x += (tgt.x - cur.x) * 0.12;
      cur.y += (tgt.y - cur.y) * 0.12;

      if (tiltEnabledRef.current) {
        if (cardRef.current) {
          const rotY = cur.x * 6;
          const rotX = -cur.y * 6;
          cardRef.current.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
        }
        if (bgGlowRef.current) {
          bgGlowRef.current.style.transform = `translate3d(${(cur.x * 16).toFixed(1)}px, ${(cur.y * 12).toFixed(1)}px, 0)`;
        }
        if (logoLayerRef.current) {
          logoLayerRef.current.style.transform = `translate3d(${(cur.x * 9).toFixed(1)}px, ${(cur.y * 7).toFixed(1)}px, 0)`;
        }
        if (headingLayerRef.current) {
          headingLayerRef.current.style.transform = `translate3d(${(cur.x * 5).toFixed(1)}px, ${(cur.y * 4).toFixed(1)}px, 0)`;
        }
        if (sheenRef.current) {
          const pctX = 50 + cur.x * 38;
          const pctY = 50 + cur.y * 38;
          sheenRef.current.style.background = `radial-gradient(circle at ${pctX.toFixed(1)}% ${pctY.toFixed(1)}%, rgba(255,255,255,0.42), transparent 58%)`;
          sheenRef.current.style.opacity = Math.min(0.95, Math.hypot(cur.x, cur.y) * 1.1).toFixed(2);
        }
        itemRefs.current.forEach((el, idx) => {
          if (!el) return;
          const depth = FLOATING_ITEMS[idx].depth;
          el.style.transform = `translate3d(${(-cur.x * depth).toFixed(1)}px, ${(-cur.y * depth).toFixed(1)}px, 0)`;
        });
      }

      if (Math.abs(tgt.x - cur.x) > 0.002 || Math.abs(tgt.y - cur.y) > 0.002) {
        rafRef.current = requestAnimationFrame(animateFrame);
      } else {
        rafRef.current = null;
      }
    };

    const scheduleFrame = () => {
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(animateFrame);
      }
    };

    const onMouseMove = (e) => {
      if (!tiltEnabledRef.current || !stageEl) return;
      const rect = stageEl.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRef.current = {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      };
      scheduleFrame();
    };

    const onMouseLeave = () => {
      targetRef.current = { x: 0, y: 0 };
      scheduleFrame();
    };

    stageEl?.addEventListener('mousemove', onMouseMove, { passive: true });
    stageEl?.addEventListener('mouseleave', onMouseLeave);

    return () => {
      mqReduce.removeEventListener('change', updateCapabilities);
      mqPointer.removeEventListener('change', updateCapabilities);
      window.removeEventListener('resize', updateCapabilities);
      stageEl?.removeEventListener('mousemove', onMouseMove);
      stageEl?.removeEventListener('mouseleave', onMouseLeave);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const headingClass =
    headingGradient === 'orange-green'
      ? 'bg-gradient-to-r from-[#ea580c] via-[#f97316] to-[#16a34a] bg-clip-text text-transparent'
      : 'bg-gradient-to-r from-[#14532d] via-[#16a34a] to-[#22c55e] bg-clip-text text-transparent';

  return (
    <section
      ref={stageRef}
      style={{
        background:
          'linear-gradient(135deg, #dcfce7 0%, #effcf3 42%, #ffedd5 78%, #ecfdf5 100%)',
      }}
      className="relative flex min-h-[calc(100dvh-4rem)] w-full items-center justify-center overflow-hidden px-4 py-8 sm:px-6 sm:py-12"
    >
      {/* Parallax Depth Glows (light green left, warm orange top-right, pale mint bottom) */}
      <div
        ref={bgGlowRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-12 will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse 48% 58% at 14% 48%, rgba(74, 222, 128, 0.42), transparent 68%), radial-gradient(ellipse 44% 46% at 88% 16%, rgba(251, 146, 60, 0.36), transparent 66%), radial-gradient(ellipse 58% 42% at 50% 94%, rgba(167, 243, 208, 0.55), transparent 70%)',
        }}
      />

      {/* Subtle perspective grid floor accent */}
      <div aria-hidden="true" className="bg-fresh-grid pointer-events-none absolute inset-0 opacity-45" />

      {/* 7 Floating 3D Inline SVG Groceries */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {FLOATING_ITEMS.map((item, idx) => (
          <div
            key={item.id}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            className={`absolute will-change-transform ${item.className}`}
          >
            <div
              className="auth-float h-full w-full"
              style={{
                '--float-dur': item.floatDur,
                '--float-delay': item.floatDelay,
              }}
            >
              <div className="h-full w-full" style={{ transform: `rotate(${item.rotate})` }}>
                <Grocery3DSvg type={item.type} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 3D Perspective Stage */}
      <div className="relative z-10 w-full max-w-md" style={{ perspective: '1200px' }}>
        <motion.div
          key={mode}
          initial={
            reducedMotion
              ? { opacity: 1 }
              : { opacity: 0, rotateY: mode === 'login' ? -12 : 12, y: 16, scale: 0.97 }
          }
          animate={{ opacity: 1, rotateY: 0, y: 0, scale: 1 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Shake wrapper triggered once on error */}
          <div key={shakeKey} className={shakeKey > 0 && !reducedMotion ? 'auth-shake' : ''}>
            {/* Mouse-tilt 3D card wrapper (flat child plane keeps cursor/click hit-testing exact in all browsers) */}
            <div
              ref={cardRef}
              className="relative rounded-[2rem] p-6 will-change-transform sm:p-8"
            >
              {/* Separate Glass Background Plane (z-0, pointer-events-none) */}
              <div
                aria-hidden="true"
                className="auth-glass-card pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[2rem]"
              >
                <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent opacity-95" />
                <div
                  ref={sheenRef}
                  className="absolute inset-0 opacity-0 transition-opacity duration-300"
                />
              </div>

              {/* Interactive Card Content Layer (always above glass plane, exact 2D hit plane) */}
              <div className="relative z-10">
                {/* Back button */}
                <div className="relative z-20">
                  <BackButton to="/" label="Back" className="mb-3 cursor-pointer" />
                </div>

                {/* Floating Logo Badge & Heading (parallax depth without breaking link hit-testing) */}
                <div className="pointer-events-none relative mb-5 text-center">
                  <div
                    ref={logoLayerRef}
                    className="mx-auto mb-3.5 w-fit will-change-transform"
                  >
                    <div className="auth-logo-bounce flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl bg-white p-1.5 shadow-[0_16px_32px_-6px_rgba(22,163,74,0.34),0_6px_0_rgba(22,163,74,0.22),inset_0_2px_2px_rgba(255,255,255,0.95)] ring-1 ring-brand-200/80 sm:h-32 sm:w-32">
                      <img
                        src="/logo-full.png"
                        alt="Subash Groceries Shop — Fresh Groceries, Delivered Fast"
                        className="h-full w-full rounded-2xl object-contain"
                      />
                    </div>
                  </div>

                  <div ref={headingLayerRef} className="will-change-transform">
                    <h1 className={`text-2xl font-extrabold tracking-tight sm:text-3xl ${headingClass}`}>
                      {heading}
                    </h1>
                    <p className="mt-1.5 text-sm font-medium text-slate-600">{subtitle}</p>
                  </div>
                </div>

                {/* Form & Auth Switch Links */}
                <div className="relative z-20">{children}</div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------- Reusable 3D Lifted Input Field ---------- */
export function Auth3DField({
  id,
  label,
  icon: Icon,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  inputMode,
  maxLength,
  showPasswordToggle = false,
  delay = 0,
  reducedMotion = false,
}) {
  const [showPwd, setShowPwd] = useState(false);
  const resolvedType = showPasswordToggle ? (showPwd ? 'text' : 'password') : type;

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reducedMotion ? 0.01 : 0.34,
        delay: reducedMotion ? 0 : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="auth-input-wrap group transition-transform duration-200 ease-out"
    >
      <label
        htmlFor={id}
        className={`mb-1.5 block text-xs font-bold transition-colors ${
          error ? 'text-red-600' : 'text-slate-700 group-focus-within:text-brand-700'
        }`}
      >
        {label}
      </label>
      <div className="relative">
        <Icon
          aria-hidden="true"
          className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors ${
            error ? 'text-red-400' : 'text-slate-400 group-focus-within:text-brand-600'
          }`}
        />
        <input
          id={id}
          name={id}
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`auth-input-3d w-full rounded-xl border bg-white py-2.5 pl-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
            showPasswordToggle ? 'pr-11' : 'pr-4'
          } ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : 'border-slate-200/90 focus:border-brand-500 focus:ring-brand-200/70'
          }`}
        />
        {showPasswordToggle && (
          <button
            type="button"
            onClick={() => setShowPwd((v) => !v)}
            aria-label={showPwd ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-[11px] font-semibold text-red-600">
          {error}
        </p>
      )}
    </motion.div>
  );
}

/* ---------- Reusable 3D Pill Submit Button with Shine Sweep ---------- */
export function Auth3DSubmitButton({ submitting, disabled = false, label }) {
  return (
    <button
      type="submit"
      disabled={submitting || disabled}
      className="auth-btn-3d relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-[#22c55e] via-[#16a34a] to-[#15803d] py-3 text-sm font-extrabold text-white transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-300 disabled:cursor-not-allowed disabled:opacity-70"
    >
      <span
        aria-hidden="true"
        className="auth-btn-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
        style={{ transform: 'translateX(-140%) skewX(-22deg)' }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Please wait...
          </>
        ) : (
          <>
            {label}
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </span>
    </button>
  );
}
