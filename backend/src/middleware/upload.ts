import multer, { MulterError } from 'multer';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { ALLOWED_EXTENSIONS, ALLOWED_MIME_TYPES } from '../utils/fileSignature';

/**
 * Memory storage, not disk. Nothing untrusted is written to the filesystem
 * until its real content has been verified in `fileStorageService`. The old
 * config (`multer({ dest: 'uploads/' })`) had no size, count or type limit and
 * wrote straight to a publicly served directory.
 */
const storage = multer.memoryStorage();

export const uploadEvidence = multer({
  storage,
  limits: {
    fileSize: env.MAX_UPLOAD_BYTES,
    files: env.MAX_UPLOAD_FILES,
    fields: 20,
    fieldSize: 64 * 1024,
    // A long filename is a classic way to probe path handling.
    fieldNameSize: 100,
  },
  fileFilter: (_req, file, cb) => {
    // A cheap pre-filter only — the authoritative check is the magic-byte
    // verification after the buffer is in hand. Both must pass.
    const extension = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return cb(AppError.badRequest(`Files of type "${extension || 'unknown'}" are not accepted.`));
    }
    if (file.mimetype && !ALLOWED_MIME_TYPES.includes(file.mimetype) && file.mimetype !== 'application/octet-stream') {
      return cb(AppError.badRequest(`Files of type "${file.mimetype}" are not accepted.`));
    }
    cb(null, true);
  },
}).array('files', env.MAX_UPLOAD_FILES);

/** Turns multer's own errors into the API's standard error shape. */
export const handleUploadErrors = (
  err: unknown,
  _req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (err instanceof MulterError) {
    const mb = Math.floor(env.MAX_UPLOAD_BYTES / 1024 / 1024);
    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        return next(AppError.payloadTooLarge(`Each file must be ${mb} MB or smaller.`));
      case 'LIMIT_FILE_COUNT':
        return next(AppError.badRequest(`You may attach at most ${env.MAX_UPLOAD_FILES} files.`));
      case 'LIMIT_UNEXPECTED_FILE':
        return next(AppError.badRequest('Unexpected file field in the upload.'));
      default:
        return next(AppError.badRequest('The upload could not be processed.'));
    }
  }
  next(err);
};
