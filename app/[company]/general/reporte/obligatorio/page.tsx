"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";

import { CreateGenObliReport } from "@/components/forms/mantenimiento/sms/CreateGenObliReport";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useTourContext } from "@/components/tour/TourProvider";
import { obligatorioSteps } from "@/components/tour/steps/general/sms/obligatorios";
import { useCompanyStore } from "@/stores/CompanyStore";
import { GeneralObligatoryReportForm } from "@/app/[company]/general/reporte/_components/GeneralObligatoryReportForm";

const CreateObligatoryReport = () => {
  const params = useParams();
  const routeCompany = (params.company as string) ?? "";
  const { selectedCompany } = useCompanyStore();
  const { registerTour, unregisterTour } = useTourContext();

  useEffect(() => {
    registerTour(
      "reporte-obligatorio",
      "Reporte Obligatorio",
      obligatorioSteps,
      { onlyVisible: true },
    );

    return () => unregisterTour("reporte-obligatorio");
  }, [registerTour, unregisterTour]);

  const isCompanyReady =
    Boolean(selectedCompany) &&
    selectedCompany?.slug?.toLowerCase() === routeCompany.toLowerCase();

  const FormComponent = selectedCompany?.isOMAC
    ? CreateGenObliReport
    : GeneralObligatoryReportForm;

  return (
    <ContentLayout
      title="Reporte Obligatorio"
      loading={!isCompanyReady}
      loadingLabel="Cargando formulario de reporte obligatorio..."
    >
      <div className="flex flex-col gap-6">
        <PageHeader />

        <div className="border-b pb-4">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Reporte obligatorio de suceso
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Registre los datos del suceso operacional ocurrido para su
            seguimiento y análisis obligatorio por el departamento de seguridad.
          </p>
        </div>

        {isCompanyReady && (
          <div data-tour="obligatorio-header">
            <FormComponent onClose={() => undefined} />
          </div>
        )}
      </div>
    </ContentLayout>
  );
};

export default CreateObligatoryReport;
