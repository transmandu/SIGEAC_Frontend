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
  auditId: number;
  data: StoreAuditMinutePayload;
}

interface UpdateAuditMinuteData {
  company: string;
  auditId: number;
  data: UpdateAuditMinutePayload;
}

interface DeleteAuditMinuteData {
  company: string;
  auditId: number;
}

function invalidateAuditMinute(
  queryClient: ReturnType<typeof useQueryClient>,
  company: string,
  auditId: number,
) {
  queryClient.invalidateQueries({ queryKey: ["audits", company] });
  queryClient.invalidateQueries({
    queryKey: ["audit", company, String(auditId)],
  });
  queryClient.invalidateQueries({
    queryKey: ["audit-minute", company, String(auditId)],
  });
  queryClient.invalidateQueries({ queryKey: ["next-audit-minute-number"] });
}

export const useCreateAuditMinute = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      auditId,
      data,
    }: CreateAuditMinuteData): Promise<AuditMinute> => {
      const response = await axiosInstance.post(
        `/${company}/sms/audits/${auditId}/minute`,
        data,
      );

      return response.data.data;
    },
    onSuccess: (_data, variables) => {
      invalidateAuditMinute(queryClient, variables.company, variables.auditId);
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
      auditId,
      data,
    }: UpdateAuditMinuteData): Promise<AuditMinute> => {
      const response = await axiosInstance.patch(
        `/${company}/sms/audits/${auditId}/minute`,
        data,
      );

      return response.data.data;
    },
    onSuccess: (_data, variables) => {
      invalidateAuditMinute(queryClient, variables.company, variables.auditId);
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
      auditId,
    }: DeleteAuditMinuteData): Promise<void> => {
      await axiosInstance.delete(`/${company}/sms/audits/${auditId}/minute`);
    },
    onSuccess: (_data, variables) => {
      invalidateAuditMinute(queryClient, variables.company, variables.auditId);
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
