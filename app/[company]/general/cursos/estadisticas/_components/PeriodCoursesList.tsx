"use client";

import Link from "next/link";
import { AlertTriangle, ArrowUpRight, GraduationCap } from "lucide-react";

import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { courseStatusLabelEs, courseStatusTone } from "@/lib/cursos/statuses";
import { cn } from "@/lib/utils";

interface PeriodCourse {
  id: string;
  name: string;
  description?: string;
}

interface PeriodCoursesListProps {
  companySlug?: string;
  status: "OPEN" | "CLOSED";
  onStatusChange: (status: "OPEN" | "CLOSED") => void;
  openCount: number;
  closedCount: number;
  courses?: PeriodCourse[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function PeriodCoursesList({
  companySlug,
  status,
  onStatusChange,
  openCount,
  closedCount,
  courses,
  isLoading,
  isError,
  onRetry,
}: PeriodCoursesListProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
      <div className="flex flex-col gap-3 border-b border-border/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <GraduationCap className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold leading-tight text-foreground">
              Cursos del periodo
            </h2>
            <p className="text-xs text-muted-foreground">
              Explore los cursos incluidos en las estadísticas actuales
            </p>
          </div>
        </div>

        <div className="inline-flex h-9 items-center rounded-lg border border-slate-400/60 bg-muted/40 p-0.5 text-xs dark:border-slate-600/60">
          {(
            [
              { id: "OPEN", label: "Abiertos", count: openCount },
              { id: "CLOSED", label: "Cerrados", count: closedCount },
            ] as const
          ).map((option) => {
            const active = status === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onStatusChange(option.id)}
                className={cn(
                  "inline-flex h-full flex-1 items-center justify-center gap-1.5 rounded-md px-3 font-medium transition-colors sm:flex-none",
                  active
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span>{option.label}</span>
                <span className="rounded bg-muted px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground">
                  {option.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2 p-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={AlertTriangle}
          tone="error"
          title="No se pudieron cargar los cursos"
          description="Ocurrió un problema al consultar el listado del periodo."
          className="px-6 py-10"
          action={
            <Button variant="outline" size="sm" onClick={onRetry}>
              Reintentar
            </Button>
          }
        />
      ) : !courses || courses.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title={
            status === "OPEN"
              ? "Sin cursos abiertos en este periodo"
              : "Sin cursos cerrados en este periodo"
          }
          description="Ajuste el rango de fechas o cambie de estado para consultar otros cursos."
          className="px-6 py-10"
        />
      ) : (
        <ul className="divide-y divide-border/60">
          {courses.map((course) => (
            <li
              key={course.id}
              className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {course.name}
                  </p>
                  <TagBadge tone={courseStatusTone(status)}>
                    {courseStatusLabelEs(status)}
                  </TagBadge>
                </div>
                {course.description && (
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                    {course.description}
                  </p>
                )}
              </div>

              {companySlug && (
                <Link
                  href={`/${companySlug}/general/cursos/${course.id}`}
                  className="inline-flex h-8 w-fit shrink-0 items-center gap-1 rounded-lg border border-border/70 bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                >
                  Ver detalle
                  <ArrowUpRight className="size-3.5" />
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
