import pino from 'pino';
import { env, isProduction } from './env';

/**
 * Redaction is not cosmetic here: report bodies and complainant details must
 * never reach a log file, because logs are routinely shipped to third parties.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.headers["x-csrf-token"]',
      'res.headers["set-cookie"]',
      'req.body.password',
      'req.body.currentPassword',
      'req.body.newPassword',
      'req.body.description',
      'req.body.name',
      'req.body.email',
      'req.body.personInvolved',
      'trackingCode',
      '*.trackingCode',
    ],
    censor: '[redacted]',
  },
  ...(isProduction
    ? {}
    : {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
        },
      }),
});
