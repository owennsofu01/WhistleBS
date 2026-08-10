export type Role = 'admin' | 'officer';

export const ROLES: readonly Role[] = ['admin', 'officer'] as const;

export type ReportStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Under Investigation'
  | 'Escalated'
  | 'Resolved'
  | 'Closed';

export const REPORT_STATUSES: readonly ReportStatus[] = [
  'Submitted',
  'Under Review',
  'Under Investigation',
  'Escalated',
  'Resolved',
  'Closed',
] as const;

export interface User {
  id: number;
  username: string;
  email: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

/** Only ever used inside the auth service — never serialised to a client. */
export interface UserWithSecret extends User {
  passwordHash: string;
  failedLoginAttempts: number;
  lockedUntil: string | null;
}

export interface Officer {
  id: number;
  userId: number;
  name: string;
  departmentId: number | null;
  departmentName: string | null;
  isAvailable: boolean;
  email: string;
  username: string;
  isActive: boolean;
}

export interface Department {
  id: number;
  name: string;
  isActive: boolean;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface EvidenceFile {
  id: number;
  reportId: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  checksum: string;
  createdAt: string;
}

export interface StatusHistoryEntry {
  id: number;
  status: ReportStatus;
  note: string | null;
  updatedByName: string | null;
  createdAt: string;
}

export interface Report {
  id: number;
  trackingCodeLast4: string;
  category: string;
  description: string;
  isAnonymous: boolean;
  reporterName: string | null;
  reporterEmail: string | null;
  personInvolved: string | null;
  status: ReportStatus;
  assignedOfficerId: number | null;
  assignedOfficerName: string | null;
  departmentId: number | null;
  departmentName: string | null;
  fileCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReportDetail extends Report {
  files: EvidenceFile[];
  history: StatusHistoryEntry[];
}

/** The narrow, redacted view an anonymous reporter gets from a tracking code. */
export interface PublicReportStatus {
  trackingCodeLast4: string;
  category: string;
  status: ReportStatus;
  departmentName: string | null;
  assignedOfficerName: string | null;
  fileCount: number;
  createdAt: string;
  updatedAt: string;
  history: Array<Pick<StatusHistoryEntry, 'status' | 'note' | 'createdAt'>>;
}

export interface ReportSummary {
  total: number;
  submitted: number;
  underReview: number;
  underInvestigation: number;
  escalated: number;
  resolved: number;
  closed: number;
  anonymous: number;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AuthTokens {
  accessToken: string;
  expiresInSeconds: number;
}

export interface AccessTokenClaims {
  sub: string;
  role: Role;
  username: string;
  officerId: number | null;
  /** Carried in the token so the "must rotate initial password" gate is free. */
  mustChangePassword: boolean;
  jti: string;
}

export interface AuthenticatedActor {
  id: number;
  username: string;
  role: Role;
  officerId: number | null;
  tokenId: string;
}

export type AuditAction =
  | 'auth.login.success'
  | 'auth.login.failure'
  | 'auth.logout'
  | 'auth.refresh'
  | 'auth.password.changed'
  | 'auth.account.locked'
  | 'report.created'
  | 'report.viewed'
  | 'report.status.changed'
  | 'report.transferred'
  | 'report.file.downloaded'
  | 'user.created'
  | 'user.updated'
  | 'user.deactivated'
  | 'category.created'
  | 'category.deleted'
  | 'department.created';
