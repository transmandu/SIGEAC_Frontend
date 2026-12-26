"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { format, startOfYear } from "date-fns";
import {
  BookOpen,
  CalendarRange,
  CheckCircle2,
  GraduationCap,
  Percent,
} from "lucide-react";

import { CoursesPageHeader } from "@/app/[company]/general/cursos/_components/CoursesPageHeader";
import { ContentLayout } from "@/components/layout/ContentLayout";
import {
  DateRangeField,
  type DateRangeValue,
} from "@/components/misc/DateRangeField";
import { useTourContext } from "@/components/tour/TourProvider";
import { estadisticasSteps } from "@/components/tour/steps/general/cursos/estadisticas";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetCoursesByStatusDateRange } from "@/hooks/curso/useGetCoursesByStatusDateRange";
import { useGetCourseStats } from "@/hooks/curso/useGetCourseStats";
import { companyNow } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CourseStatsCharts } from "./_components/CourseStatsCharts";
import { PeriodCoursesList } from "./_components/PeriodCoursesList";

const KpiCard = ({
  icon: Icon,
  label,
  value,
  hint,
  iconClassName,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: ReactNode;
  hint: string;
  iconClassName: string;
  children?: ReactNode;
}) => (
  <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-900/60">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="mt-1.5 text-2xl font-bold leading-none tracking-tight tabular-nums text-foreground">
          {value}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      </div>
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl",
          iconClassName,
        )}
      >
        <Icon className="size-4.5" />
      </span>
    </div>
    {children}
  </div>
);

const CourseStatsPage = () => {
  const { selectedCompany, selectedStation } = useCompanyStore();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { registerTour, unregisterTour } = useTourContext();

  const [listStatus, setListStatus] = useState<"OPEN" | "CLOSED">("OPEN");

  useEffect(() => {
    registerTour("estadisticas", "Estadísticas", estadisticasSteps);
    return () => unregisterTour("estadisticas");
  }, [registerTour, unregisterTour]);

  const params = useMemo<DateRangeValue>(
    () => ({
      from:
        searchParams.get("from") ||
        format(startOfYear(companyNow()), "yyyy-MM-dd"),
      to: searchParams.get("to") || format(companyNow(), "yyyy-MM-dd"),
    }),
    [searchParams],
  );

  const handleDateChange = (next: DateRangeValue) => {
    const newParams = new URLSearchParams(searchParams.toString());
    newParams.set("from", next.from);
    newParams.set("to", next.to);
    router.push(`${pathname}?${newParams.toString()}`, { scroll: false });
  };

  const handleReset = () => {
    const newParams = new URLSearchParams();
    newParams.set("from", format(startOfYear(companyNow()), "yyyy-MM-dd"));
    newParams.set("to", format(companyNow(), "yyyy-MM-dd"));
    router.push(`${pathname}?${newParams.toString()}`, { scroll: false });
  };

  const {
    data: statsData,
    isLoading,
    isError,
    refetch,
  } = useGetCourseStats(
    params.from,
    params.to,
    selectedStation ?? null,
    selectedCompany?.slug,
  );

  const {
    data: periodCourses,
    isLoading: isLoadingCourses,
    isError: isErrorCourses,
    refetch: refetchCourses,
  } = useGetCoursesByStatusDateRange({
    from: params.from,
    to: params.to,
    status: listStatus,
    company: selectedCompany?.slug,
    location_id: selectedStation ?? "",
  });

  const openCount = statsData?.open ?? 0;
  const closedCount = statsData?.closed ?? 0;
  const totalCount = statsData?.total ?? openCount + closedCount;
  const closeRate =
    totalCount > 0 ? Math.round((closedCount / totalCount) * 100) : 0;
  const openRate =
    totalCount > 0 ? Math.round((openCount / totalCount) * 100) : 0;

  const initialLoading = !selectedCompany?.slug || (isLoading && !statsData);

  return (
    <ContentLayout title="Estadísticas de Cursos" loading={initialLoading}>
      <div className="flex flex-col gap-6">
        <CoursesPageHeader
          title="Estadísticas de Cursos"
          description="Consulte los indicadores de cursos abiertos y cerrados en el periodo seleccionado."
        />

        {/* Barra de rango de fechas */}
        <div
          data-tour="estadisticas-header"
          className="flex flex-col gap-2.5 rounded-xl border border-slate-200/40 bg-slate-200/40 p-3 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between dark:border-slate-700/60 dark:bg-slate-800/70"
        >
          <div className="flex items-center gap-2 text-sm">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarRange className="size-4" />
            </span>
            <div>
              <p className="text-xs font-semibold leading-tight text-foreground">
                Periodo de consulta
              </p>
              <p className="text-xs text-muted-foreground">
                Filtra estadísticas y listado según fecha de inicio del curso
              </p>
            </div>
          </div>

          <DateRangeField
            value={params}
            onChange={handleDateChange}
            onReset={handleReset}
            buttonDataTour="estadisticas-filtro"
          />
        </div>

        {/* Fila de 4 KPIs */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        ) : !isError ? (
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            <KpiCard
              icon={GraduationCap}
              label="Total de cursos"
              value={totalCount}
              hint="Registrados en el periodo"
              iconClassName="bg-primary/10 text-primary"
            />
            <KpiCard
              icon={BookOpen}
              label="Cursos abiertos"
              value={openCount}
              hint={
                totalCount > 0 ? `${openRate}% del total` : "Sin cursos activos"
              }
              iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            />
            <KpiCard
              icon={CheckCircle2}
              label="Cursos cerrados"
              value={closedCount}
              hint={
                totalCount > 0
                  ? `${closeRate}% del total`
                  : "Sin cursos finalizados"
              }
              iconClassName="bg-slate-500/10 text-slate-600 dark:text-slate-300"
            />
            <KpiCard
              icon={Percent}
              label="Tasa de cierre"
              value={`${closeRate}%`}
              hint="Cursos finalizados sobre el total"
              iconClassName="bg-sky-500/10 text-sky-600 dark:text-sky-400"
            >
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${closeRate}%` }}
                />
              </div>
            </KpiCard>
          </div>
        ) : null}

        <CourseStatsCharts
          openCount={openCount}
          closedCount={closedCount}
          totalCount={totalCount}
          openRate={openRate}
          closeRate={closeRate}
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
        />

        <PeriodCoursesList
          companySlug={selectedCompany?.slug}
          status={listStatus}
          onStatusChange={setListStatus}
          openCount={openCount}
          closedCount={closedCount}
          courses={periodCourses}
          isLoading={isLoadingCourses}
          isError={isErrorCourses}
          onRetry={() => void refetchCourses()}
        />
      </div>
    </ContentLayout>
  );
};

export default CourseStatsPage;
