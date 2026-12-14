import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import type {
  ExternalAuditQuestionnaire,
  StoreExternalAuditQuestionnairePayload,
  UpdateExternalAuditQuestionnairePayload,
} from "@/types/sms/external-audit-questionnaire";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface CreateExternalAuditQuestionnaireData {
  company: string;
  data: StoreExternalAuditQuestionnairePayload;
  document?: File;
  libraryFolderPaths?: string[];
}

interface UpdateExternalAuditQuestionnaireData {
  company: string;
  id: number;
  data: UpdateExternalAuditQuestionnairePayload;
  document?: File;
  libraryFolderPaths?: string[];
}

/**
 * Arma el FormData de un cuestionario. El documento y las carpetas los maneja
 * el backend (patrón Gestión de Cambio / SMSActivity); el resto viaja como
 * JSON anidado en multipart.
 */
function buildFormData(
  data: UpdateExternalAuditQuestionnairePayload,
  document?: File,
  libraryFolderPaths: string[] = [],
): FormData {
  const formData = new FormData();

  if (data.number) formData.append("number", data.number);
  if (data.audit_date) formData.append("audit_date", data.audit_date);
  if (data.audited_company_id != null) {
    formData.append("audited_company_id", String(data.audited_company_id));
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
  if (data.auditor_employee_id != null) {
    formData.append("auditor_employee_id", String(data.auditor_employee_id));
  }
  if (data.evaluation_criterion) {
    formData.append("evaluation_criterion", data.evaluation_criterion);
  }

  data.answers?.forEach((answer, index) => {
    if (answer.id !== undefined) {
      formData.append(`answers[${index}][id]`, String(answer.id));
    }
    if (answer.external_audit_questionnaire_question_id != null) {
      formData.append(
        `answers[${index}][external_audit_questionnaire_question_id]`,
        String(answer.external_audit_questionnaire_question_id),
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

export const useCreateExternalAuditQuestionnaire = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      data,
      document,
      libraryFolderPaths = [],
    }: CreateExternalAuditQuestionnaireData): Promise<ExternalAuditQuestionnaire> => {
      const formData = buildFormData(data, document, libraryFolderPaths);
      const response = await axiosInstance.post(
        `/${company}/sms/external-audit-questionnaires`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );

      return response.data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["external-audit-questionnaires", variables.company],
      });
      queryClient.invalidateQueries({
        queryKey: ["next-external-audit-questionnaire-number"],
      });
      toast.success("¡Creado!", {
        description:
          "El cuestionario de auditoría externa se ha creado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, {
        action: "crear el cuestionario de auditoría externa",
      });
    },
  });

  return { createExternalAuditQuestionnaire: mutation };
};

export const useUpdateExternalAuditQuestionnaire = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      id,
      data,
      document,
      libraryFolderPaths = [],
    }: UpdateExternalAuditQuestionnaireData): Promise<ExternalAuditQuestionnaire> => {
      const formData = buildFormData(data, document, libraryFolderPaths);
      formData.append("_method", "PATCH");

      const response = await axiosInstance.post(
        `/${company}/sms/external-audit-questionnaires/${id}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );

      return response.data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["external-audit-questionnaires", variables.company],
      });
      queryClient.invalidateQueries({
        queryKey: [
          "external-audit-questionnaire",
          variables.company,
          String(variables.id),
        ],
      });
      queryClient.invalidateQueries({
        queryKey: ["next-external-audit-questionnaire-number"],
      });
      toast.success("¡Actualizado!", {
        description:
          "El cuestionario de auditoría externa se ha actualizado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, {
        action: "actualizar el cuestionario de auditoría externa",
      });
    },
  });

  return { updateExternalAuditQuestionnaire: mutation };
};

export const useDeleteExternalAuditQuestionnaire = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      id,
    }: {
      company: string;
      id: number;
    }): Promise<void> => {
      await axiosInstance.delete(
        `/${company}/sms/external-audit-questionnaires/${id}`,
      );
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["external-audit-questionnaires", variables.company],
      });
      queryClient.invalidateQueries({
        queryKey: [
          "external-audit-questionnaire",
          variables.company,
          String(variables.id),
        ],
      });
      toast.success("¡Eliminado!", {
        description:
          "El cuestionario de auditoría externa se ha eliminado correctamente.",
      });
    },
    onError: (error) => {
      notifyError(error, {
        action: "eliminar el cuestionario de auditoría externa",
      });
    },
  });

  return { deleteExternalAuditQuestionnaire: mutation };
};
