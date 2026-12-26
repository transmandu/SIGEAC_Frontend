"use client";

import SurveyResponseForm from "@/components/forms/aerolinea/sms/survey/SurveyResponseForm";

interface SmsSurveyViewProps {
  mode: "authenticated" | "public";
}

export function SmsSurveyView({ mode }: SmsSurveyViewProps) {
  return (
    <div
      className={
        mode === "authenticated"
          ? "flex w-full flex-col items-center rounded-xl border border-slate-200 bg-white py-4 dark:border-slate-700/60 dark:bg-slate-900/60"
          : "flex flex-col items-center justify-center"
      }
    >
      <SurveyResponseForm requireCaptcha={mode === "public"} />
    </div>
  );
}
