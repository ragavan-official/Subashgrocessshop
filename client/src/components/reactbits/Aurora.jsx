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
      <div
        className="absolute -left-24 -top-24 h-72 w-72 rounded-full blur-3xl animate-aurora md:h-96 md:w-96"
        style={{ background: c1, opacity }}
      />
      <div
        className="absolute right-[-10%] top-[-15%] h-64 w-64 rounded-full blur-3xl animate-aurora-slow md:h-96 md:w-96"
        style={{ background: c3, opacity: opacity * 0.85 }}
      />
      <div
        className="absolute bottom-[-25%] left-[25%] h-64 w-80 rounded-full blur-3xl animate-aurora md:h-80 md:w-[28rem]"
        style={{ background: c2, opacity: opacity * 0.9 }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-white/40" />
    </div>
  );
}
