import fs from 'node:fs/promises';
import path from 'node:path';
import { pool, closePool } from '../config/database';
import { logger } from '../config/logger';

/**
 * Minimal forward-only migration runner. Each file runs at most once and is
 * recorded in `schema_migrations`. Deliberately dependency-free — a migration
 * tool is not worth a framework lock-in for a schema this size.
 */

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

const ensureMigrationsTable = async (): Promise<void> => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
};

const appliedMigrations = async (): Promise<Set<string>> => {
  const { rows } = await pool.query<{ name: string }>('SELECT name FROM schema_migrations');
  return new Set(rows.map((r) => r.name));
};

const run = async (): Promise<void> => {
  await ensureMigrationsTable();
  const applied = await appliedMigrations();

  const files = (await fs.readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();

  let ran = 0;
  for (const file of files) {
    if (applied.has(file)) continue;

    const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
    const client = await pool.connect();
    try {
      // Each migration file manages its own BEGIN/COMMIT so DDL that cannot run
      // inside a transaction can opt out; the bookkeeping insert is separate.
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
      logger.info({ migration: file }, 'Applied migration');
      ran += 1;
    } catch (err) {
      logger.error({ err, migration: file }, 'Migration failed — aborting');
      throw err;
    } finally {
      client.release();
    }
  }

  logger.info({ ran, total: files.length }, ran === 0 ? 'Schema already up to date' : 'Migrations complete');
};

run()
  .then(() => closePool())
  .then(() => process.exit(0))
  .catch(async (err) => {
    logger.error({ err }, 'Migration run failed');
    await closePool().catch(() => undefined);
    process.exit(1);
  });
