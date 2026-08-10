import crypto from 'node:crypto';
import { env } from '../config/env';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12; // GCM standard nonce length
const TAG_BYTES = 16;
const KEY = Buffer.from(env.PII_ENCRYPTION_KEY, 'hex');

/**
 * Complainant name/email are encrypted at rest with AES-256-GCM. If the
 * database is exfiltrated, the identity of a non-anonymous reporter is not
 * readable without the application key — which lives outside the database.
 *
 * Format: v1.<iv-b64>.<tag-b64>.<ciphertext-b64>, versioned so the scheme can
 * be rotated without a flag-day migration.
 */
export const encryptField = (plaintext: string): string => {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ['v1', iv.toString('base64'), tag.toString('base64'), ciphertext.toString('base64')].join('.');
};

export const decryptField = (payload: string): string => {
  const parts = payload.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Unrecognised ciphertext format');
  }
  const iv = Buffer.from(parts[1] as string, 'base64');
  const tag = Buffer.from(parts[2] as string, 'base64');
  const ciphertext = Buffer.from(parts[3] as string, 'base64');
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) {
    throw new Error('Malformed ciphertext');
  }
  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
};

/** Encrypt only when there is something to encrypt; keeps NULLs as NULLs. */
export const encryptNullable = (value: string | null | undefined): string | null =>
  value ? encryptField(value) : null;

export const decryptNullable = (value: string | null | undefined): string | null =>
  value ? decryptField(value) : null;

/**
 * Tracking codes are the only credential an anonymous reporter has, so they
 * must be unguessable. 20 Crockford-base32 chars ≈ 100 bits of entropy —
 * unlike the old `TRK-${Date.now()}`, which was sequential and enumerable.
 * Ambiguous characters (I, L, O, U) are excluded so codes survive being read
 * aloud or copied by hand.
 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export const generateTrackingCode = (): string => {
  const bytes = crypto.randomBytes(20);
  let out = '';
  for (let i = 0; i < 20; i += 1) {
    out += ALPHABET[(bytes[i] as number) % ALPHABET.length];
  }
  // Grouped for legibility: WB-XXXXX-XXXXX-XXXXX-XXXXX
  return `WB-${out.slice(0, 5)}-${out.slice(5, 10)}-${out.slice(10, 15)}-${out.slice(15, 20)}`;
};

/**
 * Only the hash of a tracking code is stored. A database leak therefore does
 * not hand the attacker the ability to look up every report. SHA-256 is
 * sufficient because the code itself carries ~100 bits of entropy, so there is
 * nothing to brute-force.
 */
export const hashTrackingCode = (code: string): string =>
  crypto.createHash('sha256').update(normaliseTrackingCode(code)).digest('hex');

export const normaliseTrackingCode = (code: string): string =>
  code.trim().toUpperCase().replace(/\s+/g, '');

/** Opaque, unguessable identifier for stored evidence files. */
export const generateStorageKey = (): string => crypto.randomBytes(24).toString('hex');

/** Random token for refresh tokens and CSRF. */
export const generateToken = (bytes = 32): string => crypto.randomBytes(bytes).toString('base64url');

export const sha256 = (value: string): string =>
  crypto.createHash('sha256').update(value).digest('hex');

/** Length-independent, timing-safe string comparison for secrets. */
export const timingSafeEqual = (a: string, b: string): boolean => {
  // Hash first so the compared buffers always have equal length; comparing raw
  // strings of different lengths leaks length through an early return.
  const bufA = crypto.createHash('sha256').update(a).digest();
  const bufB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(bufA, bufB);
};
