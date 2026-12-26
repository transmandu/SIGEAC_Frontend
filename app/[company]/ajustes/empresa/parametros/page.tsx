"use client";

import { TriangleAlert } from "lucide-react";

import { useUpdateCompanySettings } from "@/actions/sistema/company_settings/actions";
import { PanelSection } from "@/components/forms/PanelSection";
import ProtectedLayout from "@/components/layout/ProtectedLayout";
import { SettingsListPage } from "@/components/layout/SettingsListPage";
import { EmptyState } from "@/components/misc/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DEFAULT_ALERT_ADVANCE_MONTHS,
  DEFAULT_LIBRARY_MAX_STORAGE_GB,
  DEFAULT_LIBRARY_MAX_VIDEO_MB,
  useCompanySettings,
} from "@/hooks/general/useCompanySettings";
import { DEFAULT_TIMEZONE } from "@/lib/date";
import { DEFAULT_QUARANTINE_LEGAL_DAYS } from "@/lib/warehouse/quarantine";
import { useCompanyStore } from "@/stores/CompanyStore";
import { AlertAdvancePanel } from "./_components/AlertAdvancePanel";
import { LibraryAdminsPanel } from "./_components/LibraryAdminsPanel";
import { LibraryStoragePanel } from "./_components/LibraryStoragePanel";
import { QuarantineDaysPanel } from "./_components/QuarantineDaysPanel";
import { TimezonePanel } from "./_components/TimezonePanel";

const CompanyParametersPage = () => {
  const { selectedCompany } = useCompanyStore();
  const { data: settings, isLoading, isError, refetch } = useCompanySettings();
  const { updateCompanySettings } = useUpdateCompanySettings();
  const saving = updateCompanySettings.isPending;

  const storedAdvance = Number(
    settings?.alert_advance_months ?? DEFAULT_ALERT_ADVANCE_MONTHS,
  );
  const storedDays = Number(
    settings?.quarantine_legal_days ?? DEFAULT_QUARANTINE_LEGAL_DAYS,
  );
  const storedTimezone = settings?.timezone ?? DEFAULT_TIMEZONE;
  const storedStorageGb = Number(
    settings?.library_max_storage_gb ?? DEFAULT_LIBRARY_MAX_STORAGE_GB,
  );
  const storedVideoMb = Number(
    settings?.library_max_video_mb ?? DEFAULT_LIBRARY_MAX_VIDEO_MB,
  );

  return (
    <ProtectedLayout roles={["SUPERUSER"]}>
      <SettingsListPage
        loading={!selectedCompany?.slug || (isLoading && !isError)}
        loadingProgress={{
          completed:
            Number(Boolean(selectedCompany?.slug)) +
            Number(!isLoading || isError),
          total: 2,
        }}
        title="Parámetros de la empresa"
        heading="Parámetros de la empresa"
        description="Reglas que rigen el cálculo y las alertas de todo el sistema, como el plazo de cuarentena, la anticipación de las alertas de planificación y la zona horaria. Solo un superusuario puede cambiarlas."
      >
        {isError ? (
          <PanelSection
            icon={TriangleAlert}
            title="No se pudieron cargar los parámetros"
          >
            <EmptyState
              icon={TriangleAlert}
              tone="error"
              title="No se pudieron cargar los parámetros"
              description="Revise su conexión e inténtelo de nuevo."
              action={
                <Button variant="outline" onClick={() => refetch()}>
                  Reintentar
                </Button>
              }
              className="py-6"
            />
          </PanelSection>
        ) : isLoading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <QuarantineDaysPanel
              storedDays={storedDays}
              saving={saving}
              onSave={async (quarantine_legal_days) => {
                await updateCompanySettings.mutateAsync({
                  quarantine_legal_days,
                });
              }}
            />

            <AlertAdvancePanel
              storedAdvance={storedAdvance}
              saving={saving}
              onSave={async (alert_advance_months) => {
                await updateCompanySettings.mutateAsync({
                  alert_advance_months,
                });
              }}
            />

            <TimezonePanel
              storedTimezone={storedTimezone}
              saving={saving}
              onSave={async (timezone) => {
                await updateCompanySettings.mutateAsync({ timezone });
              }}
            />

            <LibraryAdminsPanel
              companySlug={selectedCompany?.slug}
              rawLibraryAdmins={settings?.library_admin_user_ids}
              saving={saving}
              onSave={async (library_admin_user_ids) => {
                await updateCompanySettings.mutateAsync({
                  library_admin_user_ids,
                });
              }}
            />

            <LibraryStoragePanel
              companySlug={selectedCompany?.slug}
              storedStorageGb={storedStorageGb}
              storedVideoMb={storedVideoMb}
              saving={saving}
              onSave={async (payload) => {
                await updateCompanySettings.mutateAsync(payload);
              }}
            />
          </div>
        )}
      </SettingsListPage>
    </ProtectedLayout>
  );
};

export default CompanyParametersPage;
