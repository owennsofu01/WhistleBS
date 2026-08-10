import type { Server } from 'node:http';
import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { closePool, verifyConnection } from './config/database';
import { ensureStorageDir } from './services/fileStorageService';
import * as tokenRepository from './repositories/tokenRepository';

const PURGE_INTERVAL_MS = 60 * 60 * 1000;

const start = async (): Promise<void> => {
  // Fail fast: a server that accepts traffic it cannot serve is worse than one
  // that never starts.
  await verifyConnection();
  logger.info('Database connection verified');

  await ensureStorageDir();
  logger.info({ dir: env.UPLOAD_DIR }, 'Evidence storage ready');

  const app = createApp();
  const server: Server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'WhistleBS API listening');
  });

  // Slowloris mitigation: a client cannot hold a connection open indefinitely.
  server.headersTimeout = 20_000;
  server.requestTimeout = 60_000;
  server.keepAliveTimeout = 15_000;

  const purgeTimer = setInterval(() => {
    tokenRepository
      .purgeExpired()
      .then(({ refresh, access }) => {
        if (refresh + access > 0) logger.debug({ refresh, access }, 'Purged expired tokens');
      })
      .catch((err) => logger.warn({ err }, 'Token purge failed'));
  }, PURGE_INTERVAL_MS);
  purgeTimer.unref();

  /**
   * Drain in-flight requests before exiting so a deploy does not drop a report
   * mid-submission, then hard-exit if something refuses to close.
   */
  const shutdown = (signal: string): void => {
    logger.info({ signal }, 'Shutting down');
    clearInterval(purgeTimer);

    const force = setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10_000);
    force.unref();

    server.close(() => {
      closePool()
        .catch((err) => logger.error({ err }, 'Failed to close database pool'))
        .finally(() => process.exit(0));
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

// An unhandled rejection leaves the process in an unknown state; log it and
// let the supervisor restart us rather than serving from a broken one.
process.on('unhandledRejection', (reason) => {
  logger.fatal({ reason }, 'Unhandled promise rejection');
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception');
  process.exit(1);
});

start().catch((err) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
