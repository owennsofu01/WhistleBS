import { api } from '@/lib/apiClient';
import type {
  Analytics,
  ApiEnvelope,
  Category,
  Paginated,
  PublicOfficer,
  PublicReportStatus,
  Report,
  ReportDetail,
  ReportStatus,
  ReportSummary,
  SubmitReportResult,
} from '@/types/api';

/* ---------------------------------------------------------------- public --- */

export const fetchPublicCategories = async (): Promise<Category[]> => {
  const { data } = await api.get<ApiEnvelope<Category[]>>('/public/categories');
  return data.data;
};

export const fetchPublicOfficers = async (): Promise<PublicOfficer[]> => {
  const { data } = await api.get<ApiEnvelope<PublicOfficer[]>>('/public/officers');
  return data.data;
};

export interface SubmitReportPayload {
  category: string;
  description: string;
  anonymous: boolean;
  name?: string;
  email?: string;
  personInvolved?: string;
  assignedOfficerId?: number | null;
  files: File[];
}

export const submitReport = async (payload: SubmitReportPayload): Promise<SubmitReportResult> => {
  const form = new FormData();
  form.append('category', payload.category);
  form.append('description', payload.description);
  form.append('anonymous', String(payload.anonymous));

  // Identity fields are omitted entirely when anonymous — not sent as empty
  // strings — so nothing identifying leaves the browser.
  if (!payload.anonymous) {
    if (payload.name) form.append('name', payload.name);
    if (payload.email) form.append('email', payload.email);
  }
  if (payload.personInvolved) form.append('personInvolved', payload.personInvolved);
  if (payload.assignedOfficerId) form.append('assignedOfficerId', String(payload.assignedOfficerId));

  for (const file of payload.files) form.append('files', file);

  const { data } = await api.post<ApiEnvelope<SubmitReportResult>>('/reports', form);
  return data.data;
};

export const trackReport = async (code: string): Promise<PublicReportStatus> => {
  const { data } = await api.get<ApiEnvelope<PublicReportStatus>>(
    `/reports/track/${encodeURIComponent(code)}`,
  );
  return data.data;
};

/* -------------------------------------------------------------- internal --- */

export interface ListReportsParams {
  page?: number;
  pageSize?: number;
  status?: ReportStatus;
  category?: string;
  search?: string;
}

export const listReports = async (params: ListReportsParams): Promise<Paginated<Report>> => {
  const { data } = await api.get<ApiEnvelope<Paginated<Report>>>('/reports', { params });
  return data.data;
};

export const fetchSummary = async (): Promise<ReportSummary> => {
  const { data } = await api.get<ApiEnvelope<ReportSummary>>('/reports/summary');
  return data.data;
};

export const fetchAnalytics = async (): Promise<Analytics> => {
  const { data } = await api.get<ApiEnvelope<Analytics>>('/reports/analytics');
  return data.data;
};

export const fetchReport = async (id: number): Promise<ReportDetail> => {
  const { data } = await api.get<ApiEnvelope<ReportDetail>>(`/reports/${id}`);
  return data.data;
};

export const updateReportStatus = async (
  id: number,
  status: ReportStatus,
  note?: string,
): Promise<ReportDetail> => {
  const { data } = await api.patch<ApiEnvelope<ReportDetail>>(`/reports/${id}/status`, {
    status,
    ...(note ? { note } : {}),
  });
  return data.data;
};

export const transferReport = async (
  id: number,
  toOfficerId: number,
  note?: string,
): Promise<ReportDetail> => {
  const { data } = await api.patch<ApiEnvelope<ReportDetail>>(`/reports/${id}/transfer`, {
    toOfficerId,
    ...(note ? { note } : {}),
  });
  return data.data;
};

/**
 * Evidence is fetched as an authenticated blob rather than linked to directly:
 * a plain <a href> would carry no Authorization header, and the files are not
 * served statically.
 */
export const downloadEvidence = async (fileId: number, fileName: string): Promise<void> => {
  const response = await api.get<Blob>(`/reports/files/${fileId}/download`, {
    responseType: 'blob',
  });

  const url = URL.createObjectURL(response.data);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    // Revoking immediately would race the download in some browsers.
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
};
