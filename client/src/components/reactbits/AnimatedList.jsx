import { Children } from 'react';
import { motion } from 'framer-motion';

export default function AnimatedList({
  children,
  className = '',
  itemClassName = '',
  staggerDelay = 0.025,
}) {
  const items = Children.toArray(children);

  return (
    <div className={className}>
      {items.map((child, idx) => (
        <motion.div
          key={child.key ?? idx}
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{
            duration: 0.24,
            delay: Math.min(idx * staggerDelay, 0.14),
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
