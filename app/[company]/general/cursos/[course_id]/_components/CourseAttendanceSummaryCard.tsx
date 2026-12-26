"use client";

import { useMemo } from "react";
import { AlertCircle, AreaChartIcon, Users } from "lucide-react";

import { PieChartComponent } from "@/components/charts/PieChartComponent";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const surfaceCardClass =
  "rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60";

interface CourseAttendanceSummaryCardProps {
  totalParticipants: number;
  attendedCount: number;
  notAttendedCount: number;
  attendanceRate: number;
  notAttendedRate: number;
  isLoading: boolean;
  isError: boolean;
  hasFallbackAttendance: boolean;
}

export function CourseAttendanceSummaryCard({
  totalParticipants,
  attendedCount,
  notAttendedCount,
  attendanceRate,
  notAttendedRate,
  isLoading,
  isError,
  hasFallbackAttendance,
}: CourseAttendanceSummaryCardProps) {
  const pieChartData = useMemo(
    () =>
      totalParticipants > 0
        ? [
            { name: "Asistentes", value: attendedCount },
            { name: "Inasistentes", value: notAttendedCount },
          ]
        : [],
    [totalParticipants, attendedCount, notAttendedCount],
  );

  return (
    <section className={cn(surfaceCardClass, "flex flex-col p-5")}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <AreaChartIcon className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold leading-tight text-foreground">
              Asistencia
            </h2>
            <p className="text-xs text-muted-foreground">Resumen del curso</p>
          </div>
        </div>
        <TagBadge tone="slate" className="shrink-0 tabular-nums">
          {totalParticipants}{" "}
          {totalParticipants === 1 ? "inscrito" : "inscritos"}
        </TagBadge>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-2.5 w-full rounded-full" />
          <Skeleton className="mx-auto size-40 rounded-full" />
        </div>
      ) : isError && !hasFallbackAttendance ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Sin estadísticas</AlertTitle>
          <AlertDescription>
            No se pudieron cargar las estadísticas de asistencia.
          </AlertDescription>
        </Alert>
      ) : totalParticipants === 0 ? (
        <EmptyState
          icon={Users}
          title="Sin participantes"
          description="Este curso todavía no tiene empleados inscritos."
          className="my-auto py-8"
        />
      ) : (
        <div className="flex flex-1 flex-col">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-3xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {Math.round(attendanceRate)}%
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                tasa de asistencia
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs tabular-nums">
              <div className="text-right">
                <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {attendedCount}
                </p>
                <p className="text-xs text-muted-foreground">Asistieron</p>
              </div>
              <div className="h-6 w-px bg-border/60" />
              <div className="text-right">
                <p className="font-semibold text-rose-600 dark:text-rose-400">
                  {notAttendedCount}
                </p>
                <p className="text-xs text-muted-foreground">Faltaron</p>
              </div>
            </div>
          </div>

          <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-rose-500/20">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${attendanceRate}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground tabular-nums">
            <span>Asistieron {Math.round(attendanceRate)}%</span>
            <span>Faltaron {Math.round(notAttendedRate)}%</span>
          </div>

          <div className="mt-2 h-44">
            <PieChartComponent
              data={pieChartData}
              title=""
              height={176}
              colors={["#10b981", "#f43f5e"]}
            />
          </div>

          {isError && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
              <AlertCircle className="size-3.5 shrink-0" />
              Calculado con la lista de participantes.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
