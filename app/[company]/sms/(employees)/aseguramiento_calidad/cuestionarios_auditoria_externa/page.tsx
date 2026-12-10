"use client";

import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { useIsOmac } from "@/hooks/sistema/useIsOmac";
import { useCompanyStore } from "@/stores/CompanyStore";
import { ExternalAuditQuestionnairesView } from "./_components/external-audit-questionnaires-view";

const CuestionariosAuditoriaExternaPage = () => {
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const { data: isOMAC, isLoading } = useIsOmac(company);

  return (
    <ContentLayout title="Cuestionario de Auditoría Externa">
      <div className="flex flex-col gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Cuestionario de Auditoría Externa
          </h1>
          <p className="text-sm text-muted-foreground">
            Cuestionario de auditoría externa del Sistema de Gestión de
            Seguridad Operacional.
          </p>
        </div>

        {isLoading ? (
          <div className="flex w-full items-center justify-center py-24">
            <Loader2 className="size-10 animate-spin text-muted-foreground" />
          </div>
        ) : isOMAC ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            El cuestionario de auditoría externa solo está disponible para
            compañías de aerolínea.
          </p>
        ) : (
          <ExternalAuditQuestionnairesView company={company} />
        )}
      </div>
    </ContentLayout>
  );
};

export default CuestionariosAuditoriaExternaPage;
