import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSmartBack } from '../../hooks/useSmartBack';

/**
 * Consistent back control for user and admin views.
 * - Pass `to` for deterministic hierarchical back (e.g. Back to Dashboard / Back to Cart).
 * - Omit `to` and pass `fallback` for smart history back (never exits the app on direct loads).
 */
export default function BackButton({
  to,
  fallback = '/',
  label = 'Back',
  variant = 'subtle',
  className = '',
}) {
  const goBack = useSmartBack(fallback);

  const baseClasses =
    variant === 'pill'
      ? 'inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-sm backdrop-blur-sm transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700'
      : 'inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-brand-700';

  const content = (
    <>
      <ArrowLeft className={variant === 'pill' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      <span>{label}</span>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={`${baseClasses} ${className}`}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => goBack()}
      className={`${baseClasses} ${className}`}
    >
      {content}
    </button>
  );
}
