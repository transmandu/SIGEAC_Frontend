"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { Button } from "@/components/ui/button";
import { AuditMinuteForm } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/cuestionarios_auditoria_externa/acta/_components/audit-minute-form";
import { useGetExternalAuditQuestionnaireByNumber } from "@/hooks/sms/external_audit_questionnaires/useGetExternalAuditQuestionnaireByNumber";
import { useCompanyStore } from "@/stores/CompanyStore";

const CrearActaAuditoriaPage = () => {
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const questionnaireNumber = params.questionnaireNumber as string;

  // La ficha del cuestionario ya incluye el resumen del acta. Consultar
  // `/minute` aparte solo para saber si existe devolvía un 404 —con
  // RESOURCE_NOT_FOUND / AuditMinute— en el caso normal de crearla.
  const { data: questionnaire, isLoading: isLoadingQuestionnaire } =
    useGetExternalAuditQuestionnaireByNumber(company, questionnaireNumber);

  if (isLoadingQuestionnaire) {
    return (
      <ContentLayout title="Nueva Acta de Auditoría">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </ContentLayout>
    );
  }

  if (!questionnaire) {
    return (
      <ContentLayout title="Nueva Acta de Auditoría">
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

  if (questionnaire.minute) {
    return (
      <ContentLayout title="Nueva Acta de Auditoría">
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <p className="text-sm text-muted-foreground">
            Este cuestionario ya tiene un acta registrada.
          </p>
          <Button asChild>
            <Link
              href={`/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa/acta/${encodeURIComponent(questionnaireNumber)}`}
            >
              Ver acta
            </Link>
          </Button>
        </div>
      </ContentLayout>
    );
  }

  return (
    <ContentLayout title="Nueva Acta de Auditoría">
      <AuditMinuteForm
        mode="create"
        questionnaireNumber={questionnaireNumber}
        questionnaire={questionnaire}
      />
    </ContentLayout>
  );
};

export default CrearActaAuditoriaPage;
