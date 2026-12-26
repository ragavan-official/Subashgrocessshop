export default function StarBorder({
  as: Component = 'button',
  className = '',
  innerClassName = '',
  color = '#f97316',
  speed = '4s',
  children,
  ...rest
}) {
  return (
    <Component
      className={`relative inline-flex overflow-hidden rounded-full p-[2px] group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${className}`}
      {...rest}
    >
      <span
        className="pointer-events-none absolute -bottom-2 -right-[250%] z-0 hidden h-[55%] w-[300%] rounded-full opacity-90 motion-reduce:animate-none sm:block sm:animate-star-movement-bottom sm:will-change-transform"
        style={{
          background: `radial-gradient(circle, ${color}, transparent 16%)`,
          animationDuration: speed,
        }}
      />
      <span
        className="pointer-events-none absolute -left-[250%] -top-2 z-0 hidden h-[55%] w-[300%] rounded-full opacity-90 motion-reduce:animate-none sm:block sm:animate-star-movement-top sm:will-change-transform"
        style={{
          background: `radial-gradient(circle, #4ade80, transparent 16%)`,
          animationDuration: speed,
        }}
      />
      <span
        className={`relative z-10 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-bold text-white transition-colors duration-200 group-hover:bg-brand-700 ${innerClassName}`}
      >
        {children}
      </span>
    </Component>
  );
}
