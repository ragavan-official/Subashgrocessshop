import { motion } from 'framer-motion';

export default function Dock({ items = [], className = '' }) {
  return (
    <nav
      aria-label="Mobile navigation"
      className={`fixed bottom-2.5 left-1/2 z-40 max-w-[calc(100vw-0.75rem)] -translate-x-1/2 md:hidden ${className}`}
    >
      <div className="flex items-center gap-0.5 rounded-2xl border border-brand-200/80 bg-white/95 px-1.5 py-1 shadow-[0_12px_32px_rgba(15,23,42,0.16)] backdrop-blur-md sm:gap-1 sm:px-2 sm:py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.active;
          return (
            <motion.button
              key={item.label}
              type="button"
              onClick={item.onClick}
              whileTap={{ scale: 0.86 }}
              whileHover={{ scale: 1.08, y: -3 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              className={`relative flex min-w-[52px] flex-col items-center justify-center rounded-xl px-1.5 py-1 transition-colors sm:min-w-[60px] sm:px-2 sm:py-1.5 ${
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-500 hover:text-brand-600'
              }`}
            >
              <div className="relative">
                <Icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={isActive ? 2.4 : 2} />
                {item.badge > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-accent-500 px-1 text-[9px] font-bold leading-none text-white shadow-sm sm:h-4 sm:min-w-[16px] sm:text-[10px]">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>
              <span className="mt-0.5 text-[9px] font-semibold leading-tight sm:text-[10px]">
                {item.label}
              </span>
              {isActive && (
                <motion.span
                  layoutId="dock-active-dot"
                  className="absolute -bottom-0.5 h-0.5 w-3.5 rounded-full bg-brand-600 sm:h-1 sm:w-4"
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
