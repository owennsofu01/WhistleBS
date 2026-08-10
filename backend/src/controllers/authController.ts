import type { Request, Response } from 'express';
import { env, isProduction } from '../config/env';
import * as authService from '../services/authService';
import * as auditService from '../services/auditService';
import * as userRepository from '../repositories/userRepository';
import { requireActor } from '../middleware/authenticate';
import { clearCsrfCookie, issueCsrfCookie } from '../middleware/csrf';
import { AppError } from '../utils/AppError';
import type { Role } from '../types';

export const REFRESH_COOKIE = 'wb_refresh';

/**
 * The refresh token is set as an httpOnly, SameSite=Strict cookie scoped to the
 * auth path. It is never handed to JavaScript, so an XSS payload cannot steal a
 * long-lived credential — the short-lived access token stays in memory only.
 */
const setRefreshCookie = (res: Response, token: string): void => {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  });
};

const clearRefreshCookie = (res: Response): void => {
  res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const { identifier, password } = req.body as { identifier: string; password: string };

  const result = await authService.login({
    identifier,
    password,
    userAgent: req.get('user-agent') ?? null,
    ipHash: auditService.hashIp(req.ip),
  });

  setRefreshCookie(res, result.refreshToken);
  issueCsrfCookie(res);

  res.json({
    success: true,
    data: {
      user: { ...result.user, officerId: result.officerId },
      accessToken: result.accessToken,
      expiresInSeconds: result.expiresInSeconds,
    },
  });
};

export const refresh = async (req: Request, res: Response): Promise<void> => {
  const token = (req.cookies as Record<string, string | undefined>)[REFRESH_COOKIE];
  if (!token) throw AppError.unauthorized('No active session.');

  const result = await authService.refresh({
    refreshToken: token,
    userAgent: req.get('user-agent') ?? null,
    ipHash: auditService.hashIp(req.ip),
  });

  setRefreshCookie(res, result.refreshToken);
  issueCsrfCookie(res);

  res.json({
    success: true,
    data: {
      user: { ...result.user, officerId: result.officerId },
      accessToken: result.accessToken,
      expiresInSeconds: result.expiresInSeconds,
    },
  });
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  const token = (req.cookies as Record<string, string | undefined>)[REFRESH_COOKIE] ?? null;

  await authService.logout({
    actor: req.actor ?? null,
    refreshToken: token,
    accessTokenExpiry: req.accessTokenExpiry ?? null,
  });

  clearRefreshCookie(res);
  clearCsrfCookie(res);

  // Always 204, whether or not there was a session to end — a client that has
  // lost its token still needs logout to look like it worked.
  res.status(204).send();
};

export const me = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const user = await userRepository.findById(actor.id);
  if (!user) throw AppError.unauthorized();

  res.json({
    success: true,
    data: { ...user, officerId: actor.officerId },
  });
};

export const changePassword = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const { currentPassword, newPassword } = req.body as {
    currentPassword: string;
    newPassword: string;
  };

  await authService.changePassword({ actor, currentPassword, newPassword });

  // Every session was revoked as part of the change, so the client must sign
  // in again with the new password.
  clearRefreshCookie(res);
  clearCsrfCookie(res);

  res.json({
    success: true,
    data: { message: 'Password updated. Please sign in again.' },
  });
};

export const createStaff = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const body = req.body as {
    username: string;
    fullName: string;
    email: string;
    password: string;
    role: Role;
    departmentId: number;
  };

  const user = await authService.createStaffAccount({ actor, ...body });

  res.status(201).json({ success: true, data: user });
};
