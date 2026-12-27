import { Children } from 'react';
import { motion } from 'framer-motion';

export default function AnimatedList({
  children,
  className = '',
  itemClassName = '',
  staggerDelay = 0.028,
}) {
  const items = Children.toArray(children);

  return (
    <div className={className}>
      {items.map((child, idx) => (
        <motion.div
          key={child.key ?? idx}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{
            duration: 0.3,
            delay: Math.min(idx * staggerDelay, 0.16),
            ease: [0.16, 1, 0.3, 1],
          }}
          className={itemClassName}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}
