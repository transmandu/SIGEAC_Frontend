import axiosInstance from "@/lib/axios";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { notifyError } from "@/lib/notify-error";

interface ObligatoryReportData {
  report_number?: string;
  description: string;
  incident_location: string;
  report_date: Date | string;
  incident_date: Date | string;
  incident_time: string;
  flight_time: string;
  pilot_id: string;
  copilot_id: string;
  aircraft_id: string;
  flight_number: string;
  flight_origin: string;
  flight_destiny: string;
  flight_alt_destiny: string;
  incidents?: string[];
  other_incidents?: string;
  status: string;
  email?: string | null;
  phone_number?: string | null;
  image?: File | string;
  document?: File | string;
  library_folder_paths?: string[];
  captcha_token?: string;
}

interface UpdateObligatoryReportData {
  company: string | null;
  id: string;
  data: {
    report_number?: string;
    description: string;
    incident_location: string;
    report_date: Date | string;
    incident_date: Date | string;
    incident_time: string;
    flight_time: string;
    pilot_id: string | number;
    copilot_id: string | number;
    aircraft_id: string | number;
    flight_number: string;
    flight_origin: string;
    flight_destiny: string;
    flight_alt_destiny: string;
    incidents?: string[];
    status: string;
    danger_identification_id?: string | number | null;
    other_incidents?: string;
    email?: string | null;
    phone_number?: string | null;
    image?: string | File;
    document?: string | File;
    library_folder_paths?: string[];
  };
}

interface NextNumberResponse {
  next_number: string;
}

export const useCreateObligatoryReport = () => {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: async ({
      company,
      data,
    }: {
      company: string;
      data: ObligatoryReportData;
    }) => {
      const response = await axiosInstance.post(
        `/${company}/sms/obligatory-reports`,
        data,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["obligatory-reports"] });
      toast.success("¡Creado!", {
        description: ` El reporte obligatorio ha sido creado correctamente.`,
      });
    },
    onError: (error) => {
      notifyError(error, { action: "crear el reporte obligatorio" });
      console.log(error);
    },
  });
  return {
    createObligatoryReport: createMutation,
  };
};

export const useDeleteObligatoryReport = () => {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationKey: ["obligatory-reports"],
    mutationFn: async ({
      company,
      id,
    }: {
      company: string | null;
      id: string;
    }) => {
      await axiosInstance.delete(`/${company}/sms/obligatory-reports/${id}`);
    },
    onSuccess: (_, data) => {
      queryClient.invalidateQueries({
        queryKey: ["danger-identifications", data.company],
      });
      queryClient.invalidateQueries({ queryKey: ["obligatory-reports"] });
      toast.success("¡Eliminado!", {
        description: `¡El reporte ha sido eliminada correctamente!`,
      });
    },
    onError: (e) => {
      notifyError(e, { action: "eliminar el reporte" });
    },
  });

  return {
    deleteObligatoryReport: deleteMutation,
  };
};

export const useUpdateObligatoryReport = () => {
  const queryClient = useQueryClient();

  const updateObligatoryReportMutation = useMutation({
    mutationKey: ["obligatory-reports"],
    mutationFn: async ({ company, id, data }: UpdateObligatoryReportData) => {
      await axiosInstance.post(
        `/${company}/sms/update-obligatory-reports/${id}`,
        data,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["obligatory-reports"] });
      toast.success("¡Actualizado!", {
        description: `El reporte obligatorio ha sido actualizado correctamente.`,
      });
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar el reporte obligatorio" });
      console.log(error);
    },
  });
  return {
    updateObligatoryReport: updateObligatoryReportMutation,
  };
};

export const useAcceptObligatoryReport = () => {
  const queryClient = useQueryClient();

  const acceptObligatoryReportMutation = useMutation({
    mutationKey: ["obligatory-reports"],
    mutationFn: async ({ company, id, data }: UpdateObligatoryReportData) => {
      await axiosInstance.patch(
        `/${company}/sms/accept-obligatory-reports/${id}`,
        data,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["obligatory-reports"] });
      toast.success("¡Actualizado!", {
        description: `El reporte obligatorio ha sido aceptado correctamente.`,
      });
    },
    onError: (error) => {
      notifyError(error, { action: "aceptar el reporte obligatorio" });
      console.log(error);
    },
  });
  return {
    acceptObligatoryReport: acceptObligatoryReportMutation,
  };
};

export const useGetNextReportNumber = (
  company: string | null,
  enabled = true,
) => {
  return useQuery<NextNumberResponse>({
    queryKey: ["next-obligatory-report-number", company],
    queryFn: async () => {
      const { data } = await axiosInstance.get(
        `/${company}/sms/next-obligatory-report-number`,
      );
      return data;
    },
    enabled: !!company && enabled,
    staleTime: 5000,
    retry: 1,
  });
};
