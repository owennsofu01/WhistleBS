import type { PoolClient } from 'pg';
import { query } from '../config/database';
import type { Role, User, UserWithSecret } from '../types';

interface UserRow {
  id: number;
  username: string;
  email: string;
  role: Role;
  is_active: boolean;
  must_change_password: boolean;
  last_login_at: Date | null;
  created_at: Date;
}

interface UserSecretRow extends UserRow {
  password_hash: string;
  failed_login_attempts: number;
  locked_until: Date | null;
}

const toUser = (row: UserRow): User => ({
  id: row.id,
  username: row.username,
  email: row.email,
  role: row.role,
  isActive: row.is_active,
  mustChangePassword: row.must_change_password,
  lastLoginAt: row.last_login_at?.toISOString() ?? null,
  createdAt: row.created_at.toISOString(),
});

const toUserWithSecret = (row: UserSecretRow): UserWithSecret => ({
  ...toUser(row),
  passwordHash: row.password_hash,
  failedLoginAttempts: row.failed_login_attempts,
  lockedUntil: row.locked_until?.toISOString() ?? null,
});

const PUBLIC_COLUMNS = `
  id, username, email, role, is_active, must_change_password, last_login_at, created_at
`;

/**
 * Looked up case-insensitively against both username and email, matching the
 * unique indexes so a user cannot register a casing variant of an existing
 * account and then be treated as a different identity here.
 */
export const findByIdentifier = async (identifier: string): Promise<UserWithSecret | null> => {
  const { rows } = await query<UserSecretRow>(
    `SELECT ${PUBLIC_COLUMNS}, password_hash, failed_login_attempts, locked_until
       FROM users
      WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)
      LIMIT 1`,
    [identifier],
  );
  return rows[0] ? toUserWithSecret(rows[0]) : null;
};

export const findById = async (id: number): Promise<User | null> => {
  const { rows } = await query<UserRow>(
    `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`,
    [id],
  );
  return rows[0] ? toUser(rows[0]) : null;
};

export const findByIdWithSecret = async (id: number): Promise<UserWithSecret | null> => {
  const { rows } = await query<UserSecretRow>(
    `SELECT ${PUBLIC_COLUMNS}, password_hash, failed_login_attempts, locked_until
       FROM users WHERE id = $1`,
    [id],
  );
  return rows[0] ? toUserWithSecret(rows[0]) : null;
};

export const existsByUsernameOrEmail = async (
  username: string,
  email: string,
): Promise<boolean> => {
  const { rows } = await query<{ exists: boolean }>(
    `SELECT EXISTS(
       SELECT 1 FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($2)
     ) AS exists`,
    [username, email],
  );
  return rows[0]?.exists ?? false;
};

export const create = async (
  client: PoolClient,
  data: { username: string; email: string; passwordHash: string; role: Role },
): Promise<User> => {
  const { rows } = await client.query<UserRow>(
    `INSERT INTO users (username, email, password_hash, role, must_change_password)
     VALUES ($1, $2, $3, $4, TRUE)
     RETURNING ${PUBLIC_COLUMNS}`,
    [data.username, data.email, data.passwordHash, data.role],
  );
  return toUser(rows[0] as UserRow);
};

export const listAll = async (): Promise<Array<User & { officerName: string | null; departmentName: string | null }>> => {
  const { rows } = await query<UserRow & { officer_name: string | null; department_name: string | null }>(
    `SELECT u.id, u.username, u.email, u.role, u.is_active, u.must_change_password,
            u.last_login_at, u.created_at,
            o.name AS officer_name, d.name AS department_name
       FROM users u
       LEFT JOIN officers o    ON o.user_id = u.id
       LEFT JOIN departments d ON d.id = o.department_id
      ORDER BY u.created_at DESC`,
  );
  return rows.map((row) => ({
    ...toUser(row),
    officerName: row.officer_name,
    departmentName: row.department_name,
  }));
};

export const setActive = async (id: number, isActive: boolean): Promise<User | null> => {
  const { rows } = await query<UserRow>(
    `UPDATE users SET is_active = $2 WHERE id = $1 RETURNING ${PUBLIC_COLUMNS}`,
    [id, isActive],
  );
  return rows[0] ? toUser(rows[0]) : null;
};

export const recordSuccessfulLogin = async (id: number): Promise<void> => {
  await query(
    `UPDATE users
        SET last_login_at = NOW(), failed_login_attempts = 0, locked_until = NULL
      WHERE id = $1`,
    [id],
  );
};

/**
 * Increments the failure counter and locks the account once the threshold is
 * reached. Done in one statement so concurrent attempts cannot race past the
 * limit by reading a stale count.
 */
export const recordFailedLogin = async (
  id: number,
  maxAttempts: number,
  lockoutMinutes: number,
): Promise<{ attempts: number; lockedUntil: string | null }> => {
  const { rows } = await query<{ failed_login_attempts: number; locked_until: Date | null }>(
    `UPDATE users
        SET failed_login_attempts = failed_login_attempts + 1,
            locked_until = CASE
              WHEN failed_login_attempts + 1 >= $2 THEN NOW() + ($3 || ' minutes')::interval
              ELSE locked_until
            END
      WHERE id = $1
      RETURNING failed_login_attempts, locked_until`,
    [id, maxAttempts, String(lockoutMinutes)],
  );
  return {
    attempts: rows[0]?.failed_login_attempts ?? 0,
    lockedUntil: rows[0]?.locked_until?.toISOString() ?? null,
  };
};

export const updatePassword = async (id: number, passwordHash: string): Promise<void> => {
  await query(
    `UPDATE users
        SET password_hash = $2,
            must_change_password = FALSE,
            password_changed_at = NOW(),
            failed_login_attempts = 0,
            locked_until = NULL
      WHERE id = $1`,
    [id, passwordHash],
  );
};
