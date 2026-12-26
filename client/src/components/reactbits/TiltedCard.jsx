import { useEffect, useRef } from 'react';

export default function TiltedCard({
  children,
  className = '',
  maxTilt = 8,
  scale = 1.03,
  onClick,
}) {
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const rafRef = useRef(null);
  const nextRef = useRef({ rx: 0, ry: 0, gx: 0, gy: 0 });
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

  const handleMove = (e) => {
    if (!canHoverRef.current || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    nextRef.current = {
      ry: (px - 0.5) * maxTilt * 2,
      rx: (0.5 - py) * maxTilt * 2,
      gx: (px - 0.5) * rect.width * 0.7,
      gy: (py - 0.5) * rect.height * 0.7,
    };

    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (!cardRef.current) return;
        const { rx, ry, gx, gy } = nextRef.current;
        cardRef.current.style.transition = 'transform 80ms ease-out';
        cardRef.current.style.transform = `perspective(800px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${scale})`;
        if (glareRef.current) {
          glareRef.current.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0)`;
          glareRef.current.style.opacity = '0.28';
        }
      });
    }
  };

  const handleLeave = () => {
    if (!cardRef.current) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    cardRef.current.style.transition = 'transform 320ms cubic-bezier(0.22,1,0.36,1)';
    cardRef.current.style.transform = 'perspective(800px) rotateX(0deg) rotateY(0deg) scale(1)';
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative overflow-hidden rounded-2xl ${className}`}
    >
      {children}
      <div
        ref={glareRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1/2 rounded-full opacity-0 transition-opacity duration-200"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.75), transparent 58%)',
        }}
      />
    </div>
  );
}
