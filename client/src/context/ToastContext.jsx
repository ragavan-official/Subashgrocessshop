import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success', duration = 3200) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => removeToast(id), duration);
    },
    [removeToast]
  );

  const toast = {
    success: (msg, dur) => showToast(msg, 'success', dur),
    error: (msg, dur) => showToast(msg, 'error', dur),
    info: (msg, dur) => showToast(msg, 'info', dur),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed right-4 top-20 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 sm:top-20">
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const Icon =
              item.type === 'error'
                ? AlertCircle
                : item.type === 'info'
                ? Info
                : CheckCircle2;
            const styles =
              item.type === 'error'
                ? 'border-red-200 bg-red-50/95 text-red-800'
                : item.type === 'info'
                ? 'border-blue-200 bg-blue-50/95 text-blue-800'
                : 'border-brand-200 bg-white/95 text-brand-900';
            const iconColor =
              item.type === 'error'
                ? 'text-red-500'
                : item.type === 'info'
                ? 'text-blue-500'
                : 'text-brand-600';

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: 48, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 48, scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-md ${styles}`}
              >
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
                <p className="flex-1 text-sm font-semibold leading-snug">{item.message}</p>
                <button
                  type="button"
                  onClick={() => removeToast(item.id)}
                  aria-label="Dismiss notification"
                  className="rounded-lg p-0.5 opacity-60 transition hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
