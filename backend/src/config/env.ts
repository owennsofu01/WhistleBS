import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

/**
 * A whistleblowing system leaks people's safety, not just data. The process
 * refuses to boot on a bad config rather than starting with a weak default —
 * a silently-insecure running server is worse than a server that never starts.
 */

const secret = (name: string) =>
  z
    .string({ required_error: `${name} is required` })
    .min(32, `${name} must be at least 32 characters — generate one with \`npm run keys:generate\``)
    .refine(
      (v) => !/^(changeme|secret|password|dev|test)/i.test(v),
      `${name} looks like a placeholder; use a random value`,
    );

const csvList = z
  .string()
  .transform((v) =>
    v
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  )
  .pipe(z.array(z.string().url()).min(1, 'at least one origin required'));

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),

    /* Database — a single URL keeps us portable across hosts and containers. */
    DATABASE_URL: z.string().url().startsWith('postgres'),
    DATABASE_SSL: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),

    /* Auth */
    JWT_ACCESS_SECRET: secret('JWT_ACCESS_SECRET'),
    JWT_REFRESH_SECRET: secret('JWT_REFRESH_SECRET'),
    JWT_ACCESS_TTL: z.string().default('15m'),
    JWT_REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
    JWT_ISSUER: z.string().default('whistlebs'),
    JWT_AUDIENCE: z.string().default('whistlebs-api'),

    /* Field-level encryption key for complainant PII at rest (hex, 32 bytes). */
    PII_ENCRYPTION_KEY: z
      .string()
      .regex(/^[0-9a-fA-F]{64}$/, 'PII_ENCRYPTION_KEY must be 64 hex characters (32 bytes)'),

    /* Brute-force / lockout policy */
    MAX_LOGIN_ATTEMPTS: z.coerce.number().int().min(3).max(20).default(5),
    LOCKOUT_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),

    /* CORS */
    CORS_ORIGINS: csvList.default('http://localhost:5173'),

    /* Uploads — stored outside any statically served directory. */
    UPLOAD_DIR: z.string().default(path.resolve(process.cwd(), 'storage', 'evidence')),
    MAX_UPLOAD_BYTES: z.coerce
      .number()
      .int()
      .min(1024)
      .max(50 * 1024 * 1024)
      .default(10 * 1024 * 1024),
    MAX_UPLOAD_FILES: z.coerce.number().int().min(1).max(20).default(5),

    /* Set when running behind nginx/a load balancer so rate limiting sees real IPs. */
    TRUST_PROXY: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),

    COOKIE_DOMAIN: z.string().optional(),
  })
  .superRefine((cfg, ctx) => {
    if (cfg.JWT_ACCESS_SECRET === cfg.JWT_REFRESH_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_REFRESH_SECRET'],
        message: 'JWT_REFRESH_SECRET must differ from JWT_ACCESS_SECRET',
      });
    }
    // Refusing wildcard/localhost origins in production stops a common deploy slip.
    if (cfg.NODE_ENV === 'production') {
      const insecure = cfg.CORS_ORIGINS.filter((o) => o.startsWith('http://'));
      if (insecure.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['CORS_ORIGINS'],
          message: `production origins must use https: ${insecure.join(', ')}`,
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((i) => `  • ${i.path.join('.') || '(root)'}: ${i.message}`)
    .join('\n');
  // Deliberately console, not the logger: the logger depends on this module.
  console.error(`\n✖ Invalid environment configuration:\n${details}\n`);
  process.exit(1);
}

export const env = Object.freeze(parsed.data);
export type Env = typeof env;

export const isProduction = env.NODE_ENV === 'production';
export const isDevelopment = env.NODE_ENV === 'development';
