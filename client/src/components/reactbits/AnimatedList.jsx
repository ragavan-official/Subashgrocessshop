import { Children } from 'react';
import { motion } from 'framer-motion';

export default function AnimatedList({
  children,
  className = '',
  itemClassName = '',
  staggerDelay = 0.045,
}) {
  const items = Children.toArray(children);

  return (
    <div className={className}>
      {items.map((child, idx) => (
        <motion.div
          key={child.key ?? idx}
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{
            duration: 0.36,
            delay: Math.min(idx * staggerDelay, 0.35),
            ease: [0.22, 1, 0.36, 1],
          }}
          className={itemClassName}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}
