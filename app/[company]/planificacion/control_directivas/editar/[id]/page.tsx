"use client";

import { useParams } from "next/navigation";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import ProtectedLayout from "@/components/layout/ProtectedLayout";
import LoadingPage from "@/components/misc/LoadingPage";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import CreateDirectiveControlForm from "@/components/forms/mantenimiento/planificacion/CreateDirectiveControlForm";
import { useGetDirectiveControl } from "@/hooks/mantenimiento/planificacion/useGetDirectiveControl";
import { useCompanyStore } from "@/stores/CompanyStore";
import { AlertTriangle } from "lucide-react";
import { RetiredControlBanner } from "@/components/planificacion/controles/RetiredControlBanner";

const EditDirectiveControlPage = () => {
  const { id } = useParams<{ id: string }>();
  const { selectedCompany } = useCompanyStore();
  const { data, isPending, isError, isFetchedAfterMount } =
    useGetDirectiveControl(selectedCompany?.slug, id, {
      refetchOnMount: "always",
    });

  return (
    <ProtectedLayout roles={["SUPERUSER"]}>
      <ContentLayout title="Editar Control de Directivas">
        <div className="flex flex-col gap-6">
          <PageHeader currentLabel={data?.aircraft?.acronym} />

          <div className="flex flex-col gap-2 border-b pb-4">
            <div className="flex items-end justify-between">
              <div className="flex flex-col">
                <h1 className="text-3xl font-semibold tracking-tight">
                  Editar Control de Directivas
                </h1>
                <p className="text-sm text-muted-foreground">
                  Modifique los datos y las AD de este control.
                </p>
              </div>
            </div>
          </div>

          {(isPending || (data && !isFetchedAfterMount)) && <LoadingPage />}

          {isError && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                No se pudo cargar el control de directivas.
              </AlertDescription>
            </Alert>
          )}

          {data?.retired_at && (
            <RetiredControlBanner
              control={data}
              recordType="directive_control"
              noun="control de directivas"
            />
          )}

          {data && isFetchedAfterMount && !isError && !data.retired_at && (
            <CreateDirectiveControlForm initialData={data} />
          )}
        </div>
      </ContentLayout>
    </ProtectedLayout>
  );
};

export default EditDirectiveControlPage;
