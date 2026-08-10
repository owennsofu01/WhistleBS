import type { Request, Response } from 'express';
import * as reportService from '../services/reportService';
import { requireActor } from '../middleware/authenticate';
import { sanitiseFileName } from '../utils/fileSignature';
import type { ReportStatus } from '../types';

export const submit = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as {
    category: string;
    description: string;
    anonymous: boolean;
    name?: string;
    email?: string;
    personInvolved?: string;
    assignedOfficerId: number | null;
  };

  const result = await reportService.submit(
    {
      category: body.category,
      description: body.description,
      isAnonymous: body.anonymous,
      reporterName: body.name ?? null,
      reporterEmail: body.email ?? null,
      personInvolved: body.personInvolved ?? null,
      assignedOfficerId: body.assignedOfficerId,
    },
    (req.files as Express.Multer.File[] | undefined) ?? [],
  );

  // The tracking code appears in this response and nowhere else, ever again.
  res.status(201).json({ success: true, data: result });
};

export const track = async (req: Request, res: Response): Promise<void> => {
  const { code } = req.params as { code: string };
  const report = await reportService.trackByCode(code);
  res.json({ success: true, data: report });
};

export const list = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const q = req.query as unknown as {
    page: number;
    pageSize: number;
    status?: ReportStatus;
    category?: string;
    search?: string;
  };

  const result = await reportService.list(actor, q);
  res.json({ success: true, data: result });
};

export const summary = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  res.json({ success: true, data: await reportService.summary(actor) });
};

export const analytics = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  res.json({ success: true, data: await reportService.analytics(actor) });
};

export const getById = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const { id } = req.params as unknown as { id: number };
  res.json({ success: true, data: await reportService.getById(actor, id) });
};

export const updateStatus = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const { id } = req.params as unknown as { id: number };
  const { status, note } = req.body as { status: ReportStatus; note?: string };

  const updated = await reportService.updateStatus({ actor, reportId: id, status, note });
  res.json({ success: true, data: updated });
};

export const transfer = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const { id } = req.params as unknown as { id: number };
  const { toOfficerId, note } = req.body as { toOfficerId: number; note?: string };

  const updated = await reportService.transfer({ actor, reportId: id, toOfficerId, note });
  res.json({ success: true, data: updated });
};

export const downloadFile = async (req: Request, res: Response): Promise<void> => {
  const actor = requireActor(req);
  const { id } = req.params as unknown as { id: number };

  const { buffer, fileName, mimeType } = await reportService.downloadFile(actor, id);

  // `attachment` plus a locked-down CSP means a malicious file cannot execute
  // in the context of our origin even if one slipped past validation.
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Length', buffer.length);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${sanitiseFileName(fileName).replace(/"/g, '')}"`,
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  res.setHeader('Cache-Control', 'private, no-store');

  res.send(buffer);
};
