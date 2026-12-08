import { parseCookies } from '../utils/cookieUtils.js';

/**
 * Attach parsed cookies onto req.cookies cleanly without extra dependencies.
 */
export const cookieMiddleware = (req, res, next) => {
  req.cookies = parseCookies(req.headers?.cookie || '');
  next();
};

/**
 * Set baseline security HTTP response headers + strict Content-Security-Policy (CSP).
 */
export const securityHeaders = (req, res, next) => {
  const isProd = process.env.NODE_ENV === 'production';
  const scriptSrc = isProd
    ? "script-src 'self'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";

  const cspDirectives = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://res.cloudinary.com",
    "connect-src 'self' ws: wss: https://res.cloudinary.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    ...(isProd ? ['upgrade-insecure-requests'] : []),
  ].join('; ');

  res.setHeader('Content-Security-Policy', cspDirectives);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  if (isProd) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
};

/**
 * Prevent caching of sensitive authenticated API responses.
 */
export const noStoreSensitive = (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
};

/**
 * CSRF protection for cookie-authenticated state-changing requests.
 */
export const createCsrfOriginGuard = (allowedOrigins = []) => (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const sourceUrl = origin || referer;

  if (!sourceUrl) {
    return next();
  }

  try {
    const parsedOrigin = new URL(sourceUrl).origin;
    const isAllowed =
      allowedOrigins.includes(parsedOrigin) ||
      /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(parsedOrigin);
    if (!isAllowed) {
      return res.status(403).json({ message: 'CSRF check failed: untrusted request origin' });
    }
  } catch {
    return res.status(403).json({ message: 'CSRF check failed: invalid request origin' });
  }

  return next();
};

const sanitizeObject = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item));
  }

  for (const key of Object.keys(obj)) {
    if (
      key.startsWith('$') ||
      key === '__proto__' ||
      key === 'constructor' ||
      key === 'prototype'
    ) {
      delete obj[key];
      continue;
    }
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeObject(obj[key]);
    }
  }
  return obj;
};

/**
 * Prevent NoSQL operator injection ($gt, $ne, __proto__) in body/query/params.
 */
export const sanitizeInput = (req, res, next) => {
  if (req.body && typeof req.body === 'object') sanitizeObject(req.body);
  if (req.query && typeof req.query === 'object') sanitizeObject(req.query);
  if (req.params && typeof req.params === 'object') sanitizeObject(req.params);
  next();
};

/**
 * Sliding-window in-memory rate limiter for auth & API endpoints.
 */
export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = 'Too many requests, please try again later.',
  skipSuccessful = false,
} = {}) => {
  const hits = new Map();

  // Periodic cleanup of stale buckets so memory stays flat
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }, Math.min(windowMs, 5 * 60 * 1000));
  if (typeof cleanupTimer.unref === 'function') cleanupTimer.unref();

  return (req, res, next) => {
    const ip =
      req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';
    const key = `${ip}:${req.baseUrl || ''}`;
    const now = Date.now();

    let bucket = hits.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      hits.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, max - bucket.count);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (bucket.count > max) {
      return res.status(429).json({ message });
    }

    if (skipSuccessful) {
      res.on('finish', () => {
        if (res.statusCode < 400 && bucket.count > 0) {
          bucket.count -= 1;
        }
      });
    }

    next();
  };
};

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts from this IP. Please try again after 15 minutes.',
  skipSuccessful: true,
});

export const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 300,
  message: 'Too many requests from this IP. Please slow down and try again shortly.',
});
