import { useEffect, useRef, useState } from 'react';
import { canHover, subscribeCanHover } from '../../utils/device';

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
  const [hoverEnabled, setHoverEnabled] = useState(canHover);

  useEffect(() => {
    const unsub = subscribeCanHover(setHoverEnabled);
    return () => {
      unsub();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = (e) => {
    if (!hoverEnabled || !divRef.current || !spotRef.current) return;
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
    if (hoverEnabled && spotRef.current) {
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
      onMouseMove={hoverEnabled ? handleMouseMove : undefined}
      onMouseEnter={hoverEnabled ? handleEnter : undefined}
      onMouseLeave={hoverEnabled ? handleLeave : undefined}
      className={`glass-card relative overflow-hidden rounded-2xl transition-[transform,box-shadow,border-color] duration-200 ${className}`}
    >
      {/* Skip hidden 360x360 radial spotlight node completely on touch/mobile devices */}
      {hoverEnabled && (
        <div
          ref={spotRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 h-[360px] w-[360px] opacity-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${spotlightColor}, transparent 68%)`,
          }}
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/95 to-transparent" />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
