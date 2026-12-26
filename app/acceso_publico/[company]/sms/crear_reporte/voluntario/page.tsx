"use client";

import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { GeneralVoluntaryReportForm } from "@/app/[company]/general/reporte/_components/GeneralVoluntaryReportForm";
import { useRedirectAuthenticatedSms } from "@/app/acceso_publico/[company]/sms/_components/useRedirectAuthenticatedSms";
import { CreateGenVolReport } from "@/components/forms/mantenimiento/sms/CreateGenVolReport";
import { GuestContentLayout } from "@/components/layout/GuestContentLayout";
import { useIsOmac } from "@/hooks/sistema/useIsOmac";

const CreateVoluntaryReport = () => {
  const params = useParams();
  const company = params.company as string;
  const { isCheckingSession, isRedirecting } = useRedirectAuthenticatedSms(
    company,
    company ? `/${company}/general/reporte/voluntario` : null,
  );
  const { data: isOMAC, isLoading: isOMACLoading } = useIsOmac(company);

  const renderContent = () => {
    if (isCheckingSession || isRedirecting || isOMACLoading) {
      return (
        <div className="flex h-[70vh] w-full items-center justify-center">
          <Loader2 className="size-12 origin-center animate-spin text-primary sm:size-20" />
        </div>
      );
    }

    const FormComponent = isOMAC
      ? CreateGenVolReport
      : GeneralVoluntaryReportForm;

    return (
      <div className="flex w-full flex-col gap-6">
        <div className="border-b pb-4">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Reporte voluntario de peligro
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Complete la información solicitada para informar un peligro
            identificado y facilitar su evaluación por el equipo de seguridad
            operacional.
          </p>
        </div>

        <FormComponent onClose={() => undefined} requireCaptcha />
      </div>
    );
  };

  return (
    <GuestContentLayout title="Reporte Voluntario">
      {renderContent()}
    </GuestContentLayout>
  );
};

export default CreateVoluntaryReport;
