import type { PoolClient } from 'pg';
import { query } from '../config/database';
import type { Officer } from '../types';

interface OfficerRow {
  id: number;
  user_id: number;
  name: string;
  department_id: number | null;
  department_name: string | null;
  is_available: boolean;
  email: string;
  username: string;
  is_active: boolean;
}

const toOfficer = (row: OfficerRow): Officer => ({
  id: row.id,
  userId: row.user_id,
  name: row.name,
  departmentId: row.department_id,
  departmentName: row.department_name,
  isAvailable: row.is_available,
  email: row.email,
  username: row.username,
  isActive: row.is_active,
});

const BASE_SELECT = `
  SELECT o.id, o.user_id, o.name, o.department_id, o.is_available,
         d.name AS department_name, u.email, u.username, u.is_active
    FROM officers o
    JOIN users u       ON u.id = o.user_id
    LEFT JOIN departments d ON d.id = o.department_id
`;

export const create = async (
  client: PoolClient,
  data: { userId: number; name: string; departmentId: number },
): Promise<number> => {
  const { rows } = await client.query<{ id: number }>(
    `INSERT INTO officers (user_id, name, department_id) VALUES ($1, $2, $3) RETURNING id`,
    [data.userId, data.name, data.departmentId],
  );
  return (rows[0] as { id: number }).id;
};

export const findById = async (id: number): Promise<Officer | null> => {
  const { rows } = await query<OfficerRow>(`${BASE_SELECT} WHERE o.id = $1`, [id]);
  return rows[0] ? toOfficer(rows[0]) : null;
};

export const findByUserId = async (userId: number): Promise<Officer | null> => {
  const { rows } = await query<OfficerRow>(`${BASE_SELECT} WHERE o.user_id = $1`, [userId]);
  return rows[0] ? toOfficer(rows[0]) : null;
};

/**
 * The list a public reporter sees when choosing who to route their case to.
 * Deactivated accounts are excluded so a reporter cannot assign a case to a
 * person who has left the organisation.
 */
export const listAvailable = async (): Promise<Officer[]> => {
  const { rows } = await query<OfficerRow>(
    `${BASE_SELECT} WHERE o.is_available = TRUE AND u.is_active = TRUE ORDER BY o.name`,
  );
  return rows.map(toOfficer);
};

export const listAll = async (): Promise<Officer[]> => {
  const { rows } = await query<OfficerRow>(`${BASE_SELECT} ORDER BY o.name`);
  return rows.map(toOfficer);
};

export const setAvailability = async (id: number, isAvailable: boolean): Promise<void> => {
  await query('UPDATE officers SET is_available = $2 WHERE id = $1', [id, isAvailable]);
};
