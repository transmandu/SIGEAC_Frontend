"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FileText } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AuditMinuteDetail } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/cuestionarios_auditoria_externa/acta/_components/audit-minute-detail";
import { useGetAuditMinute } from "@/hooks/sms/audit_minutes/useGetAuditMinute";
import { useCompanyStore } from "@/stores/CompanyStore";

const ActaAuditoriaPage = () => {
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
      <ContentLayout title="Acta de Auditoría">
        <div className="flex flex-col gap-5">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-40 w-full rounded-lg" />
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-5">
              <Skeleton className="h-60 w-full rounded-lg" />
              <Skeleton className="h-44 w-full rounded-lg" />
            </div>
            <Skeleton className="h-72 w-full rounded-lg" />
          </div>
        </div>
      </ContentLayout>
    );
  }

  if (isError || !minute) {
    return (
      <ContentLayout title="Acta de Auditoría">
        <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <FileText className="size-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium">
              Este cuestionario aún no tiene un acta registrada.
            </p>
            <p className="text-sm text-muted-foreground">
              Cree el acta para documentar el equipo auditor, los hallazgos y
              las conclusiones del cuestionario.
            </p>
          </div>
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
    <ContentLayout title="Acta de Auditoría">
      <AuditMinuteDetail
        minute={minute}
        questionnaireNumber={questionnaireNumber}
      />
    </ContentLayout>
  );
};

export default ActaAuditoriaPage;
