import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import type {
  AuditMinute,
  StoreAuditMinutePayload,
  UpdateAuditMinutePayload,
} from "@/types/sms/audit-minute";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface CreateAuditMinuteData {
  company: string;
  auditNumber: string;
  data: StoreAuditMinutePayload;
}

interface UpdateAuditMinuteData {
  company: string;
  auditNumber: string;
  data: UpdateAuditMinutePayload;
}

interface DeleteAuditMinuteData {
  company: string;
  auditNumber: string;
}

function invalidateAuditMinute(
  queryClient: ReturnType<typeof useQueryClient>,
  company: string,
  auditNumber: string,
  minute?: AuditMinute,
) {
  // La pantalla de detalle del acta se abre justo después de guardar. Si ya
  // dejamos ahí la respuesta de la mutación, se pinta al instante en lugar de
  // mostrar un estado vacío mientras termina el refetch.
  if (minute?.control_number) {
    queryClient.setQueryData(["audit-minute", company, auditNumber], minute);
  }

  queryClient.invalidateQueries({ queryKey: ["audits", company] });
  // Cubre la ficha por id y la ficha por correlativo.
  queryClient.invalidateQueries({ queryKey: ["audit", company] });
  queryClient.invalidateQueries({ queryKey: ["audit-by-number", company] });
  queryClient.invalidateQueries({
    queryKey: ["audit-minute", company, auditNumber],
  });
  queryClient.invalidateQueries({ queryKey: ["next-audit-minute-number"] });
}

export const useCreateAuditMinute = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      auditNumber,
      data,
    }: CreateAuditMinuteData): Promise<AuditMinute> => {
      const response = await axiosInstance.post(
        `/${company}/sms/audits/${encodeURIComponent(auditNumber)}/minute`,
        data,
      );

      return response.data.data;
    },
    onSuccess: (minute, variables) => {
      invalidateAuditMinute(
        queryClient,
        variables.company,
        variables.auditNumber,
        minute,
      );
      toast.success("¡Acta creada!", {
        description: "El acta de auditoría se ha registrado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "crear el acta de auditoría" });
    },
  });

  return { createAuditMinute: mutation };
};

export const useUpdateAuditMinute = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      auditNumber,
      data,
    }: UpdateAuditMinuteData): Promise<AuditMinute> => {
      const response = await axiosInstance.patch(
        `/${company}/sms/audits/${encodeURIComponent(auditNumber)}/minute`,
        data,
      );

      return response.data.data;
    },
    onSuccess: (minute, variables) => {
      invalidateAuditMinute(
        queryClient,
        variables.company,
        variables.auditNumber,
        minute,
      );
      toast.success("¡Acta actualizada!", {
        description: "Los cambios del acta se han guardado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar el acta de auditoría" });
    },
  });

  return { updateAuditMinute: mutation };
};

export const useDeleteAuditMinute = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      auditNumber,
    }: DeleteAuditMinuteData): Promise<void> => {
      await axiosInstance.delete(
        `/${company}/sms/audits/${encodeURIComponent(auditNumber)}/minute`,
      );
    },
    onSuccess: (_data, variables) => {
      invalidateAuditMinute(
        queryClient,
        variables.company,
        variables.auditNumber,
      );
      toast.success("¡Acta eliminada!", {
        description: "El acta de auditoría se ha eliminado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "eliminar el acta de auditoría" });
    },
  });

  return { deleteAuditMinute: mutation };
};
