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
      <PageHeader className="mb-6" />

      <div className="flex flex-col gap-y-2">
        {data && (
          <DataTable
            columns={columns}
            data={data}
            toolbarActions={
              <DownloadSurveyResponsesPdfButton
                company={company}
                surveyNumber={survey_number}
                label="Descargar PDF general"
                variant="outline"
                size="sm"
                className="h-8"
              />
            }
          />
        )}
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
