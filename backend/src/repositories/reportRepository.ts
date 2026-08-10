import type { PoolClient } from 'pg';
import { query } from '../config/database';
import { decryptNullable } from '../utils/crypto';
import type {
  EvidenceFile,
  Paginated,
  Report,
  ReportDetail,
  ReportStatus,
  ReportSummary,
  StatusHistoryEntry,
} from '../types';

interface ReportRow {
  id: number;
  tracking_code_last4: string;
  category: string;
  description: string;
  is_anonymous: boolean;
  reporter_name_enc: string | null;
  reporter_email_enc: string | null;
  person_involved: string | null;
  status: ReportStatus;
  assigned_officer_id: number | null;
  assigned_officer_name: string | null;
  department_id: number | null;
  department_name: string | null;
  file_count: string | number;
  created_at: Date;
  updated_at: Date;
}

/**
 * Decrypts complainant identity only at the moment a row is mapped for a
 * caller that has already passed authorisation. `includeIdentity: false` is
 * used for list views so PII is not decrypted en masse just to be discarded.
 */
const toReport = (row: ReportRow, includeIdentity: boolean): Report => ({
  id: row.id,
  trackingCodeLast4: row.tracking_code_last4,
  category: row.category,
  description: row.description,
  isAnonymous: row.is_anonymous,
  reporterName: includeIdentity ? decryptNullable(row.reporter_name_enc) : null,
  reporterEmail: includeIdentity ? decryptNullable(row.reporter_email_enc) : null,
  personInvolved: row.person_involved,
  status: row.status,
  assignedOfficerId: row.assigned_officer_id,
  assignedOfficerName: row.assigned_officer_name,
  departmentId: row.department_id,
  departmentName: row.department_name,
  fileCount: Number(row.file_count ?? 0),
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});

const BASE_SELECT = `
  SELECT r.id, r.tracking_code_last4, r.category, r.description, r.is_anonymous,
         r.reporter_name_enc, r.reporter_email_enc, r.person_involved, r.status,
         r.assigned_officer_id, r.department_id, r.created_at, r.updated_at,
         o.name AS assigned_officer_name,
         d.name AS department_name,
         (SELECT COUNT(*) FROM report_files f WHERE f.report_id = r.id) AS file_count
    FROM reports r
    LEFT JOIN officers o    ON o.id = r.assigned_officer_id
    LEFT JOIN departments d ON d.id = r.department_id
`;

export interface CreateReportInput {
  trackingCodeHash: string;
  trackingCodeLast4: string;
  category: string;
  description: string;
  isAnonymous: boolean;
  reporterNameEnc: string | null;
  reporterEmailEnc: string | null;
  personInvolved: string | null;
  assignedOfficerId: number | null;
  departmentId: number | null;
}

export const create = async (client: PoolClient, input: CreateReportInput): Promise<number> => {
  const { rows } = await client.query<{ id: number }>(
    `INSERT INTO reports
       (tracking_code_hash, tracking_code_last4, category, description, is_anonymous,
        reporter_name_enc, reporter_email_enc, person_involved,
        assigned_officer_id, department_id, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'Submitted')
     RETURNING id`,
    [
      input.trackingCodeHash,
      input.trackingCodeLast4,
      input.category,
      input.description,
      input.isAnonymous,
      input.reporterNameEnc,
      input.reporterEmailEnc,
      input.personInvolved,
      input.assignedOfficerId,
      input.departmentId,
    ],
  );
  return (rows[0] as { id: number }).id;
};

export const findById = async (id: number, includeIdentity: boolean): Promise<Report | null> => {
  const { rows } = await query<ReportRow>(`${BASE_SELECT} WHERE r.id = $1`, [id]);
  return rows[0] ? toReport(rows[0], includeIdentity) : null;
};

export const findByTrackingHash = async (
  trackingCodeHash: string,
  includeIdentity: boolean,
): Promise<Report | null> => {
  const { rows } = await query<ReportRow>(`${BASE_SELECT} WHERE r.tracking_code_hash = $1`, [
    trackingCodeHash,
  ]);
  return rows[0] ? toReport(rows[0], includeIdentity) : null;
};

export interface ListFilters {
  /** When set, only this officer's cases are returned — the authorisation boundary. */
  officerId?: number | null;
  status?: ReportStatus;
  category?: string;
  search?: string;
  page: number;
  pageSize: number;
}

/**
 * Filters are appended as bound parameters. `search` matches the visible last-4
 * of the tracking code and the category only — never the description, so a
 * broad search cannot be used to trawl report contents.
 */
export const list = async (
  filters: ListFilters,
  includeIdentity: boolean,
): Promise<Paginated<Report>> => {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.officerId !== undefined && filters.officerId !== null) {
    params.push(filters.officerId);
    conditions.push(`r.assigned_officer_id = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    conditions.push(`r.status = $${params.length}`);
  }
  if (filters.category) {
    params.push(filters.category);
    conditions.push(`r.category = $${params.length}`);
  }
  if (filters.search) {
    params.push(`%${filters.search.toUpperCase()}%`);
    conditions.push(`(UPPER(r.tracking_code_last4) LIKE $${params.length}
                      OR UPPER(r.category) LIKE $${params.length})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM reports r ${where}`,
    params,
  );
  const total = Number(countResult.rows[0]?.count ?? 0);

  const offset = (filters.page - 1) * filters.pageSize;
  const { rows } = await query<ReportRow>(
    `${BASE_SELECT} ${where}
     ORDER BY r.created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, filters.pageSize, offset],
  );

  return {
    items: rows.map((r) => toReport(r, includeIdentity)),
    page: filters.page,
    pageSize: filters.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
  };
};

/** Aggregated in SQL rather than by loading every row and counting in JS. */
export const summary = async (officerId: number | null): Promise<ReportSummary> => {
  const { rows } = await query<Record<string, string>>(
    `SELECT
       COUNT(*)::text                                                      AS total,
       COUNT(*) FILTER (WHERE status = 'Submitted')::text                  AS submitted,
       COUNT(*) FILTER (WHERE status = 'Under Review')::text               AS under_review,
       COUNT(*) FILTER (WHERE status = 'Under Investigation')::text        AS under_investigation,
       COUNT(*) FILTER (WHERE status = 'Escalated')::text                  AS escalated,
       COUNT(*) FILTER (WHERE status = 'Resolved')::text                   AS resolved,
       COUNT(*) FILTER (WHERE status = 'Closed')::text                     AS closed,
       COUNT(*) FILTER (WHERE is_anonymous)::text                          AS anonymous
     FROM reports
     WHERE ($1::int IS NULL OR assigned_officer_id = $1)`,
    [officerId],
  );
  const r = rows[0] ?? {};
  const n = (k: string) => Number(r[k] ?? 0);
  return {
    total: n('total'),
    submitted: n('submitted'),
    underReview: n('under_review'),
    underInvestigation: n('under_investigation'),
    escalated: n('escalated'),
    resolved: n('resolved'),
    closed: n('closed'),
    anonymous: n('anonymous'),
  };
};

export const countByCategory = async (
  officerId: number | null,
): Promise<Array<{ category: string; count: number }>> => {
  const { rows } = await query<{ category: string; count: string }>(
    `SELECT category, COUNT(*)::text AS count
       FROM reports
      WHERE ($1::int IS NULL OR assigned_officer_id = $1)
      GROUP BY category
      ORDER BY COUNT(*) DESC`,
    [officerId],
  );
  return rows.map((r) => ({ category: r.category, count: Number(r.count) }));
};

export const countByMonth = async (
  officerId: number | null,
  months = 6,
): Promise<Array<{ month: string; count: number }>> => {
  const { rows } = await query<{ month: Date; count: string }>(
    `SELECT DATE_TRUNC('month', created_at) AS month, COUNT(*)::text AS count
       FROM reports
      WHERE created_at >= DATE_TRUNC('month', NOW()) - ($2::int - 1) * INTERVAL '1 month'
        AND ($1::int IS NULL OR assigned_officer_id = $1)
      GROUP BY 1
      ORDER BY 1`,
    [officerId, months],
  );
  return rows.map((r) => ({ month: r.month.toISOString().slice(0, 7), count: Number(r.count) }));
};

export const updateStatus = async (
  client: PoolClient,
  reportId: number,
  status: ReportStatus,
): Promise<void> => {
  await client.query('UPDATE reports SET status = $2 WHERE id = $1', [reportId, status]);
};

export const reassign = async (
  client: PoolClient,
  reportId: number,
  officerId: number,
  departmentId: number | null,
): Promise<void> => {
  await client.query(
    'UPDATE reports SET assigned_officer_id = $2, department_id = $3 WHERE id = $1',
    [reportId, officerId, departmentId],
  );
};

/* ---------------------------------------------------------------- files --- */

interface FileRow {
  id: number;
  report_id: number;
  original_name: string;
  mime_type: string;
  size_bytes: string;
  checksum: string;
  created_at: Date;
}

const toFile = (row: FileRow): EvidenceFile => ({
  id: row.id,
  reportId: row.report_id,
  originalName: row.original_name,
  mimeType: row.mime_type,
  sizeBytes: Number(row.size_bytes),
  checksum: row.checksum,
  createdAt: row.created_at.toISOString(),
});

export const addFile = async (
  client: PoolClient,
  file: {
    reportId: number;
    storageKey: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    checksum: string;
  },
): Promise<void> => {
  await client.query(
    `INSERT INTO report_files (report_id, storage_key, original_name, mime_type, size_bytes, checksum)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      file.reportId,
      file.storageKey,
      file.originalName,
      file.mimeType,
      file.sizeBytes,
      file.checksum,
    ],
  );
};

export const listFiles = async (reportId: number): Promise<EvidenceFile[]> => {
  const { rows } = await query<FileRow>(
    `SELECT id, report_id, original_name, mime_type, size_bytes, checksum, created_at
       FROM report_files WHERE report_id = $1 ORDER BY created_at`,
    [reportId],
  );
  return rows.map(toFile);
};

/**
 * The storage key is never sent to a client; a download is requested by file id
 * and the key is resolved here after the caller's access to the parent report
 * has been checked.
 */
export const findFileForDownload = async (
  fileId: number,
): Promise<(EvidenceFile & { storageKey: string }) | null> => {
  const { rows } = await query<FileRow & { storage_key: string }>(
    `SELECT id, report_id, storage_key, original_name, mime_type, size_bytes, checksum, created_at
       FROM report_files WHERE id = $1`,
    [fileId],
  );
  const row = rows[0];
  return row ? { ...toFile(row), storageKey: row.storage_key } : null;
};

/* -------------------------------------------------------------- history --- */

interface HistoryRow {
  id: number;
  status: ReportStatus;
  note: string | null;
  updated_by_name: string | null;
  created_at: Date;
}

export const addHistory = async (
  client: PoolClient,
  entry: {
    reportId: number;
    status: string;
    note: string | null;
    updatedBy: number | null;
    updatedByName: string | null;
  },
): Promise<void> => {
  await client.query(
    `INSERT INTO status_history (report_id, status, note, updated_by, updated_by_name)
     VALUES ($1, $2, $3, $4, $5)`,
    [entry.reportId, entry.status, entry.note, entry.updatedBy, entry.updatedByName],
  );
};

export const listHistory = async (reportId: number): Promise<StatusHistoryEntry[]> => {
  const { rows } = await query<HistoryRow>(
    `SELECT id, status, note, updated_by_name, created_at
       FROM status_history WHERE report_id = $1 ORDER BY created_at ASC`,
    [reportId],
  );
  return rows.map((r) => ({
    id: r.id,
    status: r.status,
    note: r.note,
    updatedByName: r.updated_by_name,
    createdAt: r.created_at.toISOString(),
  }));
};

export const withDetail = async (
  report: Report,
): Promise<ReportDetail> => ({
  ...report,
  files: await listFiles(report.id),
  history: await listHistory(report.id),
});
