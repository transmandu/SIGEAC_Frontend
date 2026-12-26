"use client";

import { useParams } from "next/navigation";

import { SmsSurveyView } from "@/app/[company]/general/reporte/_components/SmsSurveyView";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useCompanyStore } from "@/stores/CompanyStore";

export default function SmsSurveyAuthenticatedPage() {
  const params = useParams();
  const surveyNumber = (params.survey_number as string) ?? "";
  const { selectedCompany } = useCompanyStore();
  const companySlug = selectedCompany?.slug ?? "";

  return (
    <ContentLayout title="Encuesta SMS" loading={!selectedCompany?.slug}>
      <div className="flex flex-col gap-6">
        <PageHeader
          currentLabel={surveyNumber ? `Encuesta ${surveyNumber}` : "Encuesta"}
          backFallbackHref={
            companySlug
              ? `/${companySlug}/general/reporte/pagina_de_sms`
              : undefined
          }
        />

        <SmsSurveyView mode="authenticated" />
      </div>
    </ContentLayout>
  );
}
