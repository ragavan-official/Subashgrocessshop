import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

export default function SplitText({
  text = '',
  className = '',
  delay = 40,
  immediate = false,
  splitType = 'chars',
}) {
  const [inView, setInView] = useState(immediate);
  const ref = useRef(null);

  useEffect(() => {
    if (immediate) {
      setInView(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  const segments = splitType === 'words' ? text.split(' ') : text.split('');

  return (
    <span ref={ref} className={`inline-flex flex-wrap ${className}`} aria-label={text}>
      {segments.map((char, idx) => (
        <motion.span
          key={`${char}-${idx}`}
          aria-hidden="true"
          initial={{ opacity: 0, y: 24, rotateX: -35 }}
          animate={
            inView
              ? { opacity: 1, y: 0, rotateX: 0 }
              : { opacity: 0, y: 24, rotateX: -35 }
          }
          transition={{
            duration: 0.48,
            delay: (idx * delay) / 1000,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="inline-block will-change-transform"
        >
          {char === ' ' ? '\u00A0' : char}
          {splitType === 'words' && idx < segments.length - 1 ? '\u00A0' : ''}
        </motion.span>
      ))}
    </span>
  );
}
