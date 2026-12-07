import { apiClient } from "../../../shared/lib/axios";

interface AdminUserList {
  total: number;
}

export async function listAdminUsers() {
  const response = await apiClient.get<AdminUserList>("api/v1/admin/users", { params: { limit: 1, offset: 0 } });
  return response.data;
}
