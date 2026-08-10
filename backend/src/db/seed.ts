import crypto from 'node:crypto';
import { withTransaction, closePool } from '../config/database';
import { logger } from '../config/logger';
import { hashPassword } from '../utils/password';

/**
 * Seeds reference data and a single bootstrap admin.
 *
 * The admin password is generated randomly and printed once. There is no
 * hardcoded default: a well-known seed credential is how demo systems end up
 * compromised in production.
 */

const DEPARTMENTS = ['Legal', 'Audit', 'Compliance', 'Human Resources', 'Operations', 'Finance'];

const CATEGORIES: Array<[string, string]> = [
  ['Fraud', 'Financial misstatement, theft, or falsified records.'],
  ['Corruption', 'Bribery, kickbacks, or abuse of position for private gain.'],
  ['Harassment', 'Bullying, discrimination, or sexual harassment.'],
  ['Misconduct', 'Breach of policy, code of conduct, or professional standards.'],
  ['Health & Safety', 'Unsafe practices or conditions that put people at risk.'],
  ['Data Protection', 'Mishandling of personal or confidential information.'],
];

const seed = async (): Promise<void> => {
  const adminPassword = `Wb-${crypto.randomBytes(12).toString('base64url')}-${crypto.randomInt(10, 99)}`;

  await withTransaction(async (client) => {
    for (const name of DEPARTMENTS) {
      await client.query(
        'INSERT INTO departments (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
        [name],
      );
    }

    for (const [name, description] of CATEGORIES) {
      await client.query(
        'INSERT INTO categories (name, description) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING',
        [name, description],
      );
    }

    const { rows: existing } = await client.query<{ id: number }>(
      "SELECT id FROM users WHERE role = 'admin' LIMIT 1",
    );

    if (existing.length > 0) {
      logger.info('An admin account already exists — leaving credentials untouched');
      return;
    }

    const passwordHash = await hashPassword(adminPassword);
    await client.query(
      `INSERT INTO users (username, email, password_hash, role, must_change_password)
       VALUES ($1, $2, $3, 'admin', TRUE)`,
      ['admin', 'admin@whistlebs.local', passwordHash],
    );

    // stdout, not the logger: the logger may be shipping to a remote sink.
    process.stdout.write(
      [
        '',
        '='.repeat(64),
        '  Bootstrap admin created',
        '    username: admin',
        `    password: ${adminPassword}`,
        '',
        '  This is shown once. You will be required to change it at first login.',
        '='.repeat(64),
        '',
        '',
      ].join('\n'),
    );
  });
};

seed()
  .then(() => closePool())
  .then(() => process.exit(0))
  .catch(async (err) => {
    logger.error({ err }, 'Seed failed');
    await closePool().catch(() => undefined);
    process.exit(1);
  });
