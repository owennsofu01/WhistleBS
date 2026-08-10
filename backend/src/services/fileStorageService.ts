import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { AppError } from '../utils/AppError';
import { generateStorageKey } from '../utils/crypto';
import { sanitiseFileName, verifyFileSignature } from '../utils/fileSignature';

/**
 * Evidence is written to a directory that is never mounted by a static file
 * handler. The old build served `/uploads` publicly, which meant anyone who
 * guessed a filename could read another person's evidence. Files here can only
 * be reached through an authenticated, authorisation-checked download route.
 */

export interface StoredFile {
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  checksum: string;
}

export const ensureStorageDir = async (): Promise<void> => {
  await fs.mkdir(env.UPLOAD_DIR, { recursive: true, mode: 0o700 });
};

/**
 * Resolves a storage key to an absolute path and refuses anything that escapes
 * the upload root. Keys are generated server-side, so this is defence in depth
 * against a future change that lets a key come from user input.
 */
const resolveStoragePath = (storageKey: string): string => {
  if (!/^[a-f0-9]{48}$/.test(storageKey)) {
    throw AppError.badRequest('Invalid file reference.');
  }
  const resolved = path.resolve(env.UPLOAD_DIR, storageKey);
  const root = path.resolve(env.UPLOAD_DIR);
  if (resolved !== path.join(root, storageKey) || !resolved.startsWith(root + path.sep)) {
    throw AppError.forbidden('Invalid file reference.');
  }
  return resolved;
};

/**
 * Validates a buffered upload by its real content, then writes it under a
 * random opaque key. Multer is configured with memory storage so nothing
 * untrusted ever reaches disk before it has been checked.
 */
export const storeUpload = async (file: Express.Multer.File): Promise<StoredFile> => {
  const originalName = sanitiseFileName(file.originalname);
  const extension = path.extname(originalName).toLowerCase();

  const check = verifyFileSignature(file.buffer, file.mimetype, extension);
  if (!check.ok) {
    throw AppError.badRequest(`"${originalName}" was rejected: ${check.reason}`);
  }

  if (file.size > env.MAX_UPLOAD_BYTES) {
    throw AppError.payloadTooLarge(
      `"${originalName}" exceeds the ${Math.floor(env.MAX_UPLOAD_BYTES / 1024 / 1024)} MB limit.`,
    );
  }

  const storageKey = generateStorageKey();
  const checksum = crypto.createHash('sha256').update(file.buffer).digest('hex');

  await ensureStorageDir();
  // 0o600: readable only by the process owner, never by other local accounts.
  await fs.writeFile(resolveStoragePath(storageKey), file.buffer, { mode: 0o600 });

  return {
    storageKey,
    originalName,
    mimeType: check.detectedMime as string,
    sizeBytes: file.size,
    checksum,
  };
};

export const readStoredFile = async (
  storageKey: string,
  expectedChecksum: string,
): Promise<Buffer> => {
  const buffer = await fs.readFile(resolveStoragePath(storageKey)).catch(() => null);
  if (!buffer) throw AppError.notFound('The evidence file is no longer available.');

  // Detects silent corruption or tampering on the storage volume.
  const actual = crypto.createHash('sha256').update(buffer).digest('hex');
  if (actual !== expectedChecksum) {
    logger.error({ storageKey }, 'Evidence file checksum mismatch');
    throw AppError.internal('The evidence file failed its integrity check.');
  }

  return buffer;
};

/** Best-effort cleanup when a transaction rolls back after files were written. */
export const removeStoredFiles = async (storageKeys: string[]): Promise<void> => {
  await Promise.all(
    storageKeys.map(async (key) => {
      try {
        await fs.unlink(resolveStoragePath(key));
      } catch (err) {
        logger.warn({ err, storageKey: key }, 'Failed to clean up orphaned evidence file');
      }
    }),
  );
};
