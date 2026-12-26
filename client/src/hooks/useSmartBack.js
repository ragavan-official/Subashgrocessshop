import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Navigates back in the SPA history when a prior in-app entry exists,
 * otherwise replaces to the provided safe fallback route.
 */
export function useSmartBack(fallback = '/') {
  const navigate = useNavigate();

  return useCallback(
    (overrideFallback) => {
      const target = typeof overrideFallback === 'string' ? overrideFallback : fallback;
      const idx = window.history.state?.idx;
      if (typeof idx === 'number' && idx > 0) {
        navigate(-1);
      } else {
        navigate(target, { replace: true });
      }
    },
    [navigate, fallback]
  );
}
