import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { withTransaction } from '../config/database';
import { AppError } from '../utils/AppError';
import {
  checkPasswordPolicy,
  dummyVerify,
  hashPassword,
  verifyPassword,
} from '../utils/password';
import { generateToken, sha256 } from '../utils/crypto';
import * as userRepository from '../repositories/userRepository';
import * as officerRepository from '../repositories/officerRepository';
import * as tokenRepository from '../repositories/tokenRepository';
import * as auditService from './auditService';
import type { AccessTokenClaims, AuthenticatedActor, Role, User } from '../types';

export interface LoginResult {
  user: User;
  officerId: number | null;
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

const ACCESS_TTL_SECONDS = ((): number => {
  const match = /^(\d+)([smhd])$/.exec(env.JWT_ACCESS_TTL);
  if (!match) return 900;
  const value = Number(match[1]);
  const unit = match[2] as 's' | 'm' | 'h' | 'd';
  return value * { s: 1, m: 60, h: 3600, d: 86400 }[unit];
})();

const signAccessToken = (user: User, officerId: number | null, jti: string): string =>
  jwt.sign(
    {
      sub: String(user.id),
      role: user.role,
      username: user.username,
      officerId,
      mustChangePassword: user.mustChangePassword,
      jti,
    } satisfies AccessTokenClaims,
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: ACCESS_TTL_SECONDS,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      algorithm: 'HS256',
    },
  );

const issueRefreshToken = async (userId: number, userAgent: string | null): Promise<string> => {
  const token = generateToken(48);
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 86_400_000);
  await tokenRepository.storeRefreshToken({
    userId,
    tokenHash: sha256(token),
    expiresAt,
    userAgent,
  });
  return token;
};

/**
 * Verifies an access token. `algorithms` is pinned so a token forged with
 * `alg: none` (or an asymmetric-key confusion attack) is rejected outright.
 */
export const verifyAccessToken = (token: string): AccessTokenClaims => {
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      algorithms: ['HS256'],
    }) as AccessTokenClaims;
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new AppError(401, 'TOKEN_EXPIRED', 'Your session has expired.');
    }
    throw AppError.unauthorized('Invalid authentication token.');
  }
};

export const isAccessTokenRevoked = (jti: string): Promise<boolean> =>
  tokenRepository.isAccessTokenRevoked(jti);

/**
 * A single generic failure message for every rejection path — wrong password,
 * unknown user, deactivated account — so login cannot be used to discover
 * which usernames exist.
 */
const INVALID_CREDENTIALS = 'Invalid username/email or password.';

export const login = async (params: {
  identifier: string;
  password: string;
  userAgent: string | null;
  ipHash: string | null;
}): Promise<LoginResult> => {
  const user = await userRepository.findByIdentifier(params.identifier);

  if (!user) {
    // Spend comparable CPU so a missing account is not detectable by timing.
    await dummyVerify(params.password);
    await auditService.record({
      action: 'auth.login.failure',
      actorLabel: params.identifier.slice(0, 80),
      metadata: { reason: 'unknown_user' },
      ipHash: params.ipHash,
    });
    throw AppError.unauthorized(INVALID_CREDENTIALS);
  }

  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    await auditService.record({
      action: 'auth.login.failure',
      actorId: user.id,
      actorLabel: user.username,
      metadata: { reason: 'locked' },
      ipHash: params.ipHash,
    });
    throw new AppError(
      423,
      'ACCOUNT_LOCKED',
      'This account is temporarily locked after repeated failed sign-in attempts. Please try again later.',
    );
  }

  const passwordMatches = await verifyPassword(user.passwordHash, params.password);

  if (!passwordMatches) {
    const { attempts, lockedUntil } = await userRepository.recordFailedLogin(
      user.id,
      env.MAX_LOGIN_ATTEMPTS,
      env.LOCKOUT_MINUTES,
    );
    await auditService.record({
      action: lockedUntil ? 'auth.account.locked' : 'auth.login.failure',
      actorId: user.id,
      actorLabel: user.username,
      metadata: { reason: 'bad_password', attempts },
      ipHash: params.ipHash,
    });
    throw AppError.unauthorized(INVALID_CREDENTIALS);
  }

  // Checked after the password so a deactivated account is indistinguishable
  // from a wrong password to someone who does not already know the credentials.
  if (!user.isActive) {
    await auditService.record({
      action: 'auth.login.failure',
      actorId: user.id,
      actorLabel: user.username,
      metadata: { reason: 'inactive' },
      ipHash: params.ipHash,
    });
    throw AppError.unauthorized(INVALID_CREDENTIALS);
  }

  const officer = user.role === 'officer' ? await officerRepository.findByUserId(user.id) : null;

  await userRepository.recordSuccessfulLogin(user.id);

  const jti = crypto.randomUUID();
  const publicUser: User = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };

  const accessToken = signAccessToken(publicUser, officer?.id ?? null, jti);
  const refreshToken = await issueRefreshToken(user.id, params.userAgent);

  await auditService.record({
    action: 'auth.login.success',
    actorId: user.id,
    actorLabel: user.username,
    metadata: { role: user.role },
    ipHash: params.ipHash,
  });

  return {
    user: publicUser,
    officerId: officer?.id ?? null,
    accessToken,
    refreshToken,
    expiresInSeconds: ACCESS_TTL_SECONDS,
  };
};

/**
 * Rotates the refresh token on every use. Presenting a token that has already
 * been rotated means it was captured, so every session for that user is
 * revoked rather than only the replayed one.
 */
export const refresh = async (params: {
  refreshToken: string;
  userAgent: string | null;
  ipHash: string | null;
}): Promise<LoginResult> => {
  const tokenHash = sha256(params.refreshToken);
  const stored = await tokenRepository.findRefreshToken(tokenHash);

  if (!stored) throw AppError.unauthorized('Your session is no longer valid. Please sign in again.');

  if (stored.revokedAt) {
    const revoked = await tokenRepository.revokeAllForUser(stored.userId);
    await auditService.record({
      action: 'auth.login.failure',
      actorId: stored.userId,
      metadata: { reason: 'refresh_token_reuse', sessionsRevoked: revoked },
      ipHash: params.ipHash,
    });
    throw AppError.unauthorized('Your session is no longer valid. Please sign in again.');
  }

  if (new Date(stored.expiresAt) <= new Date()) {
    throw AppError.unauthorized('Your session has expired. Please sign in again.');
  }

  const user = await userRepository.findById(stored.userId);
  if (!user || !user.isActive) {
    await tokenRepository.revokeAllForUser(stored.userId);
    throw AppError.unauthorized('Your session is no longer valid. Please sign in again.');
  }

  const officer = user.role === 'officer' ? await officerRepository.findByUserId(user.id) : null;

  const newRefreshToken = generateToken(48);
  await tokenRepository.storeRefreshToken({
    userId: user.id,
    tokenHash: sha256(newRefreshToken),
    expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 86_400_000),
    userAgent: params.userAgent,
  });
  await tokenRepository.rotateRefreshToken(tokenHash, sha256(newRefreshToken));

  const jti = crypto.randomUUID();
  await auditService.record({
    action: 'auth.refresh',
    actorId: user.id,
    actorLabel: user.username,
    ipHash: params.ipHash,
  });

  return {
    user,
    officerId: officer?.id ?? null,
    accessToken: signAccessToken(user, officer?.id ?? null, jti),
    refreshToken: newRefreshToken,
    expiresInSeconds: ACCESS_TTL_SECONDS,
  };
};

export const logout = async (params: {
  actor: AuthenticatedActor | null;
  refreshToken: string | null;
  accessTokenExpiry: Date | null;
}): Promise<void> => {
  if (params.refreshToken) {
    await tokenRepository.revokeRefreshToken(sha256(params.refreshToken));
  }
  // Denylisting the access token's jti closes the window where a stolen access
  // token stays usable for up to its full TTL after the user signs out.
  if (params.actor && params.accessTokenExpiry) {
    await tokenRepository.revokeAccessToken(params.actor.tokenId, params.accessTokenExpiry);
    await auditService.recordForActor(params.actor, 'auth.logout');
  }
};

export const changePassword = async (params: {
  actor: AuthenticatedActor;
  currentPassword: string;
  newPassword: string;
}): Promise<void> => {
  const user = await userRepository.findByIdWithSecret(params.actor.id);
  if (!user) throw AppError.unauthorized();

  const matches = await verifyPassword(user.passwordHash, params.currentPassword);
  if (!matches) throw AppError.unauthorized('Your current password is incorrect.');

  if (params.currentPassword === params.newPassword) {
    throw AppError.badRequest('Your new password must be different from your current one.');
  }

  const policy = checkPasswordPolicy(params.newPassword, [user.username, user.email.split('@')[0] ?? '']);
  if (!policy.valid) {
    throw AppError.badRequest(`Password ${policy.problems.join(', ')}.`);
  }

  await userRepository.updatePassword(user.id, await hashPassword(params.newPassword));
  // Changing a password ends every other session — the usual reason to change
  // one is that you believe it was compromised.
  await tokenRepository.revokeAllForUser(user.id);
  await auditService.recordForActor(params.actor, 'auth.password.changed');
};

export const createStaffAccount = async (params: {
  actor: AuthenticatedActor;
  username: string;
  email: string;
  password: string;
  role: Role;
  fullName: string;
  departmentId: number;
}): Promise<User> => {
  const policy = checkPasswordPolicy(params.password, [
    params.username,
    params.fullName,
    params.email.split('@')[0] ?? '',
  ]);
  if (!policy.valid) {
    throw AppError.badRequest(`Password ${policy.problems.join(', ')}.`);
  }

  if (await userRepository.existsByUsernameOrEmail(params.username, params.email)) {
    throw AppError.conflict('A user with that username or email already exists.');
  }

  const passwordHash = await hashPassword(params.password);

  // User row and officer row must land together — a user with role 'officer'
  // and no officer record would be permanently unable to see any cases.
  const user = await withTransaction(async (client) => {
    const created = await userRepository.create(client, {
      username: params.username,
      email: params.email,
      passwordHash,
      role: params.role,
    });
    if (params.role === 'officer') {
      await officerRepository.create(client, {
        userId: created.id,
        name: params.fullName,
        departmentId: params.departmentId,
      });
    }
    return created;
  });

  await auditService.recordForActor(params.actor, 'user.created', {
    targetType: 'user',
    targetId: user.id,
    metadata: { role: params.role, username: params.username },
  });

  return user;
};
