import crypto from 'crypto';
import { SESSION_TTL_MS } from './generateToken.js';

export const JWT_COOKIE_NAME = 'ngo_token';
export const SESSION_COOKIE_NAME = 'ngo_sid';

export const parseCookies = (cookieHeader = '') => {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;

  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!key) return;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  });

  return cookies;
};

export const hashSessionToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken)).digest('hex');

export const generateOpaqueSessionToken = () =>
  crypto.randomBytes(32).toString('hex');

const getCookieOptions = (req, maxAge = SESSION_TTL_MS) => {
  const isProd = process.env.NODE_ENV === 'production';
  const forwardedProto = req?.headers?.['x-forwarded-proto'];
  const isHttps = Boolean(req?.secure || forwardedProto === 'https');

  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd && isHttps,
    path: '/',
    maxAge,
  };
};

export const setAuthCookies = (res, req, { token, sessionToken }) => {
  const opts = getCookieOptions(req);
  if (token) {
    res.cookie(JWT_COOKIE_NAME, token, opts);
  }
  if (sessionToken) {
    res.cookie(SESSION_COOKIE_NAME, sessionToken, opts);
  }
};

export const clearAuthCookies = (res, req) => {
  const opts = getCookieOptions(req, 0);
  res.clearCookie(JWT_COOKIE_NAME, { ...opts, maxAge: undefined });
  res.clearCookie(SESSION_COOKIE_NAME, { ...opts, maxAge: undefined });
};
