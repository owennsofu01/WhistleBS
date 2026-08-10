import rateLimit, { type Options } from 'express-rate-limit';
import type { Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';

/**
 * Rate limits are the cheapest defence against credential stuffing and against
 * someone brute-forcing tracking codes. These are in-process counters, which is
 * correct for a single instance; behind more than one replica, swap the store
 * for the Redis one (see SECURITY.md) so the budget is shared.
 */

const shared: Partial<Options> = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req: Request, _res: Response, next) => {
    logger.warn({ path: req.path, method: req.method }, 'Rate limit exceeded');
    next(AppError.tooManyRequests());
  },
};

/** Broad backstop for the whole API. */
export const globalLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60_000,
  limit: 300,
});

/**
 * Login is the highest-value target, so it gets its own tight budget on top of
 * the per-account lockout in the auth service. The two are complementary:
 * lockout stops one account being hammered, this stops one source spraying
 * many accounts.
 */
export const loginLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60_000,
  limit: 10,
  skipSuccessfulRequests: true,
});

/**
 * Tracking codes carry ~100 bits of entropy so they are not realistically
 * brute-forceable, but a tight limit makes even an attempt pointless and keeps
 * the lookup from being used as an oracle.
 */
export const trackingLimiter = rateLimit({
  ...shared,
  windowMs: 10 * 60_000,
  limit: 20,
});

/** Report submission accepts files, so abuse here is expensive for us. */
export const submitReportLimiter = rateLimit({
  ...shared,
  windowMs: 60 * 60_000,
  limit: 5,
  // Genuine reporters are rare; a low ceiling costs them nothing.
  message: 'Too many reports submitted from this connection. Please try again later.',
});

export const refreshLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60_000,
  limit: 60,
});
