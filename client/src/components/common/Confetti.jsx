import { useMemo } from 'react';
import { motion } from 'framer-motion';

const COLORS = ['#16a34a', '#22c55e', '#f97316', '#fb923c', '#facc15', '#4ade80'];

export default function Confetti({ count = 44 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }).map((_, idx) => ({
        id: idx,
        left: `${Math.random() * 100}%`,
        size: 6 + Math.random() * 7,
        color: COLORS[idx % COLORS.length],
        delay: Math.random() * 0.65,
        duration: 2.2 + Math.random() * 1.6,
        rotate: Math.random() * 720 - 360,
        drift: Math.random() * 140 - 70,
        isCircle: idx % 3 === 0,
      })),
    [count]
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          initial={{ y: -24, x: 0, opacity: 1, rotate: 0 }}
          animate={{ y: '105vh', x: p.drift, opacity: [1, 1, 0], rotate: p.rotate }}
          transition={{ duration: p.duration, delay: p.delay, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            left: p.left,
            width: p.size,
            height: p.isCircle ? p.size : p.size * 0.6,
            backgroundColor: p.color,
            borderRadius: p.isCircle ? '9999px' : '2px',
          }}
        />
      ))}
    </div>
  );
}
