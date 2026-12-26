"use client";

import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { SmsSurveyView } from "@/app/[company]/general/reporte/_components/SmsSurveyView";
import { useRedirectAuthenticatedSms } from "@/app/acceso_publico/[company]/sms/_components/useRedirectAuthenticatedSms";
import { GuestContentLayout } from "@/components/layout/GuestContentLayout";

const SurveyPage = () => {
  const params = useParams();
  const company = params.company as string;
  const surveyNumber = params.survey_number as string;
  const { isCheckingSession, isRedirecting } = useRedirectAuthenticatedSms(
    company,
    company && surveyNumber
      ? `/${company}/general/reporte/encuesta/${surveyNumber}`
      : null,
  );

  if (isCheckingSession || isRedirecting) {
    return (
      <GuestContentLayout title="Encuesta">
        <div className="flex h-[70vh] w-full items-center justify-center">
          <Loader2 className="size-12 origin-center animate-spin text-primary sm:size-20" />
        </div>
      </GuestContentLayout>
    );
  }

  return (
    <GuestContentLayout title="Encuesta">
      <SmsSurveyView mode="public" />
    </GuestContentLayout>
  );
};

export default SurveyPage;
