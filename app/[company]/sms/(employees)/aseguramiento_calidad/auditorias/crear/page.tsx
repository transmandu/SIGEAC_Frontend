"use client";

import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { useIsOmac } from "@/hooks/sistema/useIsOmac";
import { useCompanyStore } from "@/stores/CompanyStore";
import { AuditForm } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/auditorias/_components/audit-form";

const CrearAuditoriaPage = () => {
  const { selectedCompany } = useCompanyStore();
  const { data: isOMAC, isLoading } = useIsOmac(selectedCompany?.slug);

  return (
    <ContentLayout title="Nueva Auditoría">
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : isOMAC ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Las auditorías internas de SMS solo están disponibles para compañías
          de aerolínea.
        </p>
      ) : (
        <AuditForm mode="create" />
      )}
    </ContentLayout>
  );
};

export default CrearAuditoriaPage;
