"use client";

import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { GeneralObligatoryReportForm } from "@/app/[company]/general/reporte/_components/GeneralObligatoryReportForm";
import { useRedirectAuthenticatedSms } from "@/app/acceso_publico/[company]/sms/_components/useRedirectAuthenticatedSms";
import { CreateGenObliReport } from "@/components/forms/mantenimiento/sms/CreateGenObliReport";
import { GuestContentLayout } from "@/components/layout/GuestContentLayout";
import { useIsOmac } from "@/hooks/sistema/useIsOmac";

const CreateObligatoryReport = () => {
  const params = useParams();
  const company = params.company as string;
  const { isCheckingSession, isRedirecting } = useRedirectAuthenticatedSms(
    company,
    company ? `/${company}/general/reporte/obligatorio` : null,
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
      ? CreateGenObliReport
      : GeneralObligatoryReportForm;

    return (
      <div className="flex w-full flex-col gap-6">
        <div className="border-b pb-4">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Reporte obligatorio de suceso
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Registre los datos del suceso operacional ocurrido para su
            seguimiento y análisis obligatorio por el departamento de seguridad.
          </p>
        </div>

        <FormComponent onClose={() => undefined} requireCaptcha />
      </div>
    );
  };

  return (
    <GuestContentLayout title="Reporte Obligatorio">
      {renderContent()}
    </GuestContentLayout>
  );
};

export default CreateObligatoryReport;
