import type { ConfirmedReason } from "@/components/dialogs/mantenimiento/planificacion/ReasonConfirmDialog";
import axiosInstance from "@/lib/axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { EditReasonValue } from "@/components/forms/mantenimiento/planificacion/EditReasonFields";
import { invalidatePlanificationAudit } from "@/hooks/mantenimiento/planificacion/useGetPlanificationAuditStats";
import { notifyError } from "@/lib/notify-error";

import type { QueryClient } from "@tanstack/react-query";

/**
 * Un día de vuelo suma o resta horas y ciclos a la aeronave y a sus partes: además de
 * la lista de días, quedan viejos los totales de las aeronaves, los promedios
 * y el historial por rango.
 */
export const invalidateFlightData = (queryClient: QueryClient) => {
  queryClient.invalidateQueries({ queryKey: ["flight-control"] });
  queryClient.invalidateQueries({ queryKey: ["flights-by-date-range"] });
  queryClient.invalidateQueries({ queryKey: ["average-cycles-hours"] });
  queryClient.invalidateQueries({ queryKey: ["aircrafts"] });
  queryClient.invalidateQueries({ queryKey: ["aircraft"] });
  invalidatePlanificationAudit(queryClient);
};

export interface FlightLegInput {
  id?: number;
  flight_number?: string | null;
  origin?: string | null;
  destination?: string | null;
  aircraft_operator?: string | null;
  flight_hours: number;
  flight_cycles: number;
}

export interface CreateFlightDayPayload {
  aircraft_id: string | number;
  /** Fecha de calendario `yyyy-MM-dd`, no un instante. */
  flight_date: string;
  total_hours: number;
  total_cycles: number;
  is_manual_total: boolean;
  notes?: string | null;
  flights?: FlightLegInput[];
}

export interface UpdateFlightDayPayload extends EditReasonValue {
  flight_date: string;
  total_hours: number;
  total_cycles: number;
  is_manual_total: boolean;
  notes?: string | null;
  flights?: FlightLegInput[];
}

export const useCreateFlightControl = () => {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async ({
      data,
      company,
    }: {
      data: CreateFlightDayPayload;
      company: string;
    }) => {
      await axiosInstance.post(`/${company}/flight-control`, data);
    },
    onSuccess: () => {
      invalidateFlightData(queryClient);
      toast.success("¡Registrado!", {
        description: "El día de vuelo ha sido registrado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "registrar el día de vuelo" });
    },
  });
  return {
    createFlightControl: createMutation,
  };
};

export const useUpdateFlightControl = () => {
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
      company,
    }: {
      id: string | number;
      data: UpdateFlightDayPayload;
      company: string;
    }) => {
      await axiosInstance.put(`/${company}/flight-control/${id}`, data);
    },
    onSuccess: () => {
      invalidateFlightData(queryClient);
      toast.success("¡Actualizado!", {
        description: "El día de vuelo ha sido actualizado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar el día de vuelo" });
    },
  });
  return {
    updateFlightControl: updateMutation,
  };
};

export const useDeleteFlightControl = () => {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationKey: ["flight-control"],
    mutationFn: async ({
      company,
      id,
      reason,
    }: {
      company: string;
      id: string | number;
      reason: ConfirmedReason;
    }) => {
      await axiosInstance.delete(`/${company}/flight-control/${id}`, {
        data: reason,
      });
    },
    onSuccess: () => {
      invalidateFlightData(queryClient);
      toast.success("¡Eliminado!", {
        description: "El día de vuelo ha sido eliminado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "eliminar el día de vuelo" });
    },
  });

  return {
    deleteFlightControl: deleteMutation,
  };
};

export const useAddFlightLeg = () => {
  const queryClient = useQueryClient();

  const addLegMutation = useMutation({
    mutationFn: async ({
      company,
      dayId,
      data,
    }: {
      company: string;
      dayId: string | number;
      data: Omit<FlightLegInput, "id">;
    }) => {
      await axiosInstance.post(
        `/${company}/flight-days/${dayId}/flights`,
        data,
      );
    },
    onSuccess: () => {
      invalidateFlightData(queryClient);
      toast.success("¡Vuelo agregado!", {
        description:
          "El vuelo individual ha sido agregado al día correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "agregar el vuelo al día" });
    },
  });

  return {
    addFlightLeg: addLegMutation,
  };
};

export const useDeleteFlightLeg = () => {
  const queryClient = useQueryClient();

  const deleteLegMutation = useMutation({
    mutationFn: async ({
      company,
      id,
      reason,
    }: {
      company: string;
      id: string | number;
      reason: ConfirmedReason;
    }) => {
      await axiosInstance.delete(`/${company}/flight-legs/${id}`, {
        data: reason,
      });
    },
    onSuccess: () => {
      invalidateFlightData(queryClient);
      toast.success("¡Eliminado!", {
        description: "El vuelo individual ha sido eliminado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "eliminar el vuelo individual" });
    },
  });

  return {
    deleteFlightLeg: deleteLegMutation,
  };
};
