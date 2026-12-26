import { useEffect, useState } from 'react';

export default function CountUp({
  to = 0,
  from = 0,
  duration = 1.1,
  prefix = '',
  suffix = '',
  decimals = 0,
  className = '',
}) {
  const [displayValue, setDisplayValue] = useState(from);

  useEffect(() => {
    const startTime = performance.now();
    const totalMs = duration * 1000;
    const diff = to - from;
    let rafId;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / totalMs, 1);
      // easeOutExpo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplayValue(from + diff * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [to, from, duration]);

  const formatted = Number(displayValue).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
