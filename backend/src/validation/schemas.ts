import { z } from 'zod';
import { REPORT_STATUSES, ROLES } from '../types';

/**
 * Every route boundary parses through one of these. `.strict()` is used on
 * request bodies so an unexpected field is a hard rejection rather than being
 * silently ignored — that closes off mass-assignment.
 */

const trimmed = (max: number) => z.string().trim().max(max);

/** Rejects strings that are only whitespace after trimming. */
const requiredText = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be no more than ${max} characters`);

export const idParam = z.object({
  id: z.coerce.number().int().positive(),
});

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/* ------------------------------------------------------------------ auth --- */

export const loginBody = z
  .object({
    identifier: requiredText(3, 255, 'Username or email'),
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict();

export const changePasswordBody = z
  .object({
    currentPassword: z.string().min(1, 'Your current password is required').max(128),
    newPassword: z.string().min(12, 'New password must be at least 12 characters').max(128),
  })
  .strict();

export const createStaffBody = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters')
      .max(50)
      .regex(/^[a-zA-Z0-9._-]+$/, 'Username may only contain letters, numbers, dot, dash and underscore'),
    fullName: requiredText(2, 150, 'Full name'),
    email: z.string().trim().toLowerCase().email('Enter a valid email address').max(255),
    password: z.string().min(12, 'Password must be at least 12 characters').max(128),
    role: z.enum(ROLES as unknown as [string, ...string[]]).default('officer'),
    departmentId: z.coerce.number().int().positive('Select a department'),
  })
  .strict();

/* --------------------------------------------------------------- reports --- */

/**
 * Submitted as multipart/form-data, so every field arrives as a string and has
 * to be coerced explicitly rather than trusted.
 */
export const submitReportBody = z
  .object({
    category: requiredText(2, 100, 'Category'),
    description: requiredText(20, 10_000, 'Description'),
    anonymous: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .default(true)
      .transform((v) => v === true || v === 'true'),
    name: trimmed(150).optional(),
    email: z
      .union([z.string().trim().toLowerCase().email('Enter a valid email address').max(255), z.literal('')])
      .optional(),
    personInvolved: trimmed(200).optional(),
    assignedOfficerId: z
      .union([z.coerce.number().int().positive(), z.literal('')])
      .optional()
      .transform((v) => (v === '' || v === undefined ? null : Number(v))),
  })
  .strict()
  .superRefine((data, ctx) => {
    // A named report with no way to reach the reporter is a dead end for the
    // investigator, so ask for contact details up front rather than later.
    if (!data.anonymous && !data.email) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['email'],
        message: 'An email address is required unless you report anonymously',
      });
    }
    if (!data.anonymous && !data.name) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['name'],
        message: 'A name is required unless you report anonymously',
      });
    }
  });

export const trackingCodeParam = z.object({
  code: z
    .string()
    .trim()
    .min(8, 'Enter your full tracking code')
    .max(40)
    .regex(/^[A-Za-z0-9-]+$/, 'Tracking codes contain only letters, numbers and dashes'),
});

export const listReportsQuery = paginationQuery.extend({
  status: z.enum(REPORT_STATUSES as unknown as [string, ...string[]]).optional(),
  category: trimmed(100).optional(),
  search: trimmed(100).optional(),
});

export const updateStatusBody = z
  .object({
    status: z.enum(REPORT_STATUSES as unknown as [string, ...string[]]),
    note: trimmed(2000).optional(),
  })
  .strict();

export const transferBody = z
  .object({
    toOfficerId: z.coerce.number().int().positive('Select an officer'),
    note: trimmed(2000).optional(),
  })
  .strict();

/* ------------------------------------------------------------- reference --- */

export const createCategoryBody = z
  .object({
    name: requiredText(2, 100, 'Category name'),
    description: trimmed(500).optional(),
  })
  .strict();

export const createDepartmentBody = z
  .object({
    name: requiredText(2, 100, 'Department name'),
  })
  .strict();

export const setActiveBody = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

export const auditQuery = paginationQuery.extend({
  action: trimmed(60).optional(),
});
