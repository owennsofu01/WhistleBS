import { Pool, types, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import { env, isProduction } from './env';
import { logger } from './logger';

/**
 * Return DATE/TIMESTAMP columns as-is where we want full control, and keep
 * BIGINT as a string so large ids never silently lose precision in JS.
 */
types.setTypeParser(types.builtins.INT8, (v) => v);

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: env.DATABASE_POOL_MAX,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  // Reject self-signed certs in production; allow them for local/dev containers.
  ssl: env.DATABASE_SSL ? { rejectUnauthorized: isProduction } : false,
});

pool.on('error', (err) => {
  // An idle client erroring must not take the process down.
  logger.error({ err }, 'Unexpected error on idle database client');
});

/**
 * Every query in this codebase goes through here or through `withTransaction`.
 * Values are always passed as bound parameters — never interpolated into SQL.
 */
export const query = async <T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: readonly unknown[] = [],
): Promise<QueryResult<T>> => {
  const startedAt = process.hrtime.bigint();
  try {
    return await pool.query<T>(text, params as unknown[]);
  } finally {
    const ms = Number(process.hrtime.bigint() - startedAt) / 1e6;
    if (ms > 250) {
      // Log the statement shape only — never the bound values, which may be PII.
      logger.warn({ ms: Math.round(ms), sql: text.replace(/\s+/g, ' ').slice(0, 160) }, 'Slow query');
    }
  }
};

/**
 * Runs `fn` inside a transaction, rolling back on any thrown error. Multi-table
 * writes (report + files + history + audit) must be atomic or a failed insert
 * leaves an orphaned report with no audit trail.
 */
export const withTransaction = async <T>(fn: (client: PoolClient) => Promise<T>): Promise<T> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch((rollbackErr) => {
      logger.error({ err: rollbackErr }, 'Rollback failed');
    });
    throw err;
  } finally {
    client.release();
  }
};

export const verifyConnection = async (): Promise<void> => {
  await pool.query('SELECT 1');
};

export const closePool = async (): Promise<void> => {
  await pool.end();
};
