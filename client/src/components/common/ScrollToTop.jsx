import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Forces the viewport to the top when navigating to a new route pathname.
 * Uses manual scrollRestoration + a follow-up rAF reset so exiting AnimatePresence
 * routes or in-flight smooth scrolls (e.g. Contact Us footer jump) never leave
 * the next page scrolled down at the footer.
 * Intentionally ignores search-param-only changes (filters/search input).
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useLayoutEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const scrollToHash = () => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return true;
        }
        return false;
      };

      // Scroll once mounted and re-check after page exit/async content settles
      scrollToHash();
      const t1 = window.setTimeout(scrollToHash, 180);
      const t2 = window.setTimeout(scrollToHash, 450);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    const resetScroll = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    resetScroll();
    const rafId = requestAnimationFrame(resetScroll);
    return () => cancelAnimationFrame(rafId);
  }, [pathname, hash]);

  return null;
}
