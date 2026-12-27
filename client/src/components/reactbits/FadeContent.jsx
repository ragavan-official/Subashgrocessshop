import { motion } from 'framer-motion';

// Pure GPU-composited entrance (opacity + translate3d only — zero live filter blur jank)
export default function FadeContent({
  children,
  className = '',
  delay = 0,
  duration = 0.36,
  yOffset = 14,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
