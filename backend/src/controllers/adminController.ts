import type { Request, Response } from 'express';
import * as userRepository from '../repositories/userRepository';
import * as auditService from '../services/auditService';
import { requireActor } from '../middleware/authenticate';
import { AppError } from '../utils/AppError';

export const listUsers = async (_req: Request, res: Response): Promise<void> => {
  res.json({ success: true, data: await userRepository.listAll() });
};

export const setUserActive = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const { id } = req.params as unknown as { id: number };
  const { isActive } = req.body as { isActive: boolean };

  // Without this an admin can lock themselves out and leave the system with no
  // way in short of direct database access.
  if (id === actor.id && !isActive) {
    throw AppError.badRequest('You cannot deactivate your own account.');
  }

  const user = await userRepository.setActive(id, isActive);
  if (!user) throw AppError.notFound('That user does not exist.');

  await auditService.recordForActor(actor, isActive ? 'user.updated' : 'user.deactivated', {
    targetType: 'user',
    targetId: id,
    metadata: { isActive },
  });

  res.json({ success: true, data: user });
};

export const listAudit = async (req: Request, res: Response): Promise<void> => {
  const q = req.query as unknown as { page: number; pageSize: number; action?: string };
  res.json({ success: true, data: await auditService.list(q) });
};
