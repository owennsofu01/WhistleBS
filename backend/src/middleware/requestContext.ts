import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      id?: string;
    }
  }
}

/**
 * Attaches a correlation id to every request and echoes it back. Errors return
 * a generic message to the client but include this id, so an operator can find
 * the matching log line without the API having to leak internal detail.
 */
export const requestContext = (req: Request, res: Response, next: NextFunction): void => {
  const incoming = req.get('x-request-id');
  // Only trust an inbound id if it looks like one; otherwise it lands in logs.
  const id = incoming && /^[\w-]{8,64}$/.test(incoming) ? incoming : crypto.randomUUID();
  req.id = id;
  res.setHeader('X-Request-Id', id);
  next();
};

/** Wraps an async handler so a rejected promise reaches the error middleware. */
export const asyncHandler =
  <T>(fn: (req: Request, res: Response, next: NextFunction) => Promise<T>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };
