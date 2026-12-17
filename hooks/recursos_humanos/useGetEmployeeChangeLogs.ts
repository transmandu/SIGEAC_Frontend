import { keepPreviousData, useQuery } from "@tanstack/react-query";

import axiosInstance from "@/lib/axios";

export type EmployeeChangeAction = "CREATED" | "UPDATED";
export type EmployeeChangeSource =
  "SELF_SERVICE" | "ADMIN_PANEL" | "PUBLIC_LINK";
export type EmployeeChangeRelationship = "SELF" | "OTHER";

export interface EmployeeChangeLogFieldDiff {
  field: string;
  label: string;
  from: string | number | boolean | null;
  to: string | number | boolean | null;
  from_display?: string | null;
  to_display?: string | null;
}

export interface EmployeeChangeLogItem {
  id: number;
  employee_id: number;
  employee: {
    id: number;
    first_name: string;
    last_name: string;
    full_name: string | null;
    dni_type: string;
    dni: string;
    department: { id: number; name: string } | null;
    job_title: { id: number; name: string } | null;
    location: {
      id: number;
      name: string | null;
      address: string | null;
    } | null;
  } | null;
  actor: {
    user_id: number | null;
    username: string;
    full_name: string | null;
    employee_id: number | null;
  };
  is_self_update: boolean;
  relationship: EmployeeChangeRelationship;
  action: EmployeeChangeAction;
  source: EmployeeChangeSource;
  changes: EmployeeChangeLogFieldDiff[];
  created_at: string | null;
}

export interface EmployeeChangeLogsMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface EmployeeChangeLogsResponse {
  data: EmployeeChangeLogItem[];
  meta: EmployeeChangeLogsMeta;
}

export type EmployeeChangeSortBy =
  "employee" | "action" | "actor" | "source" | "created_at";

export interface EmployeeChangeLogsParams {
  page?: number;
  per_page?: number;
  search?: string;
  employee?: string;
  is_self_update?: boolean;
  action?: EmployeeChangeAction;
  source?: EmployeeChangeSource;
  employee_id?: number;
  from?: string;
  to?: string;
  sort_by?: EmployeeChangeSortBy;
  sort_dir?: "asc" | "desc";
}

const fetchEmployeeChangeLogs = async (
  company: string,
  params: EmployeeChangeLogsParams,
): Promise<EmployeeChangeLogsResponse> => {
  const query: Record<string, string | number> = {};

  if (params.page) query.page = params.page;
  if (params.per_page) query.per_page = params.per_page;
  if (params.search?.trim()) query.search = params.search.trim();
  if (params.employee?.trim()) query.employee = params.employee.trim();
  if (params.is_self_update !== undefined) {
    query.is_self_update = params.is_self_update ? 1 : 0;
  }
  if (params.action) query.action = params.action;
  if (params.source) query.source = params.source;
  if (params.employee_id) query.employee_id = params.employee_id;
  if (params.from) query.from = params.from;
  if (params.to) query.to = params.to;
  if (params.sort_by) query.sort_by = params.sort_by;
  if (params.sort_dir) query.sort_dir = params.sort_dir;

  const { data } = await axiosInstance.get<EmployeeChangeLogsResponse>(
    `/${encodeURIComponent(company)}/employees/change-logs`,
    { params: query },
  );

  return data;
};

export const useGetEmployeeChangeLogs = (
  company?: string,
  params: EmployeeChangeLogsParams = {},
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: ["employee-change-logs", company, params],
    queryFn: () => fetchEmployeeChangeLogs(company!, params),
    enabled: Boolean(company) && (options?.enabled ?? true),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 2,
  });
