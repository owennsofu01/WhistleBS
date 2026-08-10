/**
 * Errors that are safe to show a client. Anything not an AppError is treated as
 * an internal fault and reported to the caller as a generic 500 — stack traces,
 * SQL text and driver messages never cross the API boundary.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational = true;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, AppError);
  }

  static badRequest(message: string, details?: unknown) {
    return new AppError(400, 'BAD_REQUEST', message, details);
  }

  static validation(details: unknown) {
    return new AppError(422, 'VALIDATION_ERROR', 'The submitted data is invalid.', details);
  }

  static unauthorized(message = 'Authentication required.') {
    return new AppError(401, 'UNAUTHORIZED', message);
  }

  static forbidden(message = 'You do not have permission to perform this action.') {
    return new AppError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'The requested resource was not found.') {
    return new AppError(404, 'NOT_FOUND', message);
  }

  static conflict(message: string) {
    return new AppError(409, 'CONFLICT', message);
  }

  static payloadTooLarge(message: string) {
    return new AppError(413, 'PAYLOAD_TOO_LARGE', message);
  }

  static tooManyRequests(message = 'Too many requests. Please try again later.') {
    return new AppError(429, 'TOO_MANY_REQUESTS', message);
  }

  static internal(message = 'An unexpected error occurred.') {
    return new AppError(500, 'INTERNAL_ERROR', message);
  }
}

export const isAppError = (err: unknown): err is AppError =>
  err instanceof AppError || (typeof err === 'object' && err !== null && 'isOperational' in err);
