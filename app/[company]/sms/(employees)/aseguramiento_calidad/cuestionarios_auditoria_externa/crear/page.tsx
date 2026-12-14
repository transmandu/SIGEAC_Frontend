"use client";

import { Loader2 } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { useIsOmac } from "@/hooks/sistema/useIsOmac";
import { useCompanyStore } from "@/stores/CompanyStore";
import { ExternalAuditQuestionnaireForm } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/cuestionarios_auditoria_externa/_components/external-audit-questionnaire-form";

const CrearCuestionarioAuditoriaExternaPage = () => {
  const { selectedCompany } = useCompanyStore();
  const { data: isOMAC, isLoading } = useIsOmac(selectedCompany?.slug);

  return (
    <ContentLayout title="Nuevo Cuestionario de Auditoría Externa">
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : isOMAC ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          El cuestionario de auditoría externa solo está disponible para
          compañías de aerolínea.
        </p>
      ) : (
        <ExternalAuditQuestionnaireForm mode="create" />
      )}
    </ContentLayout>
  );
};

export default CrearCuestionarioAuditoriaExternaPage;
