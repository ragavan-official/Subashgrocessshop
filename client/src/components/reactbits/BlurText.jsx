import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

// Pure GPU-composited word/letter entrance (replaces expensive filter: blur animation)
export default function BlurText({
  text = '',
  delay = 65,
  className = '',
  animateBy = 'words',
  direction = 'top',
  immediate = false,
  onAnimationComplete,
}) {
  const elements = animateBy === 'words' ? text.split(' ') : text.split('');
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

  const yOffset = direction === 'top' ? -14 : 14;

  return (
    <span ref={ref} className={`inline-flex flex-wrap justify-center ${className}`}>
      {elements.map((segment, idx) => (
        <motion.span
          key={`${segment}-${idx}`}
          initial={{ opacity: 0, y: yOffset, scale: 0.96 }}
          animate={
            inView
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: yOffset, scale: 0.96 }
          }
          transition={{
            duration: 0.36,
            delay: (idx * delay) / 1000,
            ease: [0.16, 1, 0.3, 1],
          }}
          onAnimationComplete={idx === elements.length - 1 ? onAnimationComplete : undefined}
          className="inline-block will-change-[transform,opacity]"
        >
          {segment === ' ' ? '\u00A0' : segment}
          {animateBy === 'words' && idx < elements.length - 1 ? '\u00A0' : ''}
        </motion.span>
      ))}
    </span>
  );
}
