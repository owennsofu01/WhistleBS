import { query } from '../config/database';

/**
 * Refresh tokens are persisted as SHA-256 hashes. Storing them in clear would
 * mean a database read is equivalent to a valid session for every user.
 */

export interface StoredRefreshToken {
  id: number;
  userId: number;
  revokedAt: string | null;
  expiresAt: string;
  replacedBy: string | null;
}

export const storeRefreshToken = async (params: {
  userId: number;
  tokenHash: string;
  expiresAt: Date;
  userAgent: string | null;
}): Promise<void> => {
  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent)
     VALUES ($1, $2, $3, $4)`,
    [params.userId, params.tokenHash, params.expiresAt, params.userAgent?.slice(0, 255) ?? null],
  );
};

export const findRefreshToken = async (tokenHash: string): Promise<StoredRefreshToken | null> => {
  const { rows } = await query<{
    id: number;
    user_id: number;
    revoked_at: Date | null;
    expires_at: Date;
    replaced_by: string | null;
  }>(
    `SELECT id, user_id, revoked_at, expires_at, replaced_by
       FROM refresh_tokens WHERE token_hash = $1`,
    [tokenHash],
  );
  const row = rows[0];
  return row
    ? {
        id: row.id,
        userId: row.user_id,
        revokedAt: row.revoked_at?.toISOString() ?? null,
        expiresAt: row.expires_at.toISOString(),
        replacedBy: row.replaced_by,
      }
    : null;
};

export const rotateRefreshToken = async (
  oldHash: string,
  newHash: string,
): Promise<void> => {
  await query(
    `UPDATE refresh_tokens SET revoked_at = NOW(), replaced_by = $2 WHERE token_hash = $1`,
    [oldHash, newHash],
  );
};

export const revokeRefreshToken = async (tokenHash: string): Promise<void> => {
  await query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL',
    [tokenHash],
  );
};

/**
 * Called when an already-rotated token is presented again. That means either a
 * stolen token or a cloned session, so every session for the user is killed
 * rather than just the one token.
 */
export const revokeAllForUser = async (userId: number): Promise<number> => {
  const { rowCount } = await query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
    [userId],
  );
  return rowCount ?? 0;
};

export const revokeAccessToken = async (jti: string, expiresAt: Date): Promise<void> => {
  await query(
    `INSERT INTO revoked_tokens (jti, expires_at) VALUES ($1, $2)
     ON CONFLICT (jti) DO NOTHING`,
    [jti, expiresAt],
  );
};

export const isAccessTokenRevoked = async (jti: string): Promise<boolean> => {
  const { rows } = await query<{ exists: boolean }>(
    'SELECT EXISTS(SELECT 1 FROM revoked_tokens WHERE jti = $1) AS exists',
    [jti],
  );
  return rows[0]?.exists ?? false;
};

/** Expired rows carry no security value; pruning keeps the tables small. */
export const purgeExpired = async (): Promise<{ refresh: number; access: number }> => {
  const refresh = await query('DELETE FROM refresh_tokens WHERE expires_at < NOW()');
  const access = await query('DELETE FROM revoked_tokens WHERE expires_at < NOW()');
  return { refresh: refresh.rowCount ?? 0, access: access.rowCount ?? 0 };
};
