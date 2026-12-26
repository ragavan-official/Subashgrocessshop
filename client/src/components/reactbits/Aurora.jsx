export default function Aurora({
  className = '',
  colorStops = ['#16a34a', '#4ade80', '#f97316'],
  opacity = 0.28,
}) {
  const [c1, c2, c3] = colorStops;
  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* Pre-softened radial-gradient orbs replace blur-3xl (zero per-frame GPU Gaussian blur) */}
      <div
        className="absolute -left-28 -top-28 h-80 w-80 animate-aurora rounded-full will-change-transform motion-reduce:animate-none md:h-[30rem] md:w-[30rem]"
        style={{
          background: `radial-gradient(circle, ${c1} 0%, transparent 68%)`,
          opacity: Math.min(1, opacity * 1.45),
        }}
      />
      <div
        className="absolute -right-24 -top-24 h-72 w-72 animate-aurora-slow rounded-full will-change-transform motion-reduce:animate-none md:h-[28rem] md:w-[28rem]"
        style={{
          background: `radial-gradient(circle, ${c3} 0%, transparent 68%)`,
          opacity: Math.min(1, opacity * 1.25),
        }}
      />
      <div
        className="absolute -bottom-32 left-[20%] h-72 w-96 animate-aurora rounded-full will-change-transform motion-reduce:animate-none md:h-96 md:w-[32rem]"
        style={{
          background: `radial-gradient(circle, ${c2} 0%, transparent 68%)`,
          opacity: Math.min(1, opacity * 1.3),
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-white/40" />
    </div>
  );
}
