import { motion } from 'framer-motion';

export default function FadeContent({
  children,
  className = '',
  delay = 0,
  duration = 0.45,
  yOffset = 16,
  blur = false,
}) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        y: yOffset,
        ...(blur ? { filter: 'blur(6px)' } : {}),
      }}
      whileInView={{
        opacity: 1,
        y: 0,
        ...(blur ? { filter: 'blur(0px)' } : {}),
      }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
