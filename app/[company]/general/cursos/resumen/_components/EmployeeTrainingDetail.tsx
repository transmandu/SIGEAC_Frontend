"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  GraduationCap,
  Mail,
} from "lucide-react";

import { ParticipantAvatar } from "@/app/[company]/general/cursos/_components/ParticipantAvatar";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetEmployeeTrainingProfile } from "@/hooks/curso/useGetEmployeeTrainingProfile";
import { fullName as personName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import { CourseHistoryCard } from "./CourseHistoryCard";
import {
  buildCourseSummaries,
  formatDni,
  type PreviewDoc,
} from "./training-summary";

interface EmployeeTrainingDetailProps {
  employee: any;
  companySlug?: string;
  onBack: () => void;
  onPreview: (doc: PreviewDoc) => void;
}

export function EmployeeTrainingDetail({
  employee,
  companySlug,
  onBack,
  onPreview,
}: EmployeeTrainingDetailProps) {
  const [viewMode, setViewMode] = useState<"all" | "latest">("all");

  const {
    data: profile,
    isLoading,
    isError,
    refetch,
  } = useGetEmployeeTrainingProfile(companySlug, employee.dni);

  const courseSummaries = useMemo(
    () => (profile ? buildCourseSummaries(profile) : []),
    [profile],
  );

  const totals = useMemo(() => {
    const certificates = courseSummaries.reduce(
      (sum, c) => sum + c.certificates.length,
      0,
    );
    const exams = courseSummaries.reduce((sum, c) => sum + c.exams.length, 0);
    const approvedExams = courseSummaries.reduce(
      (sum, c) => sum + c.exams.filter((e) => Boolean(e.approved)).length,
      0,
    );
    return {
      courses: courseSummaries.length,
      certificates,
      exams,
      approvedExams,
    };
  }, [courseSummaries]);

  const visibleCourses =
    viewMode === "latest" ? courseSummaries.slice(0, 1) : courseSummaries;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Cabecera de la ficha del empleado */}
      <div className="border-b border-border/60 bg-muted/20 px-5 py-4">
        <div className="mb-3 lg:hidden">
          <ActionTriggerButton
            type="button"
            size="sm"
            onClick={onBack}
          >
            <ArrowLeft className="size-3.5" />
            Volver al directorio
          </ActionTriggerButton>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <ParticipantAvatar employee={employee} className="size-12 text-sm" />
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold tracking-tight text-foreground">
                {personName(employee)}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
                <span className="font-medium tabular-nums">
                  {formatDni(employee.dni, employee.dni_type)}
                </span>
                {employee.job_title?.name && (
                  <>
                    <span>·</span>
                    <span className="truncate">{employee.job_title.name}</span>
                  </>
                )}
                {employee.email && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 truncate">
                      <Mail className="size-3 shrink-0" />
                      {employee.email}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {!isLoading && !isError && (
            <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs tabular-nums">
              <TagBadge tone="slate" icon={GraduationCap}>
                {totals.courses} {totals.courses === 1 ? "curso" : "cursos"}
              </TagBadge>
              <TagBadge tone="amber" icon={Award}>
                {totals.certificates} cert.
              </TagBadge>
              {totals.exams > 0 && (
                <TagBadge tone="emerald" icon={CheckCircle2}>
                  {totals.approvedExams}/{totals.exams} aprob.
                </TagBadge>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Cuerpo scrollable de la ficha */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-9 w-52 rounded-lg" />
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </div>
        ) : isError ? (
          <EmptyState
            icon={AlertTriangle}
            tone="error"
            title="No se pudo cargar el perfil"
            description="Ocurrió un problema al consultar el historial de capacitación de este empleado."
            className="px-6 py-12"
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refetch()}
              >
                Reintentar
              </Button>
            }
          />
        ) : courseSummaries.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="Sin capacitaciones registradas"
            description="Este empleado todavía no tiene cursos, certificados ni exámenes asociados."
            className="px-6 py-12"
          />
        ) : (
          <>
            {courseSummaries.length > 1 && (
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex h-9 items-center rounded-lg border border-slate-400/60 bg-muted/40 p-0.5 text-xs dark:border-slate-600/60">
                  {(
                    [
                      { id: "all", label: `Todos (${courseSummaries.length})` },
                      { id: "latest", label: "Último curso" },
                    ] as const
                  ).map((option) => {
                    const active = viewMode === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setViewMode(option.id)}
                        className={cn(
                          "inline-flex h-full items-center justify-center rounded-md px-3 font-medium transition-colors",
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
              </div>
            )}

            <div className="space-y-3">
              {visibleCourses.map((course) => (
                <CourseHistoryCard
                  key={course.key}
                  course={course}
                  companySlug={companySlug}
                  onPreview={onPreview}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
