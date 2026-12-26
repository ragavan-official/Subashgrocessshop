import { useEffect, useRef } from 'react';

export default function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(22, 163, 74, 0.14)',
  onClick,
}) {
  const divRef = useRef(null);
  const spotRef = useRef(null);
  const rafRef = useRef(null);
  const posRef = useRef({ x: 0, y: 0 });
  const canHoverRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    canHoverRef.current = mq.matches;
    const onChange = (e) => {
      canHoverRef.current = e.matches;
    };
    mq.addEventListener('change', onChange);
    return () => {
      mq.removeEventListener('change', onChange);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = (e) => {
    if (!canHoverRef.current || !divRef.current || !spotRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    posRef.current.x = e.clientX - rect.left;
    posRef.current.y = e.clientY - rect.top;

    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (!spotRef.current) return;
        const { x, y } = posRef.current;
        spotRef.current.style.transform = `translate3d(${x - 180}px, ${y - 180}px, 0)`;
      });
    }
  };

  const handleEnter = () => {
    if (canHoverRef.current && spotRef.current) {
      spotRef.current.style.opacity = '1';
    }
  };

  const handleLeave = () => {
    if (spotRef.current) {
      spotRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={divRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      className={`glass-card relative overflow-hidden rounded-2xl transition-[transform,box-shadow,border-color] duration-200 ${className}`}
    >
      {/* GPU-moved static radial spotlight (zero React re-renders & zero gradient repaints) */}
      <div
        ref={spotRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-[360px] w-[360px] opacity-0 transition-opacity duration-200"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${spotlightColor}, transparent 68%)`,
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/95 to-transparent" />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
