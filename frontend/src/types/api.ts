/** Mirrors the backend contract in backend/src/types/index.ts. */

export type Role = 'admin' | 'officer';

export const REPORT_STATUSES = [
  'Submitted',
  'Under Review',
  'Under Investigation',
  'Escalated',
  'Resolved',
  'Closed',
] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

export interface ApiEnvelope<T> {
  success: true;
  data: T;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
  requestId?: string;
}

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  officerId: number | null;
}

export interface LoginResponse {
  user: AuthUser;
  accessToken: string;
  expiresInSeconds: number;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface EvidenceFile {
  id: number;
  reportId: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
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

/** The redacted projection an anonymous reporter receives. */
export interface PublicReportStatus {
  trackingCodeLast4: string;
  category: string;
  status: ReportStatus;
  departmentName: string | null;
  assignedOfficerName: string | null;
  fileCount: number;
  createdAt: string;
  updatedAt: string;
  history: Array<{ status: ReportStatus; note: string | null; createdAt: string }>;
}

export interface SubmitReportResult {
  trackingCode: string;
  status: ReportStatus;
  createdAt: string;
  fileCount: number;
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

export interface Analytics {
  summary: ReportSummary;
  byCategory: Array<{ category: string; count: number }>;
  byMonth: Array<{ month: string; count: number }>;
}

export interface PublicOfficer {
  id: number;
  name: string;
  department: string | null;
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

export interface Category {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface Department {
  id: number;
  name: string;
  isActive: boolean;
}

export interface ManagedUser {
  id: number;
  username: string;
  email: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  officerName: string | null;
  departmentName: string | null;
}

export interface AuditEntry {
  id: string;
  action: string;
  actorId: number | null;
  actorLabel: string | null;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}
