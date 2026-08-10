import type { NextFunction, Request, Response } from 'express';
import { isProduction } from '../config/env';
import { logger } from '../config/logger';
import { AppError } from '../utils/AppError';

interface PostgresError extends Error {
  code?: string;
  constraint?: string;
  detail?: string;
}

/**
 * Maps the handful of database errors that represent a user mistake onto a
 * sensible client message. Everything else stays a 500 — a driver message can
 * disclose table names, column names and constraint definitions.
 */
const translateDatabaseError = (err: PostgresError): AppError | null => {
  switch (err.code) {
    case '23505': // unique_violation
      return AppError.conflict('That record already exists.');
    case '23503': // foreign_key_violation
      return AppError.badRequest('A referenced record does not exist.');
    case '23514': // check_violation
      return AppError.badRequest('The submitted data failed a validation rule.');
    case '22001': // string_data_right_truncation
      return AppError.badRequest('One of the submitted values is too long.');
    case '57014': // query_canceled
      return new AppError(503, 'TIMEOUT', 'The request took too long. Please try again.');
    default:
      return null;
  }
};

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(AppError.notFound(`No route matches ${req.method} ${req.path}.`));
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  let appError: AppError;

  if (err instanceof AppError) {
    appError = err;
  } else if (err instanceof SyntaxError && 'body' in err) {
    appError = AppError.badRequest('The request body is not valid JSON.');
  } else {
    appError = translateDatabaseError(err as PostgresError) ?? AppError.internal();
  }

  const logPayload = {
    err,
    statusCode: appError.statusCode,
    code: appError.code,
    method: req.method,
    path: req.path,
    requestId: req.id,
    actorId: req.actor?.id ?? null,
  };

  // 5xx is our fault and warrants a full record; 4xx is routine client noise.
  if (appError.statusCode >= 500) {
    logger.error(logPayload, 'Request failed');
  } else {
    logger.warn(logPayload, 'Request rejected');
  }

  res.status(appError.statusCode).json({
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details ? { details: appError.details } : {}),
      // The stack is a development affordance only and never ships.
      ...(isProduction || appError.statusCode < 500
        ? {}
        : { stack: (err as Error)?.stack?.split('\n').slice(0, 6) }),
    },
    requestId: req.id,
  });
};
