import { apiClient } from "../../../shared/lib/axios";

export interface AdminUser {
  id: number;
  email: string;
  name: string | null;
  first_name: string | null;
  role: "user" | "admin";
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  plan_id: number | null;
  plan_code: string | null;
  bonus_generations: number;
  bonus_adjustments: number;
}

export interface AdminUserList {
  items: AdminUser[];
  total: number;
  limit: number;
  offset: number;
}

export interface AdminUserDetail extends AdminUser {
  generations_used: number;
  generations_limit: number | null;
  adjustments_used: number;
  adjustments_limit: number | null;
}

export interface AdminPlan {
  id: number;
  code: string;
  name: string;
  generations_limit: number | null;
  adjustments_limit: number | null;
  period: "month" | "lifetime";
  is_default: boolean;
  created_at?: string;
}

export interface AdminPlanList { items: AdminPlan[]; }

export interface AdminUserFilter {
  limit: number;
  offset: number;
  search?: string;
  active?: boolean;
}

export async function listAdminUsers(filter: AdminUserFilter) {
  const response = await apiClient.get<AdminUserList>("api/v1/admin/users", { params: filter });
  return response.data;
}

export async function getAdminUser(userId: number) {
  const response = await apiClient.get<AdminUserDetail>(`api/v1/admin/users/${userId}`);
  return response.data;
}

export async function updateAdminUserQuota(userId: number, payload: { plan_id: number | null; bonus_generations: number; bonus_adjustments: number }) {
  const response = await apiClient.patch<AdminUser>(`api/v1/admin/users/${userId}/quota`, payload);
  return response.data;
}

export async function updateAdminUserStatus(userId: number, isActive: boolean) {
  const response = await apiClient.patch<AdminUser>(`api/v1/admin/users/${userId}/status`, { is_active: isActive });
  return response.data;
}

export async function listAdminPlans() {
  const response = await apiClient.get<AdminPlanList>("api/v1/admin/plans");
  return response.data;
}

export async function updateAdminPlan(planId: number, payload: Partial<Pick<AdminPlan, "name" | "generations_limit" | "adjustments_limit" | "period" | "is_default">>) {
  const response = await apiClient.patch<AdminPlan>(`api/v1/admin/plans/${planId}`, payload);
  return response.data;
}
