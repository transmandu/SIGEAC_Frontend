"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { Button } from "@/components/ui/button";
import { AuditMinuteForm } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/cuestionarios_auditoria_externa/acta/_components/audit-minute-form";
import { useGetAuditMinute } from "@/hooks/sms/audit_minutes/useGetAuditMinute";
import { useCompanyStore } from "@/stores/CompanyStore";

const EditarActaAuditoriaPage = () => {
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const questionnaireNumber = params.questionnaireNumber as string;

  const {
    data: minute,
    isLoading,
    isError,
  } = useGetAuditMinute(company, questionnaireNumber);

  if (isLoading) {
    return (
      <ContentLayout title="Editar Acta de Auditoría">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </ContentLayout>
    );
  }

  if (isError || !minute) {
    return (
      <ContentLayout title="Editar Acta de Auditoría">
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <p className="text-sm text-muted-foreground">
            Este cuestionario aún no tiene un acta registrada.
          </p>
          <Button asChild>
            <Link
              href={`/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa/acta/${encodeURIComponent(questionnaireNumber)}/crear`}
            >
              Crear acta
            </Link>
          </Button>
        </div>
      </ContentLayout>
    );
  }

  return (
    <ContentLayout title="Editar Acta de Auditoría">
      <AuditMinuteForm
        mode="edit"
        questionnaireNumber={questionnaireNumber}
        minute={minute}
      />
    </ContentLayout>
  );
};

export default EditarActaAuditoriaPage;
