"use client";

import AeronauticalPresentationCard from "@/app/acceso_publico/[company]/sms/_components/AeronauticalPresentationCard";
import { AeronauticalSMSTabs } from "@/app/acceso_publico/[company]/sms/_components/AeronauticalSMSTabs";
import AirlinePresentationCard from "@/app/acceso_publico/[company]/sms/_components/AirlinePresentationCard";
import { AirlineSMSTabs } from "@/app/acceso_publico/[company]/sms/_components/AirlineSMSTabs";
import { useGetSurveySettingNumbers } from "@/hooks/sms/survey/useGetSurveySettingNumbers";
import { cn } from "@/lib/utils";

interface SmsPortalViewProps {
  company: string;
  isOMAC: boolean;
  mode: "authenticated" | "public";
}

export function SmsPortalView({ company, isOMAC, mode }: SmsPortalViewProps) {
  const { data: surveyNumbers } = useGetSurveySettingNumbers(company);

  const PresentationCard = isOMAC
    ? AeronauticalPresentationCard
    : AirlinePresentationCard;
  const SMSTabs = isOMAC ? AeronauticalSMSTabs : AirlineSMSTabs;

  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-start",
        !isOMAC && mode === "public" && "mx-auto max-w-6xl",
      )}
    >
      <PresentationCard company={company} mode={mode} />
      <SMSTabs company={company} surveyNumbers={surveyNumbers} mode={mode} />
    </div>
  );
}
