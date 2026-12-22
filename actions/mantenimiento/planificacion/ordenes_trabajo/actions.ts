import type { ConfirmedReason } from "@/components/dialogs/mantenimiento/planificacion/ReasonConfirmDialog";
import axiosInstance from "@/lib/axios";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { EditReasonValue } from "@/components/forms/mantenimiento/planificacion/EditReasonFields";
import { invalidatePlanificationAudit } from "@/hooks/mantenimiento/planificacion/useGetPlanificationAuditStats";
import { notifyError } from "@/lib/notify-error";

interface event {
  title: string;
  start: string;
  end: string;
  description?: string;
}
interface CreateWOData {
  description: string;
  elaborated_by: string;
  reviewed_by: string;
  approved_by: string;
  date: string;
  aircraft_id: string;
  location_id: string;
  client_id?: number;
  client_name?: string;
  authorizing?: "PROPIETARIO" | "EXPLOTADOR";
  work_order_task?: {
    description_task: string;
    ata: string;
    maintenance_catalog_task_id?: number | null;
    origin_manual?: string | null;
    material?: string | null;
    task_items?: {
      part_number?: string;
      alternate_part_number?: string;
    }[];
  }[];
}

export const useCreateWorkOrder = () => {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async ({
      data,
      company,
    }: {
      data: CreateWOData;
      company: string;
    }) => {
      const { data: response } = await axiosInstance.post(
        `/${company}/work-orders`,
        data,
      );
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["work-orders"],
        exact: false,
      });
      toast.success("¡Creado!", {
        description: `La orden de trabajo ha sido registrado correctamente.`,
      });
    },
    onError: (error) => {
      notifyError(error, { action: "registrar la orden de trabajo" });
      console.log(error);
    },
  });
  return {
    createWorkOrder: createMutation,
  };
};

export const useDeleteWorkOrder = () => {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: async ({
      id,
      company,
      reason,
    }: {
      id: number | string;
      company: string;
      reason: ConfirmedReason;
    }) => {
      await axiosInstance.delete(`/${company}/work-orders/${id}`, {
        data: reason,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["work-orders"],
        exact: false,
      });
      queryClient.invalidateQueries({ queryKey: ["work-order"], exact: false });
      invalidatePlanificationAudit(queryClient);
      toast.success("¡Eliminado!", {
        description: `¡La orden de trabajo ha sido eliminada correctamente!`,
      });
    },
  });

  return {
    deleteWorkOrder: deleteMutation,
  };
};

// Edita la cabecera de la orden. Las tareas se editan una a una más abajo.
interface UpdateWOData extends EditReasonValue {
  order_number?: string;
  description?: string;
  elaborated_by?: string;
  reviewed_by?: string;
  approved_by?: string;
  date?: string;
  aircraft_id?: string;
  document?: File;
}

export const useUpdateWorkOrder = () => {
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
      company,
    }: {
      id: number | string;
      data: UpdateWOData;
      company: string;
    }) => {
      await axiosInstance.post(
        `/${company}/work-orders/${id}`,
        { ...data, _method: "PUT" },
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["work-orders"],
        exact: false,
      });
      queryClient.invalidateQueries({ queryKey: ["work-order"], exact: false });
      invalidatePlanificationAudit(queryClient);
      toast.success("¡Actualizado!", {
        description: `La orden de trabajo ha sido actualizada correctamente.`,
      });
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar la orden de trabajo" });
      console.log(error);
    },
  });

  return { updateWorkOrder: updateMutation };
};

interface UpdateWOTaskData extends EditReasonValue {
  description_task?: string;
  ata?: string;
  material?: string | null;
}

export const useUpdateWorkOrderTask = () => {
  const queryClient = useQueryClient();

  const updateTaskMutation = useMutation({
    mutationFn: async ({
      id,
      data,
      company,
    }: {
      id: number | string;
      data: UpdateWOTaskData;
      company: string;
    }) => {
      await axiosInstance.put(`/${company}/update-work-order-task/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["work-orders"],
        exact: false,
      });
      invalidatePlanificationAudit(queryClient);
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar la tarea" });
      console.log(error);
    },
  });

  return { updateWorkOrderTask: updateTaskMutation };
};

export const useDeleteWorkOrderTask = () => {
  const queryClient = useQueryClient();

  const deleteTaskMutation = useMutation({
    mutationFn: async ({
      id,
      company,
      reason,
    }: {
      id: number | string;
      company: string;
      reason: ConfirmedReason;
    }) => {
      await axiosInstance.delete(`/${company}/work-order-tasks/${id}`, {
        data: reason,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["work-orders"],
        exact: false,
      });
      invalidatePlanificationAudit(queryClient);
      toast.success("¡Eliminada!", {
        description: "La tarea ha sido eliminada correctamente.",
      });
    },
  });

  return { deleteWorkOrderTask: deleteTaskMutation };
};

interface AddWOTaskData {
  description_task: string;
  ata: string;
  material?: string | null;
  task_items?: { part_number: string; alternate_part_number?: string }[];
}

export const useAddWorkOrderTask = () => {
  const queryClient = useQueryClient();

  const addTaskMutation = useMutation({
    mutationFn: async ({
      work_order_id,
      data,
      company,
    }: {
      work_order_id: number | string;
      data: AddWOTaskData;
      company: string;
    }) => {
      await axiosInstance.post(
        `/${company}/${work_order_id}/store-work-order-task`,
        {
          ...data,
          task_items: data.task_items ?? [],
          task_number: "N/A",
          origin_manual: null,
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["work-orders"],
        exact: false,
      });
    },
    onError: (error) => {
      notifyError(error, { action: "agregar la tarea" });
      console.log(error);
    },
  });

  return { addWorkOrderTask: addTaskMutation };
};

export const useCloseWorkOrder = () => {
  const queryClient = useQueryClient();

  const closeMutation = useMutation({
    mutationFn: async ({
      id,
      company,
    }: {
      id: number | string;
      company: string;
    }) => {
      // Usamos PATCH solo para cambiar el status
      await axiosInstance.patch(`/${company}/work-orders/${id}`, {
        status: "CLOSED",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["work-orders"],
        exact: false,
      });
      queryClient.invalidateQueries({ queryKey: ["work-order"], exact: false });
      toast.success("¡Orden cerrada!", {
        description: "La orden de trabajo ha sido cerrada correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "cerrar la orden de trabajo" });
    },
  });

  return { closeWorkOrder: closeMutation };
};

export const useReopenWorkOrder = () => {
  const queryClient = useQueryClient();

  const reopenMutation = useMutation({
    mutationFn: async ({
      id,
      company,
    }: {
      id: number | string;
      company: string;
    }) => {
      const { data } = await axiosInstance.post(
        `/${company}/work-orders/${id}/reopen`,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["work-orders"],
        exact: false,
      });
      queryClient.invalidateQueries({ queryKey: ["work-order"], exact: false });
      invalidatePlanificationAudit(queryClient);
      toast.success("¡Orden reabierta!", {
        description:
          "La orden de trabajo volvió a estado OPEN y ya puede editarse.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "reabrir la orden de trabajo" });
    },
  });

  return { reopenWorkOrder: reopenMutation };
};
