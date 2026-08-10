import { withTransaction } from '../config/database';
import { AppError } from '../utils/AppError';
import {
  encryptNullable,
  generateTrackingCode,
  hashTrackingCode,
  normaliseTrackingCode,
} from '../utils/crypto';
import * as reportRepository from '../repositories/reportRepository';
import * as officerRepository from '../repositories/officerRepository';
import * as referenceRepository from '../repositories/referenceRepository';
import * as fileStorage from './fileStorageService';
import * as auditService from './auditService';
import type {
  AuthenticatedActor,
  Paginated,
  PublicReportStatus,
  Report,
  ReportDetail,
  ReportStatus,
  ReportSummary,
} from '../types';

export interface SubmitReportInput {
  category: string;
  description: string;
  isAnonymous: boolean;
  reporterName?: string | null;
  reporterEmail?: string | null;
  personInvolved?: string | null;
  assignedOfficerId?: number | null;
}

export interface SubmitReportResult {
  /** Shown to the reporter exactly once; only its hash is stored. */
  trackingCode: string;
  status: ReportStatus;
  createdAt: string;
  fileCount: number;
}

/**
 * Submitting is public and unauthenticated by design — requiring an account to
 * report wrongdoing defeats the purpose. Everything else is locked down.
 */
export const submit = async (
  input: SubmitReportInput,
  files: Express.Multer.File[],
): Promise<SubmitReportResult> => {
  const category = input.category.trim();
  if (!(await referenceRepository.categoryExists(category))) {
    throw AppError.badRequest('Please choose a valid category.');
  }

  let departmentId: number | null = null;
  if (input.assignedOfficerId) {
    const officer = await officerRepository.findById(input.assignedOfficerId);
    if (!officer || !officer.isAvailable || !officer.isActive) {
      throw AppError.badRequest('The selected officer is not available to receive reports.');
    }
    // Derived server-side. The old client sent `department_id` itself, which
    // let a submitter route a case to any department they liked.
    departmentId = officer.departmentId;
  }

  // An anonymous report must not carry identity even if the client sent it.
  const isAnonymous = input.isAnonymous;
  const reporterName = isAnonymous ? null : input.reporterName?.trim() || null;
  const reporterEmail = isAnonymous ? null : input.reporterEmail?.trim().toLowerCase() || null;

  const trackingCode = generateTrackingCode();

  // Validate and write every file before opening the transaction, so a rejected
  // attachment does not leave a half-written report behind.
  const stored: fileStorage.StoredFile[] = [];
  try {
    for (const file of files) {
      stored.push(await fileStorage.storeUpload(file));
    }

    const reportId = await withTransaction(async (client) => {
      const id = await reportRepository.create(client, {
        trackingCodeHash: hashTrackingCode(trackingCode),
        trackingCodeLast4: trackingCode.slice(-4),
        category,
        description: input.description.trim(),
        isAnonymous,
        reporterNameEnc: encryptNullable(reporterName),
        reporterEmailEnc: encryptNullable(reporterEmail),
        personInvolved: input.personInvolved?.trim() || null,
        assignedOfficerId: input.assignedOfficerId ?? null,
        departmentId,
      });

      for (const file of stored) {
        await reportRepository.addFile(client, { reportId: id, ...file });
      }

      await reportRepository.addHistory(client, {
        reportId: id,
        status: 'Submitted',
        note: 'Report received.',
        updatedBy: null,
        updatedByName: null,
      });

      return id;
    });

    // No ipHash and no report contents: the audit trail records that a report
    // exists, never anything that could identify who filed it.
    await auditService.record({
      action: 'report.created',
      targetType: 'report',
      targetId: reportId,
      metadata: { category, anonymous: isAnonymous, files: stored.length },
      ipHash: null,
    });

    const created = await reportRepository.findById(reportId, false);

    return {
      trackingCode,
      status: created?.status ?? 'Submitted',
      createdAt: created?.createdAt ?? new Date().toISOString(),
      fileCount: stored.length,
    };
  } catch (err) {
    await fileStorage.removeStoredFiles(stored.map((s) => s.storageKey));
    throw err;
  }
};

/**
 * The reporter-facing status lookup. Returns a deliberately narrow projection:
 * no description, no complainant details, no internal notes. Possession of a
 * tracking code proves you filed the report, not that you are staff.
 */
export const trackByCode = async (code: string): Promise<PublicReportStatus> => {
  const normalised = normaliseTrackingCode(code);
  const report = await reportRepository.findByTrackingHash(hashTrackingCode(normalised), false);

  if (!report) throw AppError.notFound('No report matches that tracking code.');

  const history = await reportRepository.listHistory(report.id);

  return {
    trackingCodeLast4: report.trackingCodeLast4,
    category: report.category,
    status: report.status,
    departmentName: report.departmentName,
    assignedOfficerName: report.assignedOfficerName,
    fileCount: report.fileCount,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
    history: history.map((h) => ({ status: h.status, note: h.note, createdAt: h.createdAt })),
  };
};

/**
 * The single authorisation rule for case data: an admin sees everything, an
 * officer sees only cases assigned to them. Returning `null` here means
 * "no scope restriction".
 */
const scopeFor = (actor: AuthenticatedActor): number | null => {
  if (actor.role === 'admin') return null;
  if (actor.officerId == null) {
    throw AppError.forbidden('Your account is not linked to an officer profile.');
  }
  return actor.officerId;
};

export const list = async (
  actor: AuthenticatedActor,
  filters: { status?: ReportStatus; category?: string; search?: string; page: number; pageSize: number },
): Promise<Paginated<Report>> =>
  reportRepository.list({ ...filters, officerId: scopeFor(actor) }, actor.role === 'admin');

export const summary = (actor: AuthenticatedActor): Promise<ReportSummary> =>
  reportRepository.summary(scopeFor(actor));

export const analytics = async (
  actor: AuthenticatedActor,
): Promise<{
  summary: ReportSummary;
  byCategory: Array<{ category: string; count: number }>;
  byMonth: Array<{ month: string; count: number }>;
}> => {
  const scope = scopeFor(actor);
  const [summaryData, byCategory, byMonth] = await Promise.all([
    reportRepository.summary(scope),
    reportRepository.countByCategory(scope),
    reportRepository.countByMonth(scope),
  ]);
  return { summary: summaryData, byCategory, byMonth };
};

/**
 * Loads a report the actor is allowed to see. The scope check happens against
 * the fetched row rather than being pushed into the query, so an officer who
 * guesses another case's id gets 403 rather than a silent empty result.
 */
const loadAuthorised = async (
  actor: AuthenticatedActor,
  reportId: number,
): Promise<Report> => {
  const report = await reportRepository.findById(reportId, actor.role === 'admin');
  if (!report) throw AppError.notFound('That report does not exist.');

  const scope = scopeFor(actor);
  if (scope !== null && report.assignedOfficerId !== scope) {
    throw AppError.forbidden('This case is not assigned to you.');
  }
  return report;
};

export const getById = async (
  actor: AuthenticatedActor,
  reportId: number,
): Promise<ReportDetail> => {
  const report = await loadAuthorised(actor, reportId);
  const detail = await reportRepository.withDetail(report);

  await auditService.recordForActor(actor, 'report.viewed', {
    targetType: 'report',
    targetId: reportId,
  });

  return detail;
};

export const updateStatus = async (params: {
  actor: AuthenticatedActor;
  reportId: number;
  status: ReportStatus;
  note?: string | null;
}): Promise<ReportDetail> => {
  const report = await loadAuthorised(params.actor, params.reportId);

  if (report.status === params.status) {
    throw AppError.badRequest(`This case is already marked "${params.status}".`);
  }

  await withTransaction(async (client) => {
    await reportRepository.updateStatus(client, report.id, params.status);
    await reportRepository.addHistory(client, {
      reportId: report.id,
      status: params.status,
      note: params.note?.trim() || null,
      updatedBy: params.actor.id,
      updatedByName: params.actor.username,
    });
  });

  await auditService.recordForActor(params.actor, 'report.status.changed', {
    targetType: 'report',
    targetId: report.id,
    metadata: { from: report.status, to: params.status },
  });

  const updated = await reportRepository.findById(report.id, params.actor.role === 'admin');
  return reportRepository.withDetail(updated as Report);
};

export const transfer = async (params: {
  actor: AuthenticatedActor;
  reportId: number;
  toOfficerId: number;
  note?: string | null;
}): Promise<ReportDetail> => {
  const report = await loadAuthorised(params.actor, params.reportId);

  if (report.assignedOfficerId === params.toOfficerId) {
    throw AppError.badRequest('This case is already assigned to that officer.');
  }

  const target = await officerRepository.findById(params.toOfficerId);
  if (!target || !target.isActive) {
    throw AppError.badRequest('The selected officer cannot receive cases.');
  }

  await withTransaction(async (client) => {
    await reportRepository.reassign(client, report.id, target.id, target.departmentId);
    await reportRepository.addHistory(client, {
      reportId: report.id,
      status: report.status,
      note: `Transferred to ${target.name}${params.note ? ` — ${params.note.trim()}` : ''}`,
      updatedBy: params.actor.id,
      updatedByName: params.actor.username,
    });
  });

  await auditService.recordForActor(params.actor, 'report.transferred', {
    targetType: 'report',
    targetId: report.id,
    metadata: { fromOfficerId: report.assignedOfficerId, toOfficerId: target.id },
  });

  const updated = await reportRepository.findById(report.id, params.actor.role === 'admin');
  return reportRepository.withDetail(updated as Report);
};

export const downloadFile = async (
  actor: AuthenticatedActor,
  fileId: number,
): Promise<{ buffer: Buffer; fileName: string; mimeType: string }> => {
  const file = await reportRepository.findFileForDownload(fileId);
  if (!file) throw AppError.notFound('That file does not exist.');

  // Authorisation is checked against the file's parent report, not the file id.
  await loadAuthorised(actor, file.reportId);

  const buffer = await fileStorage.readStoredFile(file.storageKey, file.checksum);

  await auditService.recordForActor(actor, 'report.file.downloaded', {
    targetType: 'report_file',
    targetId: file.id,
    metadata: { reportId: file.reportId },
  });

  return { buffer, fileName: file.originalName, mimeType: file.mimeType };
};
