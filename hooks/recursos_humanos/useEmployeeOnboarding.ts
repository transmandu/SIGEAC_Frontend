import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import type { Employee, EmployeePersonalReference } from "@/types";

export type OnboardingRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface EmployeeOnboardingLink {
  id: number;
  type: "ONBOARDING_CREATE";
  is_active: boolean;
  status: "ACTIVE" | "DISABLED" | "REVOKED";
  url_path: string | null;
  created_by: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface EmployeeOnboardingRequestRecord {
  id: number;
  status: OnboardingRequestStatus;
  full_name: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  second_last_name: string | null;
  dni_type: string;
  dni: string;
  gender: "MALE" | "FEMALE";
  blood_type: string | null;
  marital_status?: string | null;
  rif_type?: string | null;
  rif?: string | null;
  education_level?: string | null;
  birth_date: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  municipality?: string | null;
  parish?: string | null;
  personal_references?: EmployeePersonalReference[];
  employee_id: number | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  created_at: string | null;
}

export interface OnboardingRequestsResponse {
  data: EmployeeOnboardingRequestRecord[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
  };
}

export interface OnboardingRequestsParams {
  status?: OnboardingRequestStatus;
  search?: string;
  page?: number;
  per_page?: number;
}

export const useGetEmployeeOnboardingLink = (
  company?: string,
  enabled = true,
) =>
  useQuery({
    queryKey: ["employee-onboarding-link", company],
    queryFn: async (): Promise<EmployeeOnboardingLink> => {
      const { data } = await axiosInstance.get<{
        link: EmployeeOnboardingLink;
      }>(`/${encodeURIComponent(company!)}/employee-onboarding/link`);
      return data.link;
    },
    enabled: Boolean(company) && enabled,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: true,
  });

export const useToggleEmployeeOnboardingLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      company,
      isActive,
    }: {
      company: string;
      isActive: boolean;
    }) => {
      const { data } = await axiosInstance.patch<{
        message: string;
        link: EmployeeOnboardingLink;
      }>(`/${encodeURIComponent(company)}/employee-onboarding/link`, {
        is_active: isActive,
      });
      return data;
    },
    onSuccess: (response, variables) => {
      queryClient.setQueryData(
        ["employee-onboarding-link", variables.company],
        response.link,
      );
      toast.success(response.message);
    },
    onError: (error: unknown) => {
      notifyError(error, { action: "actualizar el estado del enlace" });
    },
  });
};

export const useGetEmployeeOnboardingRequests = (
  company?: string,
  params: OnboardingRequestsParams = {},
  enabled = true,
) =>
  useQuery({
    queryKey: ["employee-onboarding-requests", company, params],
    queryFn: async (): Promise<OnboardingRequestsResponse> => {
      const { data } = await axiosInstance.get<OnboardingRequestsResponse>(
        `/${encodeURIComponent(company!)}/employee-onboarding/requests`,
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
    refetchOnWindowFocus: true,
  });

export interface ApproveOnboardingRequestPayload {
  company: string;
  requestId: number;
  first_name: string;
  middle_name?: string;
  last_name: string;
  second_last_name?: string;
  dni: string;
  dni_type: string;
  blood_type?: string;
  gender: "MALE" | "FEMALE";
  marital_status?: string;
  rif_type?: string;
  rif?: string;
  education_level?: string;
  birth_date?: string;
  email?: string;
  phone?: string;
  address?: string;
  country?: string;
  state?: string;
  city?: string;
  municipality?: string;
  parish?: string;
  personal_references?: EmployeePersonalReference[];
  start_date?: string;
  job_title_id: string;
  department_id: string;
  location_id: string;
  user_id?: string;
  profile_photo?: File;
}

export const useApproveEmployeeOnboardingRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ApproveOnboardingRequestPayload) => {
      const { company, requestId, profile_photo, ...rest } = payload;
      const formData = new FormData();

      for (const [key, value] of Object.entries(rest)) {
        if (value === undefined || value === null) continue;
        if (key === "personal_references") {
          formData.append(key, JSON.stringify(value));
        } else if (String(value) !== "") {
          formData.append(key, String(value));
        }
      }

      if (profile_photo) {
        formData.append("profile_photo", profile_photo);
      }

      const { data } = await axiosInstance.post<{
        message: string;
        employee: Employee;
        request: EmployeeOnboardingRequestRecord;
      }>(
        `/${encodeURIComponent(company)}/employee-onboarding/requests/${requestId}/approve`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );

      return data;
    },
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["employee-onboarding-requests", variables.company],
      });
      queryClient.invalidateQueries({
        queryKey: ["employees", variables.company],
      });
      queryClient.invalidateQueries({
        queryKey: ["employee-change-logs", variables.company],
      });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success(
        response.message ??
          "Solicitud aprobada y empleado creado correctamente.",
      );
    },
    onError: (error: unknown) => {
      notifyError(error, { action: "aprobar la solicitud" });
    },
  });
};

export const useRejectEmployeeOnboardingRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      company,
      requestId,
      rejectionReason,
    }: {
      company: string;
      requestId: number;
      rejectionReason?: string;
    }) => {
      const { data } = await axiosInstance.post<{
        message: string;
        request: EmployeeOnboardingRequestRecord;
      }>(
        `/${encodeURIComponent(company)}/employee-onboarding/requests/${requestId}/reject`,
        { rejection_reason: rejectionReason?.trim() || undefined },
      );
      return data;
    },
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["employee-onboarding-requests", variables.company],
      });
      toast.success(response.message ?? "Solicitud rechazada correctamente.");
    },
    onError: (error: unknown) => {
      notifyError(error, { action: "rechazar la solicitud" });
    },
  });
};
