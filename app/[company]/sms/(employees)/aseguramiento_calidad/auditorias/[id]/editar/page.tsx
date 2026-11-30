"use client";

import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { useGetAudit } from "@/hooks/sms/audits/useGetAudit";
import { useCompanyStore } from "@/stores/CompanyStore";
import { AuditForm } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/auditorias/_components/audit-form";

const EditarAuditoriaPage = () => {
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const id = params.id as string;

  const { data: audit, isLoading } = useGetAudit(selectedCompany?.slug, id);

  if (isLoading) {
    return (
      <ContentLayout title="Editar Auditoría">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </ContentLayout>
    );
  }

  if (!audit) {
    return (
      <ContentLayout title="Editar Auditoría">
        <div className="flex items-center justify-center py-20">
          <p className="text-sm text-muted-foreground">
            No se encontró la auditoría.
          </p>
        </div>
      </ContentLayout>
    );
  }

  return (
    <ContentLayout title="Editar Auditoría">
      <AuditForm mode="edit" audit={audit} />
    </ContentLayout>
  );
};

export default EditarAuditoriaPage;
