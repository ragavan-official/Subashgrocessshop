import { useEffect, useRef, useState } from 'react';
import { canHover, subscribeCanHover } from '../../utils/device';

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
  const [hoverEnabled, setHoverEnabled] = useState(canHover);

  useEffect(() => {
    const unsub = subscribeCanHover(setHoverEnabled);
    return () => {
      unsub();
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
    if (disabled || !hoverEnabled || !ref.current) return;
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
      onMouseMove={hoverEnabled ? handleMouseMove : undefined}
      onMouseLeave={hoverEnabled ? handleMouseLeave : undefined}
      className={`inline-block ${className}`}
    >
      <div ref={innerRef} className={hoverEnabled ? 'will-change-transform' : undefined}>
        {children}
      </div>
    </div>
  );
}
