export default function GradientText({
  children,
  className = '',
  colors = ['#15803d', '#16a34a', '#f97316', '#16a34a', '#15803d'],
  animationSpeed = 6,
  showBorder = false,
}) {
  const gradientStyle = {
    backgroundImage: `linear-gradient(90deg, ${colors.join(', ')})`,
    backgroundSize: '300% 100%',
    animationDuration: `${animationSpeed}s`,
  };

  if (showBorder) {
    return (
      <div className={`relative inline-flex items-center justify-center rounded-full p-[1.5px] overflow-hidden ${className}`}>
        <div
          className="absolute inset-0 md:animate-gradient"
          style={gradientStyle}
        />
        <span className="relative z-10 rounded-full bg-white/95 px-4 py-1 text-sm font-semibold">
          <span
            className="bg-clip-text text-transparent md:animate-gradient"
            style={gradientStyle}
          >
            {children}
          </span>
        </span>
      </div>
    );
  }

  return (
    <span
      className={`inline-block bg-clip-text text-transparent md:animate-gradient ${className}`}
      style={gradientStyle}
    >
      {children}
    </span>
  );
}
