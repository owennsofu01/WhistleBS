import crypto from 'node:crypto';

/**
 * Prints a fresh set of secrets for a `.env`. Run with `npm run keys:generate`.
 * Never commit the output — see SECURITY.md for rotation guidance.
 */
const lines = [
  `JWT_ACCESS_SECRET=${crypto.randomBytes(48).toString('base64url')}`,
  `JWT_REFRESH_SECRET=${crypto.randomBytes(48).toString('base64url')}`,
  `PII_ENCRYPTION_KEY=${crypto.randomBytes(32).toString('hex')}`,
];

process.stdout.write(
  ['# Generated secrets — copy into backend/.env and keep them out of git', ...lines, ''].join('\n'),
);
