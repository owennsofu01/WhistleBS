import type { Request, Response } from 'express';
import * as referenceRepository from '../repositories/referenceRepository';
import * as officerRepository from '../repositories/officerRepository';
import * as auditService from '../services/auditService';
import { requireActor } from '../middleware/authenticate';
import { AppError } from '../utils/AppError';

/**
 * Reference data a public reporter needs to fill in the form. Officer records
 * are projected down to id/name/department only — email and account state are
 * staff information and are not exposed to anonymous callers.
 */
export const listPublicOfficers = async (_req: Request, res: Response): Promise<void> => {
  const officers = await officerRepository.listAvailable();
  res.json({
    success: true,
    data: officers.map((o) => ({
      id: o.id,
      name: o.name,
      department: o.departmentName,
    })),
  });
};

export const listPublicCategories = async (_req: Request, res: Response): Promise<void> => {
  const categories = await referenceRepository.listCategories(true);
  res.json({
    success: true,
    data: categories.map((c) => ({ id: c.id, name: c.name, description: c.description })),
  });
};

export const listDepartments = async (_req: Request, res: Response): Promise<void> => {
  res.json({ success: true, data: await referenceRepository.listDepartments(true) });
};

export const listCategories = async (_req: Request, res: Response): Promise<void> => {
  res.json({ success: true, data: await referenceRepository.listCategories(false) });
};

export const createCategory = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const { name, description } = req.body as { name: string; description?: string };

  if (await referenceRepository.categoryExists(name)) {
    throw AppError.conflict('That category already exists.');
  }

  const category = await referenceRepository.createCategory(name, description ?? null);
  await auditService.recordForActor(actor, 'category.created', {
    targetType: 'category',
    targetId: category.id,
    metadata: { name: category.name },
  });

  res.status(201).json({ success: true, data: category });
};

export const deleteCategory = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const { id } = req.params as unknown as { id: number };

  const removed = await referenceRepository.deactivateCategory(id);
  if (!removed) throw AppError.notFound('That category does not exist.');

  await auditService.recordForActor(actor, 'category.deleted', {
    targetType: 'category',
    targetId: id,
  });

  res.status(204).send();
};

export const createDepartment = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const { name } = req.body as { name: string };

  const department = await referenceRepository.createDepartment(name);
  await auditService.recordForActor(actor, 'department.created', {
    targetType: 'department',
    targetId: department.id,
    metadata: { name: department.name },
  });

  res.status(201).json({ success: true, data: department });
};

export const listOfficers = async (_req: Request, res: Response): Promise<void> => {
  res.json({ success: true, data: await officerRepository.listAll() });
};
