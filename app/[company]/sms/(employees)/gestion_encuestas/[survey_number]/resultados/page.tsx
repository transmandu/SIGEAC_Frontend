"use client";

import { ContentLayout } from "@/components/layout/ContentLayout";
import LoadingPage from "@/components/misc/LoadingPage";
import { useGetSurveyResponses } from "@/hooks/sms/survey/useGetResponsesBySurvey";
import { useParams } from "next/navigation";
import { columns } from "./columns";
import { DataTable } from "./data-table";
import { PageHeader } from "@/components/layout/PageHeader";
import { DownloadSurveyResponsesPdfButton } from "@/components/misc/DownloadSurveyResponsesPdfButton";

const SurveyListPage = () => {
  const params = useParams();
  const survey_number = params.survey_number as string;
  const company = params.company as string;
  const { data, isLoading, isError } = useGetSurveyResponses(survey_number);
  if (isLoading) {
    return <LoadingPage />;
  }
  return (
    <ContentLayout title="Respuestas a la encuesta">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader />
        <DownloadSurveyResponsesPdfButton
          company={company}
          surveyNumber={survey_number}
          label="Descargar PDF general"
        />
      </div>

      <div className="flex flex-col gap-y-2">
        {data && <DataTable columns={columns} data={data} />}
        {isError && (
          <p className="text-sm text-muted-foreground">
            Ha ocurrido un error al cargar las respuestas...
          </p>
        )}
      </div>
    </ContentLayout>
  );
};

export default SurveyListPage;
