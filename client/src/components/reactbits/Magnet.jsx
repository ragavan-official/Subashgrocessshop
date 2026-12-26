import { useEffect, useRef } from 'react';

export default function Magnet({
  children,
  padding = 40,
  magnetStrength = 3.5,
  disabled = false,
  className = '',
}) {
  const ref = useRef(null);
  const innerRef = useRef(null);
  const rafRef = useRef(null);
  const targetRef = useRef({ x: 0, y: 0, active: false });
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

  const applyTransform = () => {
    rafRef.current = null;
    if (!innerRef.current) return;
    const { x, y, active } = targetRef.current;
    innerRef.current.style.transition = active
      ? 'transform 110ms ease-out'
      : 'transform 340ms cubic-bezier(0.22,1,0.36,1)';
    innerRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  };

  const handleMouseMove = (e) => {
    if (disabled || !canHoverRef.current || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const distX = e.clientX - (rect.left + rect.width / 2);
    const distY = e.clientY - (rect.top + rect.height / 2);

    if (
      Math.abs(distX) < rect.width / 2 + padding &&
      Math.abs(distY) < rect.height / 2 + padding
    ) {
      targetRef.current = { x: distX / magnetStrength, y: distY / magnetStrength, active: true };
    } else {
      targetRef.current = { x: 0, y: 0, active: false };
    }
    if (rafRef.current === null) rafRef.current = requestAnimationFrame(applyTransform);
  };

  const handleMouseLeave = () => {
    targetRef.current = { x: 0, y: 0, active: false };
    if (rafRef.current === null) rafRef.current = requestAnimationFrame(applyTransform);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-block ${className}`}
    >
      <div ref={innerRef} className="will-change-transform">
        {children}
      </div>
    </div>
  );
}
