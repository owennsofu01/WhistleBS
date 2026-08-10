import type { NextFunction, Request, Response } from 'express';
import { isProduction } from '../config/env';
import { AppError } from '../utils/AppError';
import { generateToken, timingSafeEqual } from '../utils/crypto';

/**
 * Double-submit cookie CSRF protection.
 *
 * The refresh token lives in an httpOnly cookie so JavaScript — and therefore
 * an XSS payload — cannot read it. The cost of a cookie is that the browser
 * attaches it automatically, which is exactly what CSRF exploits. So the
 * refresh endpoint additionally requires a header whose value matches a
 * separate, JS-readable cookie. A cross-site page can trigger the request but
 * cannot read the cookie to set the header.
 *
 * SameSite=Strict on the refresh cookie is the first line of defence; this is
 * the second, for browsers and flows where SameSite alone is not enough.
 */

export const CSRF_COOKIE = 'wb_csrf';
export const CSRF_HEADER = 'x-csrf-token';

export const issueCsrfCookie = (res: Response): string => {
  const token = generateToken(24);
  res.cookie(CSRF_COOKIE, token, {
    // Intentionally readable by JS: the client must echo it back in a header.
    httpOnly: false,
    secure: isProduction,
    sameSite: 'strict',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
};

export const clearCsrfCookie = (res: Response): void => {
  res.clearCookie(CSRF_COOKIE, { path: '/' });
};

export const requireCsrfToken = (req: Request, _res: Response, next: NextFunction): void => {
  const cookieToken = (req.cookies as Record<string, string | undefined>)[CSRF_COOKIE];
  const headerValue = req.get(CSRF_HEADER);

  if (!cookieToken || !headerValue) {
    return next(new AppError(403, 'CSRF_TOKEN_MISSING', 'Missing CSRF token.'));
  }
  if (!timingSafeEqual(cookieToken, headerValue)) {
    return next(new AppError(403, 'CSRF_TOKEN_INVALID', 'Invalid CSRF token.'));
  }
  next();
};
