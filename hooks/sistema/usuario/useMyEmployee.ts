import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import axios from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useAuth } from "@/contexts/AuthContext";
import type { EmployeePersonalReference } from "@/types";

export interface MyEmployeeLocation {
  id: number;
  name: string | null;
  address: string | null;
  cod_iata: string | null;
}

export type BasicDataField =
  | "email"
  | "blood_type"
  | "marital_status"
  | "rif_type"
  | "rif"
  | "education_level"
  | "phone"
  | "birth_date"
  | "address"
  | "country"
  | "state"
  | "city"
  | "municipality"
  | "parish"
  | "personal_references";

export interface BasicDataFieldCooldown {
  last_updated_at: string;
  next_editable_at: string;
  days_remaining: number;
}

export interface MyEmployee {
  id: number;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  second_last_name: string | null;
  dni: string;
  dni_type: string;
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
  department: { id: number; name: string } | null;
  job_title: { id: number; name: string } | null;
  location: MyEmployeeLocation | null;
  employee_company: string;
  isActive: boolean;
  user_id: number;
  photo_url: string | null;
  photo_url_lg: string | null;
  basic_data_cooldowns?: Partial<
    Record<BasicDataField, BasicDataFieldCooldown>
  >;
}

export interface UpdateMyEmployeeBasicDataPayload {
  company: string;
  data: {
    email?: string;
    blood_type?: string;
    marital_status?: string;
    rif_type?: string;
    rif?: string;
    education_level?: string;
    phone?: string;
    birth_date?: string;
    address?: string;
    country?: string;
    state?: string;
    city?: string;
    municipality?: string;
    parish?: string;
    personal_references?: Array<{
      id?: number | null;
      first_name: string;
      last_name: string;
      relationship: string | null;
      phone: string;
      years_known: number | null;
      address: string | null;
      parish: string | null;
      municipality: string | null;
      city: string | null;
      state: string | null;
      country: string | null;
    }>;
  };
}

interface UpdateMyEmployeeResponse {
  message: string;
  employee: MyEmployee;
}

const fetchMyEmployee = async (company: string): Promise<MyEmployee | null> => {
  try {
    const { data } = await axios.get<{ employee: MyEmployee | null }>(
      "/me/employee",
      {
        params: { company },
      },
    );

    return data.employee;
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } })?.response
      ?.status;
    if (status === 404) {
      return null;
    }
    throw error;
  }
};

export const useMyEmployee = () => {
  const { user } = useAuth();
  const { selectedCompany } = useCompanyStore();

  const companySlug = selectedCompany?.slug;

  return useQuery({
    queryKey: ["me-employee", companySlug, user?.id],

    enabled: !!user?.id && !!companySlug,

    queryFn: () => fetchMyEmployee(companySlug!),

    staleTime: 1000 * 60 * 5,

    /**
     * El Navbar es persistente, así que este hook nunca se remonta: sin esto
     * nada renovaría la URL firmada de la foto y expiraría en una pestaña
     * dejada abierta. Respeta staleTime, así que no refetchea en cada alt-tab.
     */
    refetchOnWindowFocus: true,

    retry: false,
  });
};

export const useUpdateMyEmployee = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ company, data }: UpdateMyEmployeeBasicDataPayload) => {
      if (!company) {
        throw new Error("Compañía no especificada.");
      }

      const { data: response } = await axios.patch<UpdateMyEmployeeResponse>(
        `/${encodeURIComponent(company)}/me/employee`,
        data,
      );

      return response;
    },

    onSuccess: (response, variables) => {
      queryClient.setQueriesData<MyEmployee | null>(
        { queryKey: ["me-employee"] },
        (current) => {
          if (!current || current.id !== response.employee.id) {
            return current;
          }
          return response.employee;
        },
      );

      queryClient.invalidateQueries({ queryKey: ["me-employee"] });
      queryClient.invalidateQueries({
        queryKey: ["employees", variables.company],
      });
      queryClient.invalidateQueries({
        queryKey: ["employee", variables.company, response.employee.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["employee-change-logs", variables.company],
      });
      queryClient.invalidateQueries({ queryKey: ["my-birthday-today"] });

      toast.success(
        response?.message ?? "Datos básicos actualizados correctamente.",
      );
    },

    onError: (error: unknown) => {
      notifyError(error, { action: "actualizar sus datos básicos" });
    },
  });
};
