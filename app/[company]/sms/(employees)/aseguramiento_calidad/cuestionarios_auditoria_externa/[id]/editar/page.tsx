"use client";

import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { useGetExternalAuditQuestionnaire } from "@/hooks/sms/external_audit_questionnaires/useGetExternalAuditQuestionnaire";
import { useCompanyStore } from "@/stores/CompanyStore";
import { ExternalAuditQuestionnaireForm } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/cuestionarios_auditoria_externa/_components/external-audit-questionnaire-form";

const EditarCuestionarioAuditoriaExternaPage = () => {
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const id = params.id as string;

  const { data: questionnaire, isLoading } = useGetExternalAuditQuestionnaire(
    selectedCompany?.slug,
    id,
  );

  if (isLoading) {
    return (
      <ContentLayout title="Editar Cuestionario de Auditoría Externa">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </ContentLayout>
    );
  }

  if (!questionnaire) {
    return (
      <ContentLayout title="Editar Cuestionario de Auditoría Externa">
        <div className="flex items-center justify-center py-20">
          <p className="text-sm text-muted-foreground">
            No se encontró el cuestionario de auditoría externa.
          </p>
        </div>
      </ContentLayout>
    );
  }

  return (
    <ContentLayout title="Editar Cuestionario de Auditoría Externa">
      <ExternalAuditQuestionnaireForm
        mode="edit"
        questionnaire={questionnaire}
      />
    </ContentLayout>
  );
};

export default EditarCuestionarioAuditoriaExternaPage;
