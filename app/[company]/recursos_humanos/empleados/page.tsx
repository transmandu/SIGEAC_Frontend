"use client";

import { useDeferredValue, useMemo, useState } from "react";
import type { ColumnFiltersState, SortingState } from "@tanstack/react-table";
import { Link2, UserPlus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { CreateEmployeeDialog } from "@/components/dialogs/general/CreateEmployeeDialog";
import {
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import type { DateRangeFilterValue } from "@/components/tables/DataTableHeader";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useGetEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetEmployees";
import { useGetInactiveEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetInactiveEmployees";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";
import { useTabParam } from "@/hooks/helpers/use-tab-param";
import { useGetEmployeeOnboardingRequests } from "@/hooks/recursos_humanos/useEmployeeOnboarding";
import {
  useGetEmployeeChangeLogs,
  type EmployeeChangeAction,
  type EmployeeChangeSortBy,
  type EmployeeChangeSource,
} from "@/hooks/recursos_humanos/useGetEmployeeChangeLogs";
import { formalName } from "@/lib/person-name";
import { phoneMatches } from "@/lib/phone";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { Employee } from "@/types";
import { HumanResourcesDataTable } from "@/app/[company]/recursos_humanos/_components/HumanResourcesDataTable";
import { HumanResourcesListPage } from "@/app/[company]/recursos_humanos/_components/HumanResourcesListPage";
import { EmployeeChangeLogExpandedRow } from "./_components/EmployeeChangeLogExpandedRow";
import { EmployeeExpandedRow } from "./_components/EmployeeExpandedRow";
import { EmployeeOnboardingRequestsDialog } from "./_components/EmployeeOnboardingRequestsDialog";
import { EmployeeUpdateLinksPanelDialog } from "./_components/EmployeeUpdateLinksPanelDialog";
import { employeeChangeLogColumns } from "./changeLogColumns";
import { activeEmployeeColumns, inactiveEmployeeColumns } from "./columns";

const EMPLOYEE_TABS = ["active", "inactive", "activity"] as const;
type PageTab = (typeof EMPLOYEE_TABS)[number];
type ManageTab = "active" | "inactive";
type PrimarySection = "manage" | "activity";

const VALID_SORT_COLUMNS = new Set<EmployeeChangeSortBy>([
  "employee",
  "action",
  "actor",
  "source",
  "created_at",
]);

const matches = (employee: Employee, q: string) =>
  [
    formalName(employee),
    employee.dni,
    employee.email,
    employee.job_title?.name,
    employee.department?.name,
    employee.location?.cod_iata,
    employee.location?.name,
    employee.location?.address,
  ].some((value) => value?.toLowerCase().includes(q)) ||
  phoneMatches(employee.phone, q);

const EmployeePage = () => {
  const { selectedCompany } = useCompanyStore();
  const companySlug = selectedCompany?.slug;
  const reduceMotion = useReducedMotion();
  const isSuperUser = useIsSuperuser();
  const [linksPanelOpen, setLinksPanelOpen] = useState(false);
  const [onboardingPanelOpen, setOnboardingPanelOpen] = useActionDialog(
    "solicitudes-ingreso",
  );

  const { data: pendingOnboardingSummary } = useGetEmployeeOnboardingRequests(
    companySlug,
    { status: "PENDING", page: 1, per_page: 5 },
    Boolean(isSuperUser && companySlug),
  );
  const pendingOnboardingCount = pendingOnboardingSummary?.counts.pending ?? 0;

  const [tab, setTab] = useTabParam(EMPLOYEE_TABS, "active");
  const [lastManageTab, setLastManageTab] = useState<ManageTab>("active");

  const section: PrimarySection = tab === "activity" ? "activity" : "manage";
  const manageTab: ManageTab = tab === "inactive" ? "inactive" : "active";

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  // Filtros, orden y paginación en servidor de la tabla de Actividad.
  const [activitySearch, setActivitySearch] = useState("");
  const deferredActivitySearch = useDeferredValue(activitySearch);
  const [activityFilters, setActivityFilters] = useState<ColumnFiltersState>(
    [],
  );
  const deferredActivityFilters = useDeferredValue(activityFilters);
  const [activitySorting, setActivitySorting] = useState<SortingState>([]);
  const [activityPageIndex, setActivityPageIndex] = useState(0);
  const [activityPageSize, setActivityPageSize] = useState(15);

  const {
    data: activeEmployees,
    isPending: loadingActive,
    isError: errorActive,
    refetch: refetchActive,
  } = useGetEmployeesByCompany(companySlug);

  const {
    data: inactiveEmployees,
    isPending: loadingInactive,
    isError: errorInactive,
    refetch: refetchInactive,
  } = useGetInactiveEmployeesByCompany(companySlug);

  const activityParams = useMemo(() => {
    const getFilter = (id: string) =>
      deferredActivityFilters.find((f) => f.id === id)?.value;

    const employeeFilter = getFilter("employee");
    const actionFilter = getFilter("action");
    const actorFilter = getFilter("actor");
    const sourceFilter = getFilter("source");
    const dateRange = getFilter("created_at") as
      | DateRangeFilterValue
      | undefined;

    const activeSort = activitySorting[0];
    const sortBy =
      activeSort &&
      VALID_SORT_COLUMNS.has(activeSort.id as EmployeeChangeSortBy)
        ? (activeSort.id as EmployeeChangeSortBy)
        : undefined;

    return {
      page: activityPageIndex + 1,
      per_page: activityPageSize,
      search: deferredActivitySearch.trim() || undefined,
      employee:
        typeof employeeFilter === "string" && employeeFilter.trim()
          ? employeeFilter.trim()
          : undefined,
      action:
        typeof actionFilter === "string" && actionFilter
          ? (actionFilter as EmployeeChangeAction)
          : undefined,
      is_self_update:
        actorFilter === "SELF"
          ? true
          : actorFilter === "OTHER"
            ? false
            : undefined,
      source:
        typeof sourceFilter === "string" && sourceFilter
          ? (sourceFilter as EmployeeChangeSource)
          : undefined,
      from: dateRange?.from || undefined,
      to: dateRange?.to || undefined,
      sort_by: sortBy,
      sort_dir: sortBy ? (activeSort.desc ? ("desc" as const) : ("asc" as const)) : undefined,
    };
  }, [
    activityPageIndex,
    activityPageSize,
    deferredActivitySearch,
    deferredActivityFilters,
    activitySorting,
  ]);

  const {
    data: changeLogsResponse,
    isPending: loadingLogs,
    isError: errorLogs,
    refetch: refetchLogs,
  } = useGetEmployeeChangeLogs(companySlug, activityParams, {
    enabled: section === "activity",
  });

  const source = manageTab === "active" ? activeEmployees : inactiveEmployees;

  const filtered = useMemo(() => {
    if (!source) return [];
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return source;

    return source.filter((employee) => matches(employee, q));
  }, [source, deferredSearch]);

  const manageLoading =
    manageTab === "active" ? loadingActive : loadingInactive;
  const manageError = manageTab === "active" ? errorActive : errorInactive;
  const retryManage = manageTab === "active" ? refetchActive : refetchInactive;

  const activityFiltered =
    Boolean(deferredActivitySearch.trim()) || activityFilters.length > 0;

  const handleSectionChange = (next: string) => {
    if (next === "activity") {
      if (tab === "active" || tab === "inactive") {
        setLastManageTab(tab);
      }
      setTab("activity");
      return;
    }
    setTab(lastManageTab);
  };

  const handleManageTabChange = (next: string) => {
    const target = next as ManageTab;
    setLastManageTab(target);
    setTab(target as PageTab);
  };

  const handleActivitySearchChange = (value: string) => {
    setActivitySearch(value);
    setActivityPageIndex(0);
  };

  return (
    <HumanResourcesListPage
      loading={!selectedCompany?.slug || (loadingActive && !errorActive)}
      loadingProgress={{
        completed:
          Number(Boolean(selectedCompany?.slug)) +
          Number(!loadingActive || errorActive),
        total: 2,
      }}
      title="Empleados"
      heading="Gestión de Empleados"
      description="Administre los empleados de la empresa, su acceso al sistema y el historial de cambios sobre sus datos personales."
      tabs={
        <div>
          <SegmentedTabs value={section} onValueChange={handleSectionChange}>
            <SegmentedTabsList>
              <SegmentedTabsTrigger value="manage">
                Administrar
              </SegmentedTabsTrigger>
              <SegmentedTabsTrigger value="activity">
                Actividad
              </SegmentedTabsTrigger>
            </SegmentedTabsList>
          </SegmentedTabs>

          <AnimatePresence initial={false}>
            {section === "manage" && (
              <motion.div
                key="manage-subtabs"
                initial={
                  reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }
                }
                animate={
                  reduceMotion ? { opacity: 1 } : { opacity: 1, height: "auto" }
                }
                exit={
                  reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }
                }
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="overflow-hidden"
              >
                <div className="pt-2">
                  <SegmentedTabs
                    value={manageTab}
                    onValueChange={handleManageTabChange}
                  >
                    <SegmentedTabsList size="sm">
                      <SegmentedTabsTrigger value="active">
                        Activos ({activeEmployees?.length ?? "…"})
                      </SegmentedTabsTrigger>
                      <SegmentedTabsTrigger value="inactive">
                        Inactivos ({inactiveEmployees?.length ?? "…"})
                      </SegmentedTabsTrigger>
                    </SegmentedTabsList>
                  </SegmentedTabs>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      }
      search={
        section === "manage"
          ? {
              value: search,
              onChange: setSearch,
              placeholder: "Buscar por nombre, cédula, cargo o sede...",
            }
          : {
              value: activitySearch,
              onChange: handleActivitySearchChange,
              placeholder: "Buscar por empleado, cédula o usuario...",
            }
      }
      count={
        section === "manage"
          ? {
              value: source ? filtered.length : undefined,
              singular: "empleado",
              plural: "empleados",
            }
          : {
              value: changeLogsResponse?.meta.total,
              singular: "registro",
              plural: "registros",
            }
      }
      toolbarActions={
        isSuperUser && companySlug ? (
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Solicitudes de registro"
                  onClick={() => setOnboardingPanelOpen(true)}
                  className="relative size-8 shrink-0 rounded-md border-slate-200/60 bg-white/80 p-0 max-sm:size-10 dark:border-slate-700/60 dark:bg-slate-900/60"
                >
                  <UserPlus className="size-4" />
                  {pendingOnboardingCount > 0 && (
                    <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] leading-none font-semibold text-white">
                      {pendingOnboardingCount > 99
                        ? "99+"
                        : pendingOnboardingCount}
                    </span>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="px-2 py-1 text-xs">
                Solicitudes de registro
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Enlaces de actualización"
                  onClick={() => setLinksPanelOpen(true)}
                  className="relative size-8 shrink-0 rounded-md border-slate-200/60 bg-white/80 p-0 max-sm:size-10 dark:border-slate-700/60 dark:bg-slate-900/60"
                >
                  <Link2 className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="px-2 py-1 text-xs">
                Enlaces de actualización
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : undefined
      }
    >
      {section === "manage" ? (
        <HumanResourcesDataTable
          key={manageTab}
          columns={
            manageTab === "active"
              ? activeEmployeeColumns
              : inactiveEmployeeColumns
          }
          data={filtered}
          loading={manageLoading}
          error={manageError}
          errorMessage="No se pudieron cargar los empleados"
          onRetry={() => retryManage()}
          filtered={!!deferredSearch.trim()}
          emptyMessage={
            manageTab === "active"
              ? "No se han encontrado empleados activos."
              : "No se han encontrado empleados inactivos."
          }
          actions={
            manageTab === "active" ? <CreateEmployeeDialog /> : undefined
          }
          pageSize={10}
          renderSubRow={(employee) => (
            <EmployeeExpandedRow employee={employee} />
          )}
        />
      ) : (
        <HumanResourcesDataTable
          key="activity"
          columns={employeeChangeLogColumns}
          data={changeLogsResponse?.data ?? []}
          loading={loadingLogs}
          error={errorLogs}
          errorMessage="No se pudo cargar el historial de cambios"
          onRetry={() => refetchLogs()}
          filtered={activityFiltered}
          emptyMessage="Aún no hay cambios registrados en los datos de los empleados."
          serverPagination={{
            pageIndex: activityPageIndex,
            pageSize: activityPageSize,
            pageCount: changeLogsResponse?.meta.last_page ?? 1,
            onChange: (nextIndex, nextSize) => {
              setActivityPageIndex(nextIndex);
              setActivityPageSize(nextSize);
            },
          }}
          serverFilters={{
            value: activityFilters,
            onChange: (next) => {
              setActivityFilters(next);
              setActivityPageIndex(0);
            },
          }}
          serverSorting={{
            value: activitySorting,
            onChange: (next) => {
              setActivitySorting(next);
              setActivityPageIndex(0);
            },
          }}
          renderSubRow={(log) => <EmployeeChangeLogExpandedRow log={log} />}
        />
      )}

      {isSuperUser && companySlug && onboardingPanelOpen && (
        <EmployeeOnboardingRequestsDialog
          company={companySlug}
          open={onboardingPanelOpen}
          onOpenChange={setOnboardingPanelOpen}
        />
      )}

      {isSuperUser && companySlug && linksPanelOpen && (
        <EmployeeUpdateLinksPanelDialog
          company={companySlug}
          activeEmployees={activeEmployees ?? []}
          open={linksPanelOpen}
          onOpenChange={setLinksPanelOpen}
        />
      )}
    </HumanResourcesListPage>
  );
};

export default EmployeePage;
