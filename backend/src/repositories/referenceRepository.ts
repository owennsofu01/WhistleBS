import { query } from '../config/database';
import type { Category, Department } from '../types';

/** Departments and categories — small, slow-changing reference data. */

export const listDepartments = async (activeOnly = true): Promise<Department[]> => {
  const { rows } = await query<{ id: number; name: string; is_active: boolean }>(
    `SELECT id, name, is_active FROM departments
      WHERE ($1::boolean = FALSE OR is_active = TRUE)
      ORDER BY name`,
    [activeOnly],
  );
  return rows.map((r) => ({ id: r.id, name: r.name, isActive: r.is_active }));
};

export const findDepartmentById = async (id: number): Promise<Department | null> => {
  const { rows } = await query<{ id: number; name: string; is_active: boolean }>(
    'SELECT id, name, is_active FROM departments WHERE id = $1',
    [id],
  );
  const row = rows[0];
  return row ? { id: row.id, name: row.name, isActive: row.is_active } : null;
};

export const createDepartment = async (name: string): Promise<Department> => {
  const { rows } = await query<{ id: number; name: string; is_active: boolean }>(
    'INSERT INTO departments (name) VALUES ($1) RETURNING id, name, is_active',
    [name],
  );
  const row = rows[0] as { id: number; name: string; is_active: boolean };
  return { id: row.id, name: row.name, isActive: row.is_active };
};

export const listCategories = async (activeOnly = true): Promise<Category[]> => {
  const { rows } = await query<{
    id: number;
    name: string;
    description: string | null;
    is_active: boolean;
  }>(
    `SELECT id, name, description, is_active FROM categories
      WHERE ($1::boolean = FALSE OR is_active = TRUE)
      ORDER BY name`,
    [activeOnly],
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    isActive: r.is_active,
  }));
};

export const createCategory = async (
  name: string,
  description: string | null,
): Promise<Category> => {
  const { rows } = await query<{
    id: number;
    name: string;
    description: string | null;
    is_active: boolean;
  }>(
    `INSERT INTO categories (name, description) VALUES ($1, $2)
     RETURNING id, name, description, is_active`,
    [name, description],
  );
  const row = rows[0] as { id: number; name: string; description: string | null; is_active: boolean };
  return { id: row.id, name: row.name, description: row.description, isActive: row.is_active };
};

/**
 * Categories are deactivated rather than deleted: existing reports reference
 * the category by name and their history must stay readable.
 */
export const deactivateCategory = async (id: number): Promise<boolean> => {
  const { rowCount } = await query('UPDATE categories SET is_active = FALSE WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
};

export const categoryExists = async (name: string): Promise<boolean> => {
  const { rows } = await query<{ exists: boolean }>(
    'SELECT EXISTS(SELECT 1 FROM categories WHERE LOWER(name) = LOWER($1) AND is_active) AS exists',
    [name],
  );
  return rows[0]?.exists ?? false;
};
