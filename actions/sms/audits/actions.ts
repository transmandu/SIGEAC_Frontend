import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import type {
  Audit,
  StoreAuditPayload,
  UpdateAuditPayload,
} from "@/types/sms/audit";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface CreateAuditData {
  company: string;
  data: StoreAuditPayload;
  document?: File;
  libraryFolderPaths?: string[];
}

interface UpdateAuditData {
  company: string;
  id: number;
  data: UpdateAuditPayload;
  document?: File;
  libraryFolderPaths?: string[];
}

/**
 * Arma el FormData de una auditoría. El documento y las carpetas los maneja
 * el backend (patrón Gestión de Cambio / SMSActivity); el resto viaja como
 * JSON anidado en multipart.
 */
function buildFormData(
  data: UpdateAuditPayload,
  document?: File,
  libraryFolderPaths: string[] = [],
): FormData {
  const formData = new FormData();

  if (data.number) formData.append("number", data.number);
  if (data.audit_date) formData.append("audit_date", data.audit_date);
  if (data.audited_company_name) {
    formData.append("audited_company_name", data.audited_company_name);
  }
  if (data.audited_company_responsible) {
    formData.append(
      "audited_company_responsible",
      data.audited_company_responsible,
    );
  }
  if (data.evaluated_area) {
    formData.append("evaluated_area", data.evaluated_area);
  }
  if (data.audit_type) formData.append("audit_type", data.audit_type);
  if (data.auditor_name) formData.append("auditor_name", data.auditor_name);
  if (data.evaluation_criterion) {
    formData.append("evaluation_criterion", data.evaluation_criterion);
  }

  data.answers?.forEach((answer, index) => {
    if (answer.id !== undefined) {
      formData.append(`answers[${index}][id]`, String(answer.id));
    }
    if (answer.audit_question_id != null) {
      formData.append(
        `answers[${index}][audit_question_id]`,
        String(answer.audit_question_id),
      );
    }
    formData.append(`answers[${index}][compliance]`, answer.compliance);
    if (answer.observations) {
      formData.append(`answers[${index}][observations]`, answer.observations);
    }
  });

  data.findings?.forEach((finding, index) => {
    formData.append(`findings[${index}][kind]`, finding.kind);
    formData.append(`findings[${index}][description]`, finding.description);
  });

  libraryFolderPaths.forEach((path) =>
    formData.append("library_folder_paths[]", path),
  );

  if (document instanceof File) formData.append("document", document);

  return formData;
}

export const useCreateAudit = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      data,
      document,
      libraryFolderPaths = [],
    }: CreateAuditData): Promise<Audit> => {
      const formData = buildFormData(data, document, libraryFolderPaths);
      const response = await axiosInstance.post(
        `/${company}/sms/audits`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );

      return response.data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["audits", variables.company],
      });
      queryClient.invalidateQueries({ queryKey: ["next-audit-number"] });
      toast.success("¡Creada!", {
        description: "La auditoría se ha creado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "crear la auditoría" });
    },
  });

  return { createAudit: mutation };
};

export const useUpdateAudit = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      id,
      data,
      document,
      libraryFolderPaths = [],
    }: UpdateAuditData): Promise<Audit> => {
      const formData = buildFormData(data, document, libraryFolderPaths);
      formData.append("_method", "PATCH");

      const response = await axiosInstance.post(
        `/${company}/sms/audits/${id}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );

      return response.data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["audits", variables.company],
      });
      queryClient.invalidateQueries({
        queryKey: ["audit", variables.company, String(variables.id)],
      });
      queryClient.invalidateQueries({ queryKey: ["next-audit-number"] });
      toast.success("¡Actualizada!", {
        description: "La auditoría se ha actualizado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar la auditoría" });
    },
  });

  return { updateAudit: mutation };
};

export const useDeleteAudit = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      id,
    }: {
      company: string;
      id: number;
    }): Promise<void> => {
      await axiosInstance.delete(`/${company}/sms/audits/${id}`);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["audits", variables.company],
      });
      queryClient.invalidateQueries({
        queryKey: ["audit", variables.company, String(variables.id)],
      });
      toast.success("¡Eliminada!", {
        description: "La auditoría se ha eliminado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, { action: "eliminar la auditoría" });
    },
  });

  return { deleteAudit: mutation };
};
