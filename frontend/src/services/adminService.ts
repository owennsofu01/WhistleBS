import { api } from '@/lib/apiClient';
import type {
  ApiEnvelope,
  AuditEntry,
  Category,
  Department,
  ManagedUser,
  Officer,
  Paginated,
  Role,
} from '@/types/api';

export const listUsers = async (): Promise<ManagedUser[]> => {
  const { data } = await api.get<ApiEnvelope<ManagedUser[]>>('/admin/users');
  return data.data;
};

export const setUserActive = async (id: number, isActive: boolean): Promise<ManagedUser> => {
  const { data } = await api.patch<ApiEnvelope<ManagedUser>>(`/admin/users/${id}/active`, {
    isActive,
  });
  return data.data;
};

export const listOfficers = async (): Promise<Officer[]> => {
  const { data } = await api.get<ApiEnvelope<Officer[]>>('/admin/officers');
  return data.data;
};

export const listDepartments = async (): Promise<Department[]> => {
  const { data } = await api.get<ApiEnvelope<Department[]>>('/admin/departments');
  return data.data;
};

export const listCategories = async (): Promise<Category[]> => {
  const { data } = await api.get<ApiEnvelope<Category[]>>('/admin/categories');
  return data.data;
};

export const createCategory = async (name: string, description?: string): Promise<Category> => {
  const { data } = await api.post<ApiEnvelope<Category>>('/admin/categories', {
    name,
    ...(description ? { description } : {}),
  });
  return data.data;
};

export const deleteCategory = async (id: number): Promise<void> => {
  await api.delete(`/admin/categories/${id}`);
};

export interface CreateStaffPayload {
  username: string;
  fullName: string;
  email: string;
  password: string;
  role: Role;
  departmentId: number;
}

export const createStaff = async (payload: CreateStaffPayload): Promise<ManagedUser> => {
  const { data } = await api.post<ApiEnvelope<ManagedUser>>('/auth/staff', payload);
  return data.data;
};

export const listAudit = async (params: {
  page?: number;
  pageSize?: number;
  action?: string;
}): Promise<Paginated<AuditEntry>> => {
  const { data } = await api.get<ApiEnvelope<Paginated<AuditEntry>>>('/admin/audit', { params });
  return data.data;
};

export const changePassword = async (
  currentPassword: string,
  newPassword: string,
): Promise<void> => {
  await api.post('/auth/change-password', { currentPassword, newPassword });
};
