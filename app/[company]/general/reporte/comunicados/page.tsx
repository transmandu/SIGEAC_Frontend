"use client";

import { SmsBulletinsView } from "@/app/[company]/general/reporte/_components/SmsBulletinsView";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useCompanyStore } from "@/stores/CompanyStore";

export default function SmsBulletinsAuthenticatedPage() {
  const { selectedCompany } = useCompanyStore();
  const companySlug = selectedCompany?.slug ?? "";

  return (
    <ContentLayout title="Boletines de SMS" loading={!selectedCompany?.slug}>
      <div className="flex flex-col gap-6">
        <PageHeader
          currentLabel="Boletines de SMS"
          backFallbackHref={
            companySlug
              ? `/${companySlug}/general/reporte/pagina_de_sms`
              : undefined
          }
        />

        <div className="border-b pb-4">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Boletines de SMS
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulte los boletines, directrices y comunicados preventivos del
            Sistema de Gestión de Seguridad Operacional.
          </p>
        </div>

        {companySlug && (
          <SmsBulletinsView company={companySlug} mode="authenticated" />
        )}
      </div>
    </ContentLayout>
  );
}
