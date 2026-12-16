import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";

export type EmployeeUpdateLinkStatus =
  "ACTIVE" | "USED" | "EXPIRED" | "REVOKED";

export interface EmployeeUpdateLinkEmployee {
  id: number;
  full_name: string;
  dni_type: string | null;
  dni: string;
  is_active: boolean;
}

export interface EmployeeUpdateLinkRecord {
  id: number;
  employee_id: number;
  status: EmployeeUpdateLinkStatus;
  url_path: string | null;
  created_by: string;
  created_at: string | null;
  expires_at: string | null;
  used_at: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
  employee?: EmployeeUpdateLinkEmployee | null;
}

export interface AllEmployeeUpdateLinksResponse {
  data: EmployeeUpdateLinkRecord[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  counts: {
    all: number;
    active: number;
    used: number;
    expired: number;
    revoked: number;
  };
}

export interface AllEmployeeUpdateLinksParams {
  status?: EmployeeUpdateLinkStatus;
  search?: string;
  page?: number;
  per_page?: number;
}

export interface CreateEmployeeUpdateLinkResponse {
  message: string;
  token: string;
  url_path: string;
  link: EmployeeUpdateLinkRecord;
}

export const useGetAllEmployeeUpdateLinks = (
  company?: string,
  params: AllEmployeeUpdateLinksParams = {},
  enabled = true,
) =>
  useQuery({
    queryKey: ["employee-update-links-all", company, params],
    queryFn: async (): Promise<AllEmployeeUpdateLinksResponse> => {
      const { data } = await axiosInstance.get<AllEmployeeUpdateLinksResponse>(
        `/${encodeURIComponent(company!)}/employee-update-links`,
        {
          params: {
            status: params.status || undefined,
            search: params.search?.trim() || undefined,
            page: params.page ?? 1,
            per_page: params.per_page ?? 15,
          },
        },
      );
      return data;
    },
    enabled: Boolean(company) && enabled,
    staleTime: 1000 * 30,
  });

export const useGetEmployeeUpdateLinks = (
  company?: string,
  employeeId?: number,
  enabled = true,
) =>
  useQuery({
    queryKey: ["employee-update-links", company, employeeId],
    queryFn: async (): Promise<EmployeeUpdateLinkRecord[]> => {
      const { data } = await axiosInstance.get<{
        data: EmployeeUpdateLinkRecord[];
      }>(
        `/${encodeURIComponent(company!)}/employees/${employeeId}/update-links`,
      );
      return data.data ?? [];
    },
    enabled: Boolean(company) && Boolean(employeeId) && enabled,
    staleTime: 1000 * 30,
  });

export const useCreateEmployeeUpdateLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      company,
      employeeId,
      expiresInHours,
    }: {
      company: string;
      employeeId: number;
      expiresInHours: number;
    }) => {
      const { data } =
        await axiosInstance.post<CreateEmployeeUpdateLinkResponse>(
          `/${encodeURIComponent(company)}/employees/${employeeId}/update-links`,
          { expires_in_hours: expiresInHours },
        );
      return data;
    },
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({
        queryKey: [
          "employee-update-links",
          variables.company,
          variables.employeeId,
        ],
      });
      queryClient.invalidateQueries({
        queryKey: ["employee-update-links-all", variables.company],
      });
      toast.success(
        response.message ?? "Enlace de actualización generado correctamente.",
      );
    },
    onError: (error: unknown) => {
      notifyError(error, { action: "generar el enlace de actualización" });
    },
  });
};

export const useRevokeEmployeeUpdateLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      company,
      employeeId,
      linkId,
    }: {
      company: string;
      employeeId: number;
      linkId: number;
    }) => {
      const { data } = await axiosInstance.delete<{
        message: string;
        link: EmployeeUpdateLinkRecord;
      }>(
        `/${encodeURIComponent(company)}/employees/${employeeId}/update-links/${linkId}`,
      );
      return data;
    },
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({
        queryKey: [
          "employee-update-links",
          variables.company,
          variables.employeeId,
        ],
      });
      queryClient.invalidateQueries({
        queryKey: ["employee-update-links-all", variables.company],
      });
      toast.success(response.message ?? "Enlace revocado correctamente.");
    },
    onError: (error: unknown) => {
      notifyError(error, { action: "revocar el enlace" });
    },
  });
};
