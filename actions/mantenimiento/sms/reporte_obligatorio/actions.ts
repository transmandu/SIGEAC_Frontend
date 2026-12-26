import axiosInstance from "@/lib/axios";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { notifyError } from "@/lib/notify-error";

interface ObligatoryReportData {
  report_date: Date | string;
  report_time: string;
  incident_date: Date | string;
  incident_time: string;
  incident_location_id: string;
  report_location_id: string;
  name: string;
  last_name: string;
  phone_number?: string;
  email?: string;
  incidents?: string[];
  other_incidents?: string;
  description: string;
  status: string;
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
    incident_location?: string;
    incident_location_id?: string;
    report_location_id?: string;
    report_date: Date | string;
    report_time?: string;
    incident_date: Date | string;
    incident_time: string;
    flight_time?: string;
    pilot_id?: string | number;
    copilot_id?: string | number;
    aircraft_id?: string | number;
    flight_number?: string;
    flight_origin?: string;
    flight_destiny?: string;
    flight_alt_destiny?: string;
    name?: string;
    last_name?: string;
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
      data,
      company,
    }: {
      company: string;
      data: ObligatoryReportData;
    }) => {
      const response = await axiosInstance.post(
        `/${company}/aeronautical/sms/obligatory-reports`,
        data,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
      return response.data;
    },
    onSuccess: (_, data) => {
      queryClient.invalidateQueries({
        queryKey: ["obligatory-reports", data.company],
      });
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
      await axiosInstance.delete(
        `/${company}/sms/aeronautical/obligatory-reports/${id}`,
      );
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
        `/${company}/aeronautical/sms/update-obligatory-reports/${id}`,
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

export const useGetNextReportNumber = (company: string | null) => {
  return useQuery<NextNumberResponse>({
    queryKey: ["next-obligatory-report-number", company],
    queryFn: async () => {
      const { data } = await axiosInstance.get(
        `/${company}/sms/next-obligatory-report-number`,
      );
      return data;
    },
    enabled: !!company,
    staleTime: 5000,
    retry: 1,
  });
};
