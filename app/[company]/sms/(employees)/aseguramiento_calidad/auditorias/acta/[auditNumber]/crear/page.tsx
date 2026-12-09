"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { Button } from "@/components/ui/button";
import { AuditMinuteForm } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/auditorias/acta/_components/audit-minute-form";
import { useGetAuditByNumber } from "@/hooks/sms/audits/useGetAuditByNumber";
import { useCompanyStore } from "@/stores/CompanyStore";

const CrearActaAuditoriaPage = () => {
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const auditNumber = params.auditNumber as string;

  // La ficha de la auditoría ya incluye el resumen del acta. Consultar
  // `/minute` aparte solo para saber si existe devolvía un 404 —con
  // RESOURCE_NOT_FOUND / AuditMinute— en el caso normal de crearla.
  const { data: audit, isLoading: isLoadingAudit } = useGetAuditByNumber(
    company,
    auditNumber,
  );

  if (isLoadingAudit) {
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

  if (audit.minute) {
    return (
      <ContentLayout title="Nueva Acta de Auditoría">
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <p className="text-sm text-muted-foreground">
            Esta auditoría ya tiene un acta registrada.
          </p>
          <Button asChild>
            <Link
              href={`/${company}/sms/aseguramiento_calidad/auditorias/acta/${encodeURIComponent(auditNumber)}`}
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
      <AuditMinuteForm mode="create" auditNumber={auditNumber} audit={audit} />
    </ContentLayout>
  );
};

export default CrearActaAuditoriaPage;
