"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { Button } from "@/components/ui/button";
import { useGetAudit } from "@/hooks/sms/audits/useGetAudit";
import { useGetAuditMinute } from "@/hooks/sms/audit_minutes/useGetAuditMinute";
import { useCompanyStore } from "@/stores/CompanyStore";
import { AuditMinuteForm } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/auditorias/[id]/acta/_components/audit-minute-form";

const CrearActaAuditoriaPage = () => {
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const auditId = Number(params.id);

  const { data: audit, isLoading: isLoadingAudit } = useGetAudit(
    company,
    auditId,
  );
  const { data: minute, isLoading: isLoadingMinute } = useGetAuditMinute(
    company,
    auditId,
  );

  if (isLoadingAudit || isLoadingMinute) {
    return (
      <ContentLayout title="Nueva Acta de Auditoría">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </ContentLayout>
    );
  }

  if (!audit) {
    return (
      <ContentLayout title="Nueva Acta de Auditoría">
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <p className="text-sm text-muted-foreground">
            No se encontró la auditoría.
          </p>
          <Button variant="outline" asChild>
            <Link href={`/${company}/sms/aseguramiento_calidad/auditorias`}>
              Volver a auditorías
            </Link>
          </Button>
        </div>
      </ContentLayout>
    );
  }

  if (minute) {
    return (
      <ContentLayout title="Nueva Acta de Auditoría">
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <p className="text-sm text-muted-foreground">
            Esta auditoría ya tiene un acta registrada.
          </p>
          <Button asChild>
            <Link
              href={`/${company}/sms/aseguramiento_calidad/auditorias/${auditId}/acta`}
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
      <AuditMinuteForm mode="create" auditId={auditId} audit={audit} />
    </ContentLayout>
  );
};

export default CrearActaAuditoriaPage;
