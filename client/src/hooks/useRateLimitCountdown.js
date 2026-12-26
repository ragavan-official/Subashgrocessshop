import { useCallback, useEffect, useState } from 'react';

const formatCountdown = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
};

/**
 * Tracks a live MM:SS countdown when the backend returns HTTP 429 with `retryAfter`.
 * Note: UI countdown is for UX only; the backend enforces the real IP block.
 */
export function useRateLimitCountdown() {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft > 0]);

  const startFromError = useCallback((error) => {
    if (error?.response?.status !== 429) return false;
    const bodyRetry = Number(error.response?.data?.retryAfter);
    const headerRetry = Number(error.response?.headers?.['retry-after']);
    const seconds =
      Number.isFinite(bodyRetry) && bodyRetry > 0
        ? Math.ceil(bodyRetry)
        : Number.isFinite(headerRetry) && headerRetry > 0
        ? Math.ceil(headerRetry)
        : 0;
    if (seconds <= 0) return false;
    setSecondsLeft(seconds);
    return true;
  }, []);

  const reset = useCallback(() => setSecondsLeft(0), []);

  return {
    secondsLeft,
    isBlocked: secondsLeft > 0,
    formatted: formatCountdown(secondsLeft),
    startFromError,
    reset,
  };
}
