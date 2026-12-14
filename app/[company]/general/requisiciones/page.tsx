"use client";

import { useMemo } from "react";
import { Building2 } from "lucide-react";

import { DownloadRequisitionsByStatusDialog } from "@/components/dialogs/general/DownloadRequisitionsByStatusDialog";
import { GeneralModuleRequisitionDialog } from "@/components/dialogs/general/GeneralModuleRequisitionDialog";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { useAuth } from "@/contexts/AuthContext";
import { useGetMyRequisitions } from "@/hooks/general/requisiciones/useGetMyRequisitions";
import type {
  MyRequisitionStatusFilter,
  MyRequisitionTypeFilter,
} from "@/hooks/general/requisiciones/useGetMyRequisitions";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";

import { RequisitionToolBar } from "./_components/RequisitionToolBar";
import { getColumns } from "./columns";
import { DataTable } from "./data-table";

// El reporte es de almacén: solo su gente y el SUPERUSER lo descargan. El
// backend aplica el mismo criterio y además acota lo que cada uno puede ver.
const REPORT_ROLES = ["JEFE_ALMACEN", "ANALISTA_ALMACEN", "SUPERUSER"];

const STATUS_TABS: {
  value: MyRequisitionStatusFilter;
  label: string;
  dot: string;
}[] = [
  { value: "ALL", label: "Todos", dot: "bg-slate-400" },
  { value: "CREATED", label: "Creada", dot: "bg-slate-500" },
  { value: "RECEIVED", label: "Recibida", dot: "bg-sky-500" },
  { value: "IN_PROGRESS", label: "En proceso", dot: "bg-yellow-500" },
  { value: "QUOTED", label: "Cotizada", dot: "bg-amber-600" },
  { value: "APPROVED", label: "Aprobada", dot: "bg-emerald-500" },
  { value: "REJECTED", label: "No aprobada", dot: "bg-rose-500" },
];

const RequisitionsPage = () => {
  const { user } = useAuth();
  const { selectedCompany } = useCompanyStore();
  const timeZone = useCompanyTimezone();

  const canDownloadReport = (user?.roles ?? []).some((role) =>
    REPORT_ROLES.includes(role.name),
  );

  const {
    data: requisitions,
    counts,
    isLoading,
    isError,
    isFetching,
    isTransitioning,
    refetch,
    search,
    setSearch,
    typeFilter,
    setTypeFilter,
    statusFilter,
    setStatusFilter,
    columnFilters,
    setColumnFilters,
    sorting,
    setSorting,
    dateFrom,
    dateTo,
    setDateRange,
    sortDir,
    setSortDir,
    hasNextPage,
    hasPrevPage,
    nextPage,
    prevPage,
    pageIndex,
    pageSize,
    setPageSize,
  } = useGetMyRequisitions();

  const columns = useMemo(
    () =>
      getColumns({
        selectedCompany: selectedCompany ?? undefined,
        timeZone,
        typeFilter,
      }),
    [selectedCompany, timeZone, typeFilter],
  );

  const tableMeta = useMemo(
    () => ({
      dateFrom,
      dateTo,
      onDateRangeChange: setDateRange,
      sortDir,
      onSortDirChange: setSortDir,
    }),
    [dateFrom, dateTo, setDateRange, sortDir, setSortDir],
  );

  const typeTabs: {
    value: MyRequisitionTypeFilter;
    label: string;
    count: number;
  }[] = useMemo(
    () => [
      { value: "ALL", label: "Todas", count: counts.all },
      {
        value: "AERONAUTICAL",
        label: "Aeronáutica",
        count: counts.aeronautical,
      },
      { value: "GENERAL", label: "General", count: counts.general },
      {
        value: "EXTERNAL",
        label: "En otras empresas",
        count: counts.external ?? 0,
      },
    ],
    [counts],
  );

  const activeCount =
    typeFilter === "ALL"
      ? counts.all
      : typeFilter === "AERONAUTICAL"
        ? counts.aeronautical
        : typeFilter === "GENERAL"
          ? counts.general
          : (counts.external ?? 0);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "ALL" ||
    columnFilters.length > 0 ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const handleClearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setColumnFilters([]);
    setDateRange(undefined, undefined);
  };

  const initialLoading =
    !selectedCompany?.slug || (isLoading && !requisitions?.length && !isError);

  return (
    <ContentLayout
      title="Solicitudes de Compra"
      loading={initialLoading}
      loadingProgress={{
        completed:
          Number(Boolean(selectedCompany?.slug)) +
          Number(!isLoading || isError),
        total: 2,
      }}
    >
      <div className="flex flex-col gap-6">
        <PageHeader />

        <div className="flex flex-col gap-2 border-b pb-4">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Solicitudes de Compra
          </h1>
          <p className="text-sm text-muted-foreground">
            Consulte y haga seguimiento a sus solicitudes de compra. Filtre por
            tipo, estado o fecha para ubicar una en específico.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <SegmentedTabs
            value={typeFilter}
            onValueChange={(value) =>
              setTypeFilter(value as MyRequisitionTypeFilter)
            }
          >
            <SegmentedTabsList>
              {typeTabs.map(({ value, label, count }) => (
                <SegmentedTabsTrigger key={value} value={value}>
                  <span>{label}</span>
                  <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
                    {count}
                  </span>
                </SegmentedTabsTrigger>
              ))}
            </SegmentedTabsList>
          </SegmentedTabs>

          <SegmentedTabs
            value={statusFilter}
            onValueChange={(value) =>
              setStatusFilter(value as MyRequisitionStatusFilter)
            }
          >
            <SegmentedTabsList size="sm" aria-label="Filtrar por estado">
              {STATUS_TABS.map(({ value, label, dot }) => (
                <SegmentedTabsTrigger key={value} value={value}>
                  <span className={cn("size-2 shrink-0 rounded-full", dot)} />
                  <span>{label}</span>
                </SegmentedTabsTrigger>
              ))}
            </SegmentedTabsList>
          </SegmentedTabs>
        </div>

        <RequisitionToolBar
          search={search}
          onSearchChange={setSearch}
          isFetching={isFetching}
          totalCount={isLoading ? undefined : activeCount}
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateRangeChange={setDateRange}
          sortDir={sortDir}
          onSortDirChange={setSortDir}
        />

        <div className="flex flex-wrap items-center gap-2 max-sm:flex-col max-sm:items-stretch">
          <GeneralModuleRequisitionDialog />
          {canDownloadReport && <DownloadRequisitionsByStatusDialog />}
        </div>

        {typeFilter === "EXTERNAL" && (
          <div className="flex items-center gap-2.5 rounded-xl border border-blue-500/25 bg-blue-500/8 px-4 py-2.5 text-sm text-blue-800 dark:text-blue-200">
            <Building2 className="size-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <span>
              Solicitudes realizadas en otras empresas vinculadas donde usted
              figura como solicitante. Vista únicamente de consulta.
            </span>
          </div>
        )}

        <DataTable
          columns={columns}
          data={requisitions ?? []}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearFilters}
          loading={isLoading}
          isTransitioning={isTransitioning}
          isError={isError}
          onRetry={() => refetch()}
          onNextPage={nextPage}
          onPrevPage={prevPage}
          hasNextPage={hasNextPage}
          hasPrevPage={hasPrevPage}
          pageIndex={pageIndex}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          serverFilters={{
            value: columnFilters,
            onChange: setColumnFilters,
          }}
          serverSorting={{
            value: sorting,
            onChange: setSorting,
          }}
          meta={tableMeta}
        />
      </div>
    </ContentLayout>
  );
};

export default RequisitionsPage;
