/**
 * In-memory IP rate-limiting & temporary blocking middleware for sensitive auth routes.
 *
 * NOTE: In-memory IP blocks reset whenever Render restarts or redeploys this service.
 * If multiple backend instances/replicas are added later, replace this Map with a
 * shared store such as Redis so limits stay consistent across instances.
 */

const parsePositiveInt = (rawValue, fallback) => {
  const num = Number(rawValue);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.floor(num);
};

const normalizeIp = (req) => {
  const raw = String(req.ip || req.socket?.remoteAddress || 'unknown').trim();
  // Normalize IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1 -> 127.0.0.1)
  if (raw.startsWith('::ffff:')) {
    return raw.slice(7);
  }
  return raw;
};

// Shared store keyed by `${routeGroup}:${ip}` so each protected endpoint has its own counter
const rateStore = new Map();

const getConfig = (overrides = {}) => {
  const maxRequests =
    overrides.maxRequests ??
    parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 15);
  const windowMinutes =
    overrides.windowMinutes ??
    parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MINUTES, 5);
  const blockMinutes =
    overrides.blockMinutes ??
    parsePositiveInt(process.env.RATE_LIMIT_BLOCK_MINUTES, 5);

  return {
    maxRequests,
    windowMinutes,
    blockMinutes,
    windowMs: windowMinutes * 60 * 1000,
    blockMs: blockMinutes * 60 * 1000,
  };
};

// Periodically remove expired counters and expired blocks to prevent unbounded memory growth
const CLEANUP_INTERVAL_MS = 60 * 1000;
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateStore.entries()) {
    if (entry.blockedUntil > 0) {
      if (now >= entry.blockedUntil) {
        rateStore.delete(key);
      }
    } else if (now - entry.firstRequestAt >= entry.windowMs) {
      rateStore.delete(key);
    }
  }
}, CLEANUP_INTERVAL_MS);

// Do not keep Node process alive solely for cleanup timer
if (typeof cleanupTimer.unref === 'function') {
  cleanupTimer.unref();
}

const sendBlockedResponse = (res, retryAfterSeconds, blockMinutes) => {
  const retryAfter = Math.max(1, Math.ceil(retryAfterSeconds));
  res.set('Retry-After', String(retryAfter));
  return res.status(429).json({
    success: false,
    message: `Too many requests. Your IP is blocked for ${blockMinutes} minute${
      blockMinutes === 1 ? '' : 's'
    }.`,
    retryAfter,
  });
};

/**
 * Creates rate-limit middleware for a named route group (e.g. 'login', 'forgot-password').
 */
const createIpRateLimiter = (routeGroup, overrides = {}) => {
  return (req, res, next) => {
    const { maxRequests, blockMinutes, windowMs, blockMs } = getConfig(overrides);
    const ip = normalizeIp(req);
    const key = `${routeGroup}:${ip}`;
    const now = Date.now();

    let entry = rateStore.get(key);

    // 1. Check active block
    if (entry && entry.blockedUntil > 0) {
      if (now < entry.blockedUntil) {
        const remainingSec = (entry.blockedUntil - now) / 1000;
        return sendBlockedResponse(res, remainingSec, blockMinutes);
      }
      // Block expired — automatically unblock and reset counter
      rateStore.delete(key);
      entry = undefined;
    }

    // 2. Start fresh window if no record or 5-minute window expired before reaching the limit
    if (!entry || now - entry.firstRequestAt >= windowMs) {
      rateStore.set(key, {
        count: 1,
        firstRequestAt: now,
        blockedUntil: 0,
        windowMs,
      });
      return next();
    }

    // 3. Increment counter inside active window
    entry.count += 1;
    entry.windowMs = windowMs;

    if (entry.count > maxRequests) {
      entry.blockedUntil = now + blockMs;
      rateStore.set(key, entry);
      return sendBlockedResponse(res, blockMs / 1000, blockMinutes);
    }

    rateStore.set(key, entry);
    return next();
  };
};

module.exports = { createIpRateLimiter, normalizeIp };
