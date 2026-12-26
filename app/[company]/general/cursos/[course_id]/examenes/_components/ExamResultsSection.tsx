"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Search, SearchX, Users, X } from "lucide-react";

import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { EmptyState } from "@/components/misc/EmptyState";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { fullName as personName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import { ExamAttendanceRow } from "./ExamAttendanceRow";

type StatusFilter = "all" | "approved" | "failed" | "pending";

const surfaceCardClass =
  "rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60";

const isTruthyFlag = (value: boolean | number | null | undefined) =>
  value === true || value === 1;

const hasScore = (value: string | number | null | undefined) =>
  value !== null && value !== undefined && String(value).trim() !== "";

const ResultsSkeleton = () => (
  <div className="space-y-4 p-5">
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton key={index} className="h-16 rounded-lg" />
      ))}
    </div>
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, index) => (
        <Skeleton key={index} className="h-16 w-full rounded-lg" />
      ))}
    </div>
  </div>
);

interface ExamResultsSectionProps {
  company: string;
  examId: string;
  attendanceRows: any[];
  isLoading: boolean;
  isError: boolean;
  readOnly: boolean;
}

export function ExamResultsSection({
  company,
  examId,
  attendanceRows,
  isLoading,
  isError,
  readOnly,
}: ExamResultsSectionProps) {
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const stats = useMemo(() => {
    const total = attendanceRows.length;
    const attended = attendanceRows.filter((attendance: any) =>
      isTruthyFlag(attendance.attended),
    ).length;
    const graded = attendanceRows.filter((attendance: any) =>
      hasScore(attendance.score),
    ).length;
    const approved = attendanceRows.filter((attendance: any) =>
      isTruthyFlag(attendance.approved),
    ).length;

    return { total, attended, graded, approved };
  }, [attendanceRows]);

  const filteredAttendance = useMemo(() => {
    const term = employeeSearch.trim().toLowerCase();

    return attendanceRows.filter((attendance: any) => {
      const employee = attendance.employee ?? {};
      const fullName = personName(employee).toLowerCase();
      const dni = String(
        attendance.employee_dni ?? employee.dni ?? "",
      ).toLowerCase();

      if (term && !fullName.includes(term) && !dni.includes(term)) {
        return false;
      }

      const isApproved = isTruthyFlag(attendance.approved);
      const isGraded = hasScore(attendance.score);

      switch (statusFilter) {
        case "approved":
          return isApproved;
        case "failed":
          return isGraded && !isApproved;
        case "pending":
          return !isGraded;
        default:
          return true;
      }
    });
  }, [attendanceRows, employeeSearch, statusFilter]);

  const attendedRate = stats.total
    ? Math.round((stats.attended / stats.total) * 100)
    : 0;
  const gradedRate = stats.total
    ? Math.round((stats.graded / stats.total) * 100)
    : 0;
  const approvedRate = stats.graded
    ? Math.min(100, Math.round((stats.approved / stats.graded) * 100))
    : 0;

  const clearFilters = () => {
    setEmployeeSearch("");
    setStatusFilter("all");
  };

  return (
    <section className={cn(surfaceCardClass, "overflow-hidden")}>
      <div className="flex flex-col gap-3 border-b border-border/60 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <Users className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold leading-tight text-foreground">
              Resultados del examen
            </h2>
            <p className="text-xs text-muted-foreground tabular-nums">
              {attendanceRows.length > 0
                ? `${stats.total} inscritos · ${stats.attended} asistieron (${attendedRate}%) · ${stats.graded} evaluados (${gradedRate}%) · ${stats.approved} aprobados (${approvedRate}%)`
                : "Notas, aprobación y documentos de los participantes"}
            </p>
          </div>
        </div>

        {attendanceRows.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {/* Filtro rápido por estado (2x2 en móvil, h-9 en escritorio) */}
            <div className="grid grid-cols-2 gap-0.5 rounded-lg border border-slate-400/60 bg-muted/40 p-0.5 text-xs sm:inline-flex sm:h-9 sm:items-center dark:border-slate-600/60">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "approved", label: "Aprobados" },
                  { id: "failed", label: "Desaprobados" },
                  { id: "pending", label: "Sin calificar" },
                ] as const
              ).map((option) => {
                const active = statusFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setStatusFilter(option.id)}
                    className={cn(
                      "inline-flex h-8 items-center justify-center whitespace-nowrap rounded-md px-2.5 font-medium transition-colors sm:h-full",
                      active
                        ? "bg-background text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {/* Buscador */}
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={employeeSearch}
                onChange={(event) => setEmployeeSearch(event.target.value)}
                placeholder="Buscar por nombre o cédula…"
                aria-label="Buscar participantes"
                className={cn(
                  fieldClass,
                  "h-9 pr-8 pl-9 text-sm max-sm:h-10 max-sm:text-base",
                )}
              />
              {employeeSearch && (
                <button
                  type="button"
                  onClick={() => setEmployeeSearch("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {isLoading ? (
        <ResultsSkeleton />
      ) : isError ? (
        <div className="p-5">
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>No se pudo cargar la lista de participantes</AlertTitle>
            <AlertDescription>
              No fue posible obtener los empleados inscritos y sus resultados.
              Vuelva a intentarlo en unos minutos.
            </AlertDescription>
          </Alert>
        </div>
      ) : attendanceRows.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Sin participantes inscritos"
          description="Cuando haya empleados inscritos en el curso, aparecerán aquí para registrar sus exámenes."
          className="px-6 py-12"
        />
      ) : filteredAttendance.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Sin coincidencias"
          description="Ningún participante coincide con la búsqueda o el filtro seleccionado."
          className="px-6 py-12"
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearFilters}
            >
              Limpiar filtros
            </Button>
          }
        />
      ) : (
        <div>
          <div className="hidden gap-3 border-b border-border/60 bg-muted/30 px-5 py-2.5 text-[13px] font-medium text-muted-foreground lg:grid lg:grid-cols-[minmax(0,1.7fr)_120px_110px_120px_minmax(0,1.25fr)_116px]">
            <span>Empleado</span>
            <span className="text-center">Asistencia</span>
            <span className="text-center">Calificación</span>
            <span className="text-center">Aprobado</span>
            <span>Documento</span>
            <span className="text-center">Acción</span>
          </div>

          <ul className="divide-y divide-border/60">
            {filteredAttendance.map((attendance: any) => (
              <ExamAttendanceRow
                key={`${examId}-${
                  attendance.row_id ?? attendance.employee_dni
                }`}
                attendance={attendance}
                company={company}
                examId={examId}
                readOnly={readOnly}
              />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
