import * as auditRepository from '../repositories/auditRepository';
import type { AuditWriteInput } from '../repositories/auditRepository';
import { logger } from '../config/logger';
import { sha256 } from '../utils/crypto';
import type { AuditAction, AuthenticatedActor, Paginated } from '../types';

/**
 * IP addresses are hashed before they touch storage. We keep enough to
 * correlate abuse from a single source without holding an identifier that
 * could be used to trace a person.
 */
export const hashIp = (ip: string | undefined): string | null => (ip ? sha256(ip) : null);

/**
 * Audit writes must never break the request they describe. A failure to record
 * is logged loudly but does not turn a successful action into a 500.
 */
export const record = async (input: AuditWriteInput): Promise<void> => {
  try {
    await auditRepository.write(input);
  } catch (err) {
    logger.error({ err, action: input.action }, 'Failed to write audit entry');
  }
};

export const recordForActor = (
  actor: AuthenticatedActor,
  action: AuditAction,
  rest: Omit<AuditWriteInput, 'action' | 'actorId' | 'actorLabel'> = {},
): Promise<void> =>
  record({
    action,
    actorId: actor.id,
    actorLabel: `${actor.username} (${actor.role})`,
    ...rest,
  });

export const list = (params: {
  page: number;
  pageSize: number;
  action?: string;
}): Promise<Paginated<auditRepository.AuditEntry>> => auditRepository.list(params);
