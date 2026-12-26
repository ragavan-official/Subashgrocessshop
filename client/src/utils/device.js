// Shared fine-pointer (mouse/trackpad) check so 140+ cards don't each register matchMedia listeners.
let cachedCanHover = null;
const listeners = new Set();

function ensureInitialized() {
  if (cachedCanHover !== null) return;
  if (typeof window === 'undefined' || !window.matchMedia) {
    cachedCanHover = false;
    return;
  }
  const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
  cachedCanHover = mq.matches;
  const onChange = (e) => {
    cachedCanHover = e.matches;
    listeners.forEach((fn) => fn(cachedCanHover));
  };
  mq.addEventListener?.('change', onChange);
}

export function canHover() {
  ensureInitialized();
  return Boolean(cachedCanHover);
}

export function subscribeCanHover(fn) {
  ensureInitialized();
  listeners.add(fn);
  return () => listeners.delete(fn);
}
