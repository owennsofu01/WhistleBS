import express, { type Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import hpp from 'hpp';
import pinoHttp from 'pino-http';
import { env, isDevelopment, isProduction } from './config/env';
import { logger } from './config/logger';
import { AppError } from './utils/AppError';
import { requestContext } from './middleware/requestContext';
import { globalLimiter } from './middleware/rateLimit';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/authRoutes';
import reportRoutes from './routes/reportRoutes';
import referenceRoutes from './routes/referenceRoutes';
import adminRoutes from './routes/adminRoutes';

/** Any localhost/127.0.0.1 port — accepted in development only. */
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

export const createApp = (): Application => {
  const app = express();

  /**
   * Only enabled deliberately. With `trust proxy` on and no proxy in front,
   * a client can spoof X-Forwarded-For and defeat every IP-based rate limit.
   */
  app.set('trust proxy', env.TRUST_PROXY ? 1 : false);
  app.disable('x-powered-by');
  app.set('etag', false);

  app.use(requestContext);

  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as express.Request).id ?? '',
      // Health checks would otherwise dominate the log volume.
      autoLogging: { ignore: (req) => req.url === '/api/health' },
    }),
  );

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          // This is a JSON API; nothing it returns should ever be rendered or
          // executed as a document.
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'same-site' },
      crossOriginOpenerPolicy: { policy: 'same-origin' },
      referrerPolicy: { policy: 'no-referrer' },
      // Only meaningful over HTTPS; harmless and correct to send in production.
      hsts: isProduction ? { maxAge: 31_536_000, includeSubDomains: true, preload: true } : false,
      noSniff: true,
      frameguard: { action: 'deny' },
      hidePoweredBy: true,
    }),
  );

  // Turns off the browser features this API has no use for, so a future XSS
  // has fewer capabilities to reach for.
  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    next();
  });

  app.use(
    cors({
      // An explicit allowlist. `origin: true` or '*' would let any site drive
      // authenticated requests from a signed-in user's browser.
      origin: (origin, callback) => {
        // Same-origin and non-browser callers (curl, health checks) send none.
        if (!origin) return callback(null, true);
        if (env.CORS_ORIGINS.includes(origin)) return callback(null, true);

        // Vite picks the next free port when 5173 is taken, so pinning a single
        // dev origin breaks the moment a second instance is running. Gated on
        // NODE_ENV, and env.ts independently rejects http:// origins in
        // production, so this can never widen a deployed allowlist.
        if (isDevelopment && LOCAL_ORIGIN.test(origin)) return callback(null, true);

        // A disallowed origin is a client error, not a server fault. Passing an
        // AppError keeps it a 403 instead of falling through to a 500 that
        // would log a stack trace and return one in the response body.
        callback(AppError.forbidden('Origin not permitted by CORS policy.'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Request-Id'],
      exposedHeaders: ['X-Request-Id'],
      maxAge: 600,
    }),
  );

  app.use(compression());
  app.use(cookieParser());

  // A cap here stops a single request exhausting memory. Multipart uploads are
  // bounded separately by multer.
  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));

  // Collapses duplicated query parameters, which otherwise arrive as arrays and
  // can slip past validators written for a single value.
  app.use(hpp());

  app.use(globalLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok', uptime: Math.round(process.uptime()) } });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/public', referenceRoutes);
  app.use('/api/admin', adminRoutes);

  /**
   * Note what is absent: there is no `express.static` for uploads. Evidence is
   * only reachable through GET /api/reports/files/:id/download, which checks
   * that the caller is assigned to the parent case.
   */

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
