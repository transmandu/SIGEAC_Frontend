"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { Button } from "@/components/ui/button";
import { ExternalAuditQuestionnaireDetail } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/cuestionarios_auditoria_externa/_components/external-audit-questionnaire-detail";
import { useGetExternalAuditQuestionnaireByNumber } from "@/hooks/sms/external_audit_questionnaires/useGetExternalAuditQuestionnaireByNumber";
import { useCompanyStore } from "@/stores/CompanyStore";

const VerCuestionarioAuditoriaExternaPage = () => {
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const questionnaireNumber = params.questionnaireNumber as string;

  const { data: questionnaire, isLoading } =
    useGetExternalAuditQuestionnaireByNumber(company, questionnaireNumber);

  if (isLoading) {
    return (
      <ContentLayout title="Detalle del Cuestionario de Auditoría Externa">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </ContentLayout>
    );
  }

  if (!questionnaire) {
    return (
      <ContentLayout title="Detalle del Cuestionario de Auditoría Externa">
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <p className="text-sm text-muted-foreground">
            No se encontró el cuestionario de auditoría externa.
          </p>
          <Button variant="outline" asChild>
            <Link
              href={`/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa`}
            >
              Volver a cuestionarios
            </Link>
          </Button>
        </div>
      </ContentLayout>
    );
  }

  return (
    <ContentLayout title="Detalle del Cuestionario de Auditoría Externa">
      <ExternalAuditQuestionnaireDetail questionnaire={questionnaire} />
    </ContentLayout>
  );
};

export default VerCuestionarioAuditoriaExternaPage;
