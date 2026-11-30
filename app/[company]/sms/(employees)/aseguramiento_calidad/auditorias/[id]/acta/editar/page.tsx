"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { Button } from "@/components/ui/button";
import { useGetAuditMinute } from "@/hooks/sms/audit_minutes/useGetAuditMinute";
import { useCompanyStore } from "@/stores/CompanyStore";
import { AuditMinuteForm } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/auditorias/[id]/acta/_components/audit-minute-form";

const EditarActaAuditoriaPage = () => {
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const auditId = Number(params.id);

  const {
    data: minute,
    isLoading,
    isError,
  } = useGetAuditMinute(company, auditId);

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
            Esta auditoría aún no tiene un acta registrada.
          </p>
          <Button asChild>
            <Link
              href={`/${company}/sms/aseguramiento_calidad/auditorias/${auditId}/acta/crear`}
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
      <AuditMinuteForm mode="edit" auditId={auditId} minute={minute} />
    </ContentLayout>
  );
};

export default EditarActaAuditoriaPage;
