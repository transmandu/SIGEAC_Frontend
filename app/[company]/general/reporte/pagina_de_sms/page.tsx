"use client";

import { SmsPortalView } from "@/app/[company]/general/reporte/_components/SmsPortalView";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useCompanyStore } from "@/stores/CompanyStore";

export default function SmsPortalAuthenticatedPage() {
  const { selectedCompany } = useCompanyStore();
  const companySlug = selectedCompany?.slug ?? "";

  return (
    <ContentLayout
      title="Página Principal SMS"
      loading={!selectedCompany?.slug}
    >
      <div className="flex flex-col gap-6">
        <PageHeader />

        <div className="border-b pb-4">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Página principal SMS
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulte políticas, estrategias, boletines, encuestas y canales de
            reporte del Sistema de Gestión de Seguridad Operacional.
          </p>
        </div>

        {companySlug && (
          <SmsPortalView
            company={companySlug}
            isOMAC={Boolean(selectedCompany?.isOMAC)}
            mode="authenticated"
          />
        )}
      </div>
    </ContentLayout>
  );
}
