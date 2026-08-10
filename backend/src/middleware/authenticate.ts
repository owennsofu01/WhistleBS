import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import * as authService from '../services/authService';
import type { AuthenticatedActor, Role } from '../types';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      actor?: AuthenticatedActor;
      accessTokenExpiry?: Date;
      mustChangePassword?: boolean;
    }
  }
}

const extractBearer = (header: string | undefined): string | null => {
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (!token || scheme?.toLowerCase() !== 'bearer') return null;
  return token.trim() || null;
};

/**
 * Verifies the access token and attaches the actor. Every route that touches
 * case data sits behind this — the previous build had no equivalent, so every
 * endpoint was effectively public.
 */
export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const token = extractBearer(req.headers.authorization);
    if (!token) throw AppError.unauthorized();

    const claims = authService.verifyAccessToken(token);

    // Logout denylists the jti; without this check a stolen token would stay
    // valid for the rest of its TTL after the user signs out.
    if (await authService.isAccessTokenRevoked(claims.jti)) {
      throw AppError.unauthorized('Your session has ended. Please sign in again.');
    }

    req.actor = {
      id: Number(claims.sub),
      username: claims.username,
      role: claims.role,
      officerId: claims.officerId ?? null,
      tokenId: claims.jti,
    };

    const exp = (claims as unknown as { exp?: number }).exp;
    if (exp) req.accessTokenExpiry = new Date(exp * 1000);

    // Carried in the token so the check costs nothing per request.
    if (claims.mustChangePassword) {
      req.mustChangePassword = true;
    }

    next();
  } catch (err) {
    next(err);
  }
};

export const requireActor = (req: Request): AuthenticatedActor => {
  if (!req.actor) throw AppError.unauthorized();
  return req.actor;
};

/**
 * Role gate, kept separate from `authenticate` so the two failure modes stay
 * distinct: 401 means "who are you", 403 means "not allowed".
 */
export const authorize =
  (...allowed: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.actor) return next(AppError.unauthorized());
    if (!allowed.includes(req.actor.role)) {
      return next(AppError.forbidden(`This action requires the ${allowed.join(' or ')} role.`));
    }
    next();
  };

/**
 * A user still on an admin-issued initial password may do nothing except
 * change it. Enforced server-side so skipping the frontend prompt achieves
 * nothing.
 */
export const requirePasswordRotated = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (req.mustChangePassword) {
    return next(
      new AppError(
        403,
        'PASSWORD_CHANGE_REQUIRED',
        'You must set a new password before continuing.',
      ),
    );
  }
  next();
};
