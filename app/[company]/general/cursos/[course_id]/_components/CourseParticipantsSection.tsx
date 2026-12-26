"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCheck,
  Download,
  Eye,
  Loader2,
  Search,
  SearchX,
  Users,
  X,
} from "lucide-react";

import { ParticipantAvatar } from "@/app/[company]/general/cursos/_components/ParticipantAvatar";
import { PdfEndpointPreviewDialog } from "@/components/dialogs/shared/PdfEndpointPreviewDialog";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { type useGetCourseAttendanceList } from "@/hooks/curso/useGetCourseAttendanceList";
import { type CourseExamDocument } from "@/hooks/curso/useGetCourseExamDocuments";
import { getExamDocumentUrl } from "@/lib/cursos/exam-documents";
import { fullName as personName } from "@/lib/person-name";
import { cn } from "@/lib/utils";

type AttendanceFilter = "all" | "attended" | "not_attended";
type AttendanceListItem = NonNullable<
  ReturnType<typeof useGetCourseAttendanceList>["data"]
>[number];

const surfaceCardClass =
  "rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60";

const formatDni = (dni: string, dniType?: string | null) =>
  dniType ? `${dniType}-${dni}` : `C.I. ${dni}`;

const Spinner = ({ className }: { className?: string }) => (
  <Loader2
    aria-hidden="true"
    className={cn("shrink-0 origin-center animate-spin", className)}
  />
);

const ExamPreviewCell = ({
  company,
  docs,
  employeeName,
  dni,
}: {
  company?: string;
  docs?: CourseExamDocument[];
  employeeName: string;
  dni: string;
}) => {
  const [preview, setPreview] = useState<{
    endpoint: string;
    fileName: string;
    title: string;
  } | null>(null);

  if (!docs || docs.length === 0) {
    return <span className="text-xs text-muted-foreground">Sin examen</span>;
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className="inline-flex items-center gap-1">
        {docs.map((doc) => {
          const endpoint = getExamDocumentUrl(company, doc.document_path);
          if (!endpoint) return null;
          return (
            <Tooltip key={doc.exam_id}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() =>
                    setPreview({
                      endpoint,
                      fileName: `examen_${doc.exam_name}_${dni}`,
                      title: `${doc.exam_name} - ${employeeName}`,
                    })
                  }
                  aria-label={`Ver examen ${doc.exam_name} de ${employeeName}`}
                  className="inline-flex size-8 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border/60 hover:bg-muted/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden"
                >
                  <Eye className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">
                Ver examen {doc.exam_name}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>

      {preview && (
        <PdfEndpointPreviewDialog
          open={!!preview}
          onOpenChange={(value) => {
            if (!value) setPreview(null);
          }}
          endpoint={preview.endpoint}
          fileName={preview.fileName}
          title={preview.title}
          description="Revise el examen antes de descargarlo."
        />
      )}
    </TooltipProvider>
  );
};

interface CourseParticipantsSectionProps {
  company?: string;
  attendance: AttendanceListItem[];
  isLoading: boolean;
  isError: boolean;
  examDocuments?: Record<string, CourseExamDocument[]>;
  isExamDocumentsLoading: boolean;
  isExamDocumentsError: boolean;
  canDownloadCertificates: boolean;
  isClosed: boolean;
  onOpenParticipants: () => void;
  onDownloadCertificate: (dni: string) => void;
}

export function CourseParticipantsSection({
  company,
  attendance,
  isLoading,
  isError,
  examDocuments,
  isExamDocumentsLoading,
  isExamDocumentsError,
  canDownloadCertificates,
  isClosed,
  onOpenParticipants,
  onDownloadCertificate,
}: CourseParticipantsSectionProps) {
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [attendanceFilter, setAttendanceFilter] =
    useState<AttendanceFilter>("all");

  const filteredAttendance = useMemo(() => {
    const term = employeeSearch.trim().toLowerCase();

    return attendance.filter((item) => {
      if (attendanceFilter === "attended" && !item.attended) return false;
      if (attendanceFilter === "not_attended" && item.attended) return false;

      if (!term) return true;
      const fullName = personName(item.employee).toLowerCase();
      return (
        fullName.includes(term) ||
        item.employee_dni.toLowerCase().includes(term)
      );
    });
  }, [attendance, employeeSearch, attendanceFilter]);

  const hasActiveParticipantFilter =
    employeeSearch.trim().length > 0 || attendanceFilter !== "all";

  return (
    <section className={cn(surfaceCardClass, "overflow-hidden")}>
      <div className="flex flex-col gap-3 border-b border-border/60 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Users className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold leading-tight text-foreground">
              Participantes
            </h2>
            <p className="text-xs text-muted-foreground tabular-nums">
              {filteredAttendance.length === attendance.length
                ? `${attendance.length} ${attendance.length === 1 ? "empleado inscrito" : "empleados inscritos"}`
                : `Mostrando ${filteredAttendance.length} de ${attendance.length}`}
            </p>
          </div>
        </div>

        {attendance.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {/* Filtro rápido por asistencia (misma altura h-9 que el buscador) */}
            <div className="inline-flex h-9 w-full items-center rounded-lg border border-slate-400/60 bg-muted/40 p-0.5 text-xs max-sm:h-10 sm:w-auto dark:border-slate-600/60">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "attended", label: "Asistieron" },
                  { id: "not_attended", label: "No asistieron" },
                ] as const
              ).map((option) => {
                const active = attendanceFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setAttendanceFilter(option.id)}
                    className={cn(
                      "inline-flex h-full flex-1 items-center justify-center whitespace-nowrap rounded-md px-2 font-medium transition-colors sm:flex-none sm:px-2.5",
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
            <div className="relative w-full sm:w-64">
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
        <div className="space-y-2 p-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <div className="p-5">
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>No se pudo cargar la lista</AlertTitle>
            <AlertDescription>
              No fue posible obtener los empleados inscritos en este curso.
              Vuelva a intentarlo en unos minutos.
            </AlertDescription>
          </Alert>
        </div>
      ) : attendance.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Sin participantes"
          description="Este curso todavía no tiene empleados inscritos."
          className="px-6 py-12"
          action={
            !isClosed ? (
              <ActionTriggerButton
                type="button"
                size="sm"
                onClick={onOpenParticipants}
              >
                <Users className="size-4" />
                Agregar participantes
              </ActionTriggerButton>
            ) : undefined
          }
        />
      ) : filteredAttendance.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Sin coincidencias"
          description="No se encontraron participantes con los criterios aplicados."
          className="px-6 py-12"
          action={
            hasActiveParticipantFilter ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEmployeeSearch("");
                  setAttendanceFilter("all");
                }}
              >
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="w-full overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="border-b border-border/60 hover:bg-transparent">
                <TableHead
                  scope="col"
                  className="h-10 min-w-56 px-5 text-[13px] font-medium text-muted-foreground"
                >
                  Participante
                </TableHead>
                <TableHead
                  scope="col"
                  className="h-10 w-40 px-3 text-center text-[13px] font-medium text-muted-foreground"
                >
                  Asistencia
                </TableHead>
                <TableHead
                  scope="col"
                  className="h-10 w-32 px-3 text-center text-[13px] font-medium text-muted-foreground"
                >
                  Examen
                </TableHead>
                {canDownloadCertificates && (
                  <TableHead
                    scope="col"
                    className="h-10 w-32 px-3 text-center text-[13px] font-medium text-muted-foreground"
                  >
                    Certificado
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>

            <TableBody className="divide-y divide-border/60">
              {filteredAttendance.map((item) => (
                <TableRow
                  key={item.id}
                  className="transition-colors hover:bg-muted/30"
                >
                  <TableCell className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <ParticipantAvatar employee={item.employee} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                          {personName(item.employee)}
                        </p>
                        <p className="text-xs tabular-nums text-muted-foreground">
                          {formatDni(
                            item.employee_dni,
                            item.employee.dni_type,
                          )}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="px-3 py-3 text-center">
                    {item.attended ? (
                      <TagBadge tone="emerald" icon={CheckCheck}>
                        Asistió
                      </TagBadge>
                    ) : (
                      <TagBadge tone="rose" icon={X}>
                        No asistió
                      </TagBadge>
                    )}
                  </TableCell>

                  <TableCell className="px-3 py-3 text-center">
                    {isExamDocumentsLoading ? (
                      <Spinner className="mx-auto size-4 text-primary" />
                    ) : isExamDocumentsError ? (
                      <span className="text-xs text-destructive">Error</span>
                    ) : (
                      <ExamPreviewCell
                        company={company}
                        docs={examDocuments?.[item.employee_dni]}
                        employeeName={personName(item.employee)}
                        dni={item.employee_dni}
                      />
                    )}
                  </TableCell>

                  {canDownloadCertificates && (
                    <TableCell className="px-3 py-3 text-center">
                      <TooltipProvider delayDuration={150}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              onClick={() =>
                                onDownloadCertificate(item.employee_dni)
                              }
                              aria-label={`Descargar certificado de ${personName(item.employee)}`}
                              className="inline-flex size-8 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border/60 hover:bg-muted/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden"
                            >
                              <Download className="size-4" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="text-xs">
                            Descargar certificado
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
