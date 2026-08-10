import { query } from '../config/database';
import type { AuditAction, Paginated } from '../types';

export interface AuditEntry {
  id: string;
  action: AuditAction;
  actorId: number | null;
  actorLabel: string | null;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AuditWriteInput {
  action: AuditAction;
  actorId?: number | null;
  actorLabel?: string | null;
  targetType?: string | null;
  targetId?: string | number | null;
  metadata?: Record<string, unknown>;
  /**
   * Hashed, never the raw address. Reporter-facing routes pass null: recording
   * where a report came from would undermine the anonymity we promise.
   */
  ipHash?: string | null;
}

export const write = async (input: AuditWriteInput): Promise<void> => {
  await query(
    `INSERT INTO audit_log (action, actor_id, actor_label, target_type, target_id, metadata, ip_hash)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
    [
      input.action,
      input.actorId ?? null,
      input.actorLabel ?? null,
      input.targetType ?? null,
      input.targetId != null ? String(input.targetId) : null,
      JSON.stringify(input.metadata ?? {}),
      input.ipHash ?? null,
    ],
  );
};

export const list = async (params: {
  page: number;
  pageSize: number;
  action?: string;
}): Promise<Paginated<AuditEntry>> => {
  const filters: string[] = [];
  const values: unknown[] = [];

  if (params.action) {
    values.push(params.action);
    filters.push(`action = $${values.length}`);
  }
  const where = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';

  const countResult = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM audit_log ${where}`,
    values,
  );
  const total = Number(countResult.rows[0]?.count ?? 0);

  const { rows } = await query<{
    id: string;
    action: AuditAction;
    actor_id: number | null;
    actor_label: string | null;
    target_type: string | null;
    target_id: string | null;
    metadata: Record<string, unknown>;
    created_at: Date;
  }>(
    `SELECT id, action, actor_id, actor_label, target_type, target_id, metadata, created_at
       FROM audit_log ${where}
      ORDER BY created_at DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, params.pageSize, (params.page - 1) * params.pageSize],
  );

  return {
    items: rows.map((r) => ({
      id: r.id,
      action: r.action,
      actorId: r.actor_id,
      actorLabel: r.actor_label,
      targetType: r.target_type,
      targetId: r.target_id,
      metadata: r.metadata,
      createdAt: r.created_at.toISOString(),
    })),
    page: params.page,
    pageSize: params.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
  };
};
