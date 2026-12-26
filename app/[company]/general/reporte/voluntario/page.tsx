"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";

import { CreateGenVolReport } from "@/components/forms/mantenimiento/sms/CreateGenVolReport";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useTourContext } from "@/components/tour/TourProvider";
import { voluntarioSteps } from "@/components/tour/steps/general/sms/voluntario";
import { useCompanyStore } from "@/stores/CompanyStore";
import { GeneralVoluntaryReportForm } from "@/app/[company]/general/reporte/_components/GeneralVoluntaryReportForm";

const CreateVoluntaryReport = () => {
  const params = useParams();
  const routeCompany = (params.company as string) ?? "";
  const { selectedCompany } = useCompanyStore();
  const { registerTour, unregisterTour } = useTourContext();

  useEffect(() => {
    registerTour("reporte-voluntario", "Reporte Voluntario", voluntarioSteps, {
      onlyVisible: true,
    });
    return () => unregisterTour("reporte-voluntario");
  }, [registerTour, unregisterTour]);

  const isCompanyReady =
    Boolean(selectedCompany) &&
    selectedCompany?.slug?.toLowerCase() === routeCompany.toLowerCase();

  const FormComponent = selectedCompany?.isOMAC
    ? CreateGenVolReport
    : GeneralVoluntaryReportForm;

  return (
    <ContentLayout
      title="Reporte Voluntario"
      loading={!isCompanyReady}
      loadingLabel="Cargando formulario de reporte voluntario..."
    >
      <div className="flex flex-col gap-6">
        <PageHeader />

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

        {isCompanyReady && (
          <div data-tour="voluntario-header">
            <FormComponent onClose={() => undefined} />
          </div>
        )}
      </div>
    </ContentLayout>
  );
};

export default CreateVoluntaryReport;
