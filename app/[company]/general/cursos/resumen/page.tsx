"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronRight,
  Inbox,
  Search,
  SearchX,
  UserRound,
  X,
} from "lucide-react";

import { CoursesPageHeader } from "@/app/[company]/general/cursos/_components/CoursesPageHeader";
import { ParticipantAvatar } from "@/app/[company]/general/cursos/_components/ParticipantAvatar";
import { PdfEndpointPreviewDialog } from "@/components/dialogs/shared/PdfEndpointPreviewDialog";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { EmptyState } from "@/components/misc/EmptyState";
import { useTourContext } from "@/components/tour/TourProvider";
import { resumenSteps } from "@/components/tour/steps/general/cursos/resumen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGetEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetEmployees";
import { fullName as personName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { EmployeeTrainingDetail } from "./_components/EmployeeTrainingDetail";
import { formatDni, type PreviewDoc } from "./_components/training-summary";

const surfaceCardClass =
  "rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60";

const ResumenCapacitacionPage = () => {
  const { selectedCompany } = useCompanyStore();
  const {
    data: employees,
    isLoading,
    isError,
    refetch,
  } = useGetEmployeesByCompany(selectedCompany?.slug);

  const [searchTerm, setSearchTerm] = useState("");
  const deferredSearch = useDeferredValue(searchTerm);
  const [selectedDni, setSelectedDni] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PreviewDoc | null>(null);

  const { registerTour, unregisterTour } = useTourContext();
  useEffect(() => {
    registerTour(
      "resumen-capacitacion",
      "Resumen de Capacitaciones",
      resumenSteps,
    );
    return () => unregisterTour("resumen-capacitacion");
  }, [registerTour, unregisterTour]);

  const filteredEmployees = useMemo(() => {
    const list = employees ?? [];
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return list;

    return list.filter((emp: any) => {
      const name = personName(emp).toLowerCase();
      const dni = String(emp.dni ?? "").toLowerCase();
      const job = String(emp.job_title?.name ?? "").toLowerCase();
      const dept = String(emp.department?.name ?? "").toLowerCase();
      return (
        name.includes(q) ||
        dni.includes(q) ||
        job.includes(q) ||
        dept.includes(q)
      );
    });
  }, [employees, deferredSearch]);

  const selectedEmployee = useMemo(
    () =>
      selectedDni
        ? ((employees ?? []).find((emp: any) => emp.dni === selectedDni) ??
          null)
        : null,
    [employees, selectedDni],
  );

  const initialLoading = !selectedCompany?.slug || (isLoading && !employees);

  return (
    <ContentLayout title="Resumen de Capacitaciones" loading={initialLoading}>
      <div className="flex flex-col gap-6">
        <div data-tour="resumen-header">
          <CoursesPageHeader
            title="Resumen de Capacitaciones"
            description="Seleccione un empleado del directorio para consultar sus cursos, certificados y exámenes."
          />
        </div>

        {/* Layout Master–Detail */}
        <div className="flex flex-col gap-4 lg:h-[calc(100dvh-14.5rem)] lg:min-h-128 lg:flex-row">
          {/* Panel izquierdo: Directorio buscable */}
          <aside
            className={cn(
              surfaceCardClass,
              "flex min-h-0 flex-col overflow-hidden lg:w-84 lg:shrink-0 xl:w-96",
              selectedEmployee && "max-lg:hidden",
            )}
          >
            <div className="space-y-2.5 border-b border-border/60 bg-muted/30 p-3">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-xs font-semibold text-foreground">
                  Directorio de personal
                </span>
                {employees && (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {filteredEmployees.length}{" "}
                    {filteredEmployees.length === 1 ? "empleado" : "empleados"}
                  </span>
                )}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por nombre, cédula o cargo…"
                  aria-label="Buscar empleados"
                  className={cn(
                    fieldClass,
                    "h-9 pr-8 pl-9 text-sm max-sm:h-10 max-sm:text-base",
                  )}
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    aria-label="Limpiar búsqueda"
                    className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div
              className="min-h-0 flex-1 overflow-y-auto"
              data-tour="resumen-lista"
            >
              {isError ? (
                <EmptyState
                  icon={AlertTriangle}
                  tone="error"
                  title="Error al cargar personal"
                  description="No se pudo obtener el directorio de empleados."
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
              ) : filteredEmployees.length === 0 ? (
                <EmptyState
                  icon={deferredSearch.trim() ? SearchX : Inbox}
                  title={
                    deferredSearch.trim()
                      ? "Sin coincidencias"
                      : "Sin empleados registrados"
                  }
                  description={
                    deferredSearch.trim()
                      ? "Pruebe con otro nombre, cédula o cargo."
                      : "No hay personal disponible para consultar."
                  }
                  className="px-6 py-12"
                  action={
                    deferredSearch.trim() ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSearchTerm("")}
                      >
                        Limpiar búsqueda
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <ul className="divide-y divide-border/50 p-1.5">
                  {filteredEmployees.map((emp: any) => {
                    const active = selectedDni === emp.dni;

                    return (
                      <li key={emp.id || emp.dni}>
                        <button
                          type="button"
                          onClick={() => setSelectedDni(emp.dni)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors",
                            active
                              ? "bg-primary/10 ring-1 ring-inset ring-primary/25"
                              : "hover:bg-muted/50",
                          )}
                        >
                          <ParticipantAvatar employee={emp} />
                          <div className="min-w-0 flex-1">
                            <p
                              className={cn(
                                "truncate text-sm font-semibold",
                                active
                                  ? "text-primary"
                                  : "text-slate-700 dark:text-slate-200",
                              )}
                            >
                              {personName(emp)}
                            </p>
                            <p className="truncate text-xs tabular-nums text-muted-foreground">
                              {formatDni(emp.dni, emp.dni_type)}
                              {emp.job_title?.name
                                ? ` · ${emp.job_title.name}`
                                : ""}
                            </p>
                          </div>
                          <ChevronRight
                            className={cn(
                              "size-4 shrink-0 transition-transform",
                              active
                                ? "translate-x-0.5 text-primary"
                                : "text-muted-foreground/50",
                            )}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          {/* Panel derecho: Ficha de capacitación del empleado */}
          <section
            className={cn(
              surfaceCardClass,
              "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
              !selectedEmployee && "max-lg:hidden",
            )}
          >
            {selectedEmployee ? (
              <EmployeeTrainingDetail
                key={selectedEmployee.dni}
                employee={selectedEmployee}
                companySlug={selectedCompany?.slug}
                onBack={() => setSelectedDni(null)}
                onPreview={setPreviewDoc}
              />
            ) : (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState
                  icon={UserRound}
                  title="Seleccione un empleado"
                  description="Elija una persona del directorio izquierdo para consultar sus cursos, certificados y exámenes."
                />
              </div>
            )}
          </section>
        </div>
      </div>

      {previewDoc && (
        <PdfEndpointPreviewDialog
          open={Boolean(previewDoc)}
          onOpenChange={(next) => {
            if (!next) setPreviewDoc(null);
          }}
          endpoint={previewDoc.endpoint}
          fileName={previewDoc.fileName}
          title={previewDoc.title}
          description="Revise el documento antes de descargarlo."
        />
      )}
    </ContentLayout>
  );
};

export default ResumenCapacitacionPage;
