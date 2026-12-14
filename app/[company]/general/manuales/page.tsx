"use client";

import { useCallback, useMemo, useState } from "react";
import { Plus } from "lucide-react";

import { ManualDialog } from "@/components/dialogs/mantenimiento/catalogo/ManualDialog";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import ProtectedLayout from "@/components/layout/ProtectedLayout";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";
import { useCanManageCatalog } from "@/hooks/mantenimiento/catalogo/useCanManageCatalog";
import { useGetCatalogManual } from "@/hooks/mantenimiento/catalogo/useGetCatalogManual";
import { useGetCatalogManuals } from "@/hooks/mantenimiento/catalogo/useGetCatalogManuals";
import { useGetCatalogServices } from "@/hooks/mantenimiento/catalogo/useGetCatalogServices";
import { useGetMaintenanceAircrafts } from "@/hooks/mantenimiento/planificacion/useGetMaintenanceAircrafts";
import { CATEGORY_LABELS, STATUS_LABELS } from "@/lib/maintenanceCatalogLabels";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  emptyManualFilters,
  emptyServiceFilters,
  isFilteringServices,
  matchesManualFilters,
  matchesService,
  type ManualFilters,
  type ServiceFilters,
} from "./_components/catalog-filters";
import { AircraftFilter } from "./_components/AircraftFilter";
import { FilterMenu } from "./_components/FilterMenu";
import { ToolbarSearch } from "./_components/ToolbarSearch";
import {
  ManualList,
  NO_MANUAL_ID,
  type ManualAction,
} from "./_components/ManualList";
import { ManualPanel } from "./_components/ManualPanel";

const ALLOWED_ROLES = ["SUPERUSER"];

const enumOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

const ManualsPage = () => {
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const canManage = useCanManageCatalog();
  const isSuperuser = useIsSuperuser();

  const [aircraftId, setAircraftId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [openCreate, setOpenCreate] = useState(false);
  const [serviceFilters, setServiceFilters] =
    useState<ServiceFilters>(emptyServiceFilters);
  const [manualFilters, setManualFilters] =
    useState<ManualFilters>(emptyManualFilters);
  const [request, setRequest] = useState<{
    id: number;
    kind: ManualAction;
  } | null>(null);
  const clearRequest = useCallback(() => setRequest(null), []);

  const {
    data: aircrafts = [],
    isPending: pendingAircrafts,
    isError: errorAircrafts,
  } = useGetMaintenanceAircrafts(company);
  const {
    data: rawManuals = [],
    isLoading: loadingManuals,
    isPending: pendingManuals,
    isError: errorManuals,
    refetch: refetchManuals,
  } = useGetCatalogManuals(company, { aircraftId: aircraftId ?? undefined });

  const {
    data: rawUnassigned = [],
    isLoading: loadingUnassigned,
    isPending: pendingUnassigned,
    isError: errorUnassigned,
  } = useGetCatalogServices(company, {
    withoutManual: true,
    withTasks: true,
    aircraftId: aircraftId ?? undefined,
  });

  const filteringServices = isFilteringServices(serviceFilters);
  const { data: allServices = [], isLoading: loadingAllServices } =
    useGetCatalogServices(company, {
      aircraftId: aircraftId ?? undefined,
      withTasks: true,
      enabled: filteringServices,
    });

  const matched = useMemo(
    () =>
      filteringServices
        ? allServices.filter((service) =>
            matchesService(service, serviceFilters),
          )
        : null,
    [filteringServices, allServices, serviceFilters],
  );
  const matchedIds = useMemo(
    () => (matched ? new Set(matched.map((service) => service.id)) : null),
    [matched],
  );
  const matchCounts = useMemo(() => {
    if (!matched) return null;
    const counts = new Map<number, number>();
    for (const service of matched) {
      const key = service.maintenance_catalog_manual_id ?? NO_MANUAL_ID;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [matched]);

  const manuals = useMemo(
    () =>
      rawManuals
        .filter((manual) => matchesManualFilters(manual, manualFilters))
        .filter((manual) => !matchCounts || matchCounts.has(manual.id))
        .sort(
          (a, b) =>
            Number(a.status === "SUPERSEDED") -
            Number(b.status === "SUPERSEDED"),
        ),
    [rawManuals, manualFilters, matchCounts],
  );
  const unassignedServices = matched
    ? matched.filter((service) => service.maintenance_catalog_manual_id == null)
    : rawUnassigned;
  const hasUnassigned = unassignedServices.length > 0;

  const activeId =
    selectedId === NO_MANUAL_ID && hasUnassigned
      ? NO_MANUAL_ID
      : selectedId != null && manuals.some((manual) => manual.id === selectedId)
        ? selectedId
        : (manuals[0]?.id ?? (hasUnassigned ? NO_MANUAL_ID : null));
  const unassignedActive = activeId === NO_MANUAL_ID;

  const {
    data: manual,
    isLoading: loadingManual,
    isError: errorManual,
    refetch: refetchManual,
  } = useGetCatalogManual(
    company,
    unassignedActive ? undefined : (activeId ?? undefined),
  );

  const sortedAircrafts = useMemo(
    () => [...aircrafts].sort((a, b) => a.acronym.localeCompare(b.acronym)),
    [aircrafts],
  );
  const aircraftAcronym =
    sortedAircrafts.find((aircraft) => aircraft.id === aircraftId)?.acronym ??
    null;

  const loadingList =
    loadingManuals ||
    (pendingManuals && !errorManuals) ||
    (filteringServices && loadingAllServices);
  const anyFilter =
    aircraftId != null ||
    filteringServices ||
    manualFilters.status.length > 0 ||
    manualFilters.support.length > 0;

  const serviceToolbar = (
    <>
      <ToolbarSearch
        value={serviceFilters.search}
        onChange={(search) =>
          setServiceFilters((prev) => ({ ...prev, search }))
        }
        placeholder="Buscar servicio, ATA o tarea..."
        ariaLabel="Buscar servicios, ATA o tareas"
        className="w-full sm:w-64"
      />
      <FilterMenu
        onReset={() =>
          setServiceFilters((prev) => ({
            ...prev,
            category: [],
            status: [],
          }))
        }
        groups={[
          {
            title: "Categoría",
            options: enumOptions(CATEGORY_LABELS),
            selected: serviceFilters.category,
            onChange: (category) =>
              setServiceFilters((prev) => ({ ...prev, category })),
          },
          {
            title: "Estado del servicio",
            options: enumOptions(STATUS_LABELS),
            selected: serviceFilters.status,
            onChange: (status) =>
              setServiceFilters((prev) => ({ ...prev, status })),
          },
        ]}
      />
    </>
  );

  const clearFilters = () => {
    setAircraftId(null);
    setServiceFilters(emptyServiceFilters);
    setManualFilters(emptyManualFilters);
  };

  const jumpToManual = (id: number) => {
    clearFilters();
    setSelectedId(id);
    setMobileShowDetail(true);
  };

  // Carga inicial real (primera visita o F5 sin caché): bloquea solo mientras
  // no haya llegado la primera respuesta, nunca al cambiar de aeronave o filtrar.
  const initialHydrationLoading =
    !company ||
    (aircraftId === null &&
      ((pendingManuals && !errorManuals) ||
        (pendingAircrafts && !errorAircrafts) ||
        (pendingUnassigned && !errorUnassigned)));

  const initialProgress = {
    completed:
      Number(Boolean(company)) +
      Number(!pendingAircrafts || errorAircrafts) +
      Number(!pendingManuals || errorManuals) +
      Number(!pendingUnassigned || errorUnassigned),
    total: 4,
  };

  return (
    <ProtectedLayout roles={ALLOWED_ROLES} requiresOmac>
      <ContentLayout
        title="Manuales de mantenimiento"
        loading={initialHydrationLoading}
        loadingProgress={initialProgress}
      >
        <div className="flex flex-col gap-6 lg:h-[calc(100dvh-8rem)]">
          <PageHeader />

          <div className="flex shrink-0 flex-col gap-2 border-b pb-4">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Manuales de mantenimiento
            </h1>
            <p className="text-sm text-muted-foreground">
              Consulte y administre los manuales (AMM, MPD, CMM, directivas y
              boletines) junto con los servicios, certificados y tareas que
              declara cada uno.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-slate-200/40 bg-slate-200/40 px-3 py-2 backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/70 max-sm:flex-col max-sm:items-stretch max-sm:gap-2 max-sm:p-2">
            <div className="flex min-w-0 items-center gap-2">
              {sortedAircrafts.length > 0 && (
                <AircraftFilter
                  aircrafts={sortedAircrafts}
                  value={aircraftId}
                  onChange={setAircraftId}
                  className="w-56 max-sm:w-full"
                />
              )}
              {anyFilter && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="shrink-0 text-xs font-medium text-primary hover:underline"
                >
                  Limpiar filtros
                </button>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3 max-sm:justify-between">
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {loadingList
                  ? "—"
                  : `${manuals.length} ${manuals.length === 1 ? "manual" : "manuales"}`}
              </span>

              {canManage && (
                <ActionTriggerButton
                  type="button"
                  size="sm"
                  onClick={() => setOpenCreate(true)}
                  className="h-8 px-3 text-xs max-sm:h-10 max-sm:text-sm"
                >
                  <Plus className="mr-1.5 size-4" />
                  Crear manual
                </ActionTriggerButton>
              )}
            </div>
          </div>

          {/* Maestro-detalle: en escritorio 2 columnas con scroll interno;
              en móvil/tablet (< lg) una vista a la vez con "Volver a los manuales". */}
          <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(17rem,1fr)_3.5fr] lg:grid-rows-[minmax(0,1fr)]">
            <ManualList
              manuals={manuals}
              unassignedCount={unassignedServices.length}
              loading={loadingList}
              isError={errorManuals}
              onRetry={() => refetchManuals()}
              selectedId={activeId}
              onSelect={(id) => {
                setRequest(null);
                setSelectedId(id);
                setMobileShowDetail(true);
                window.scrollTo({ top: 0 });
              }}
              onAction={(id, kind) => {
                setSelectedId(id);
                setMobileShowDetail(true);
                setRequest({ id, kind });
              }}
              canManage={canManage}
              filters={manualFilters}
              onFiltersChange={setManualFilters}
              matchCounts={matchCounts}
              filtered={anyFilter}
              className={mobileShowDetail ? "max-lg:hidden" : undefined}
            />

            <ManualPanel
              manual={unassignedActive ? undefined : manual}
              unassignedServices={unassignedActive ? unassignedServices : null}
              isLoading={
                loadingList ||
                (unassignedActive
                  ? loadingUnassigned
                  : activeId != null && loadingManual)
              }
              isError={!unassignedActive && errorManual}
              onRetry={() => refetchManual()}
              aircraftId={aircraftId}
              aircraftAcronym={aircraftAcronym}
              matchedIds={matchedIds}
              toolbar={serviceToolbar}
              canManage={canManage}
              isSuperuser={isSuperuser}
              onSelectManual={jumpToManual}
              onManualDeleted={() => {
                setSelectedId(null);
                setMobileShowDetail(false);
              }}
              onClearFilters={clearFilters}
              onBackToList={() => setMobileShowDetail(false)}
              request={request}
              onRequestHandled={clearRequest}
              className={!mobileShowDetail ? "max-lg:hidden" : undefined}
            />
          </div>

          <ManualDialog open={openCreate} onOpenChange={setOpenCreate} />
        </div>
      </ContentLayout>
    </ProtectedLayout>
  );
};

export default ManualsPage;
