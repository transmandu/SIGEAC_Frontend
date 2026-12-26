"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  FileCheck2,
  FileText,
  Trash2,
  UploadCloud,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useBulkCreateCourseExams } from "@/actions/general/cursos/actions";
import { useGetCourseAttendanceList } from "@/hooks/curso/useGetCourseAttendanceList";
import { useGetCourseExamImportStatus } from "@/hooks/curso/useGetCourseExamImportStatus";
import { cn } from "@/lib/utils";
import type { CourseExamImport } from "@/types";
import {
  buildFileId,
  extractDniFromFileName,
  isAllowedExamFile,
  normalizeDni,
} from "@/lib/cursos/exam-bulk";

import { PanelSection } from "@/components/forms/PanelSection";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CertificateImportProgress } from "@/components/forms/general/certificados/_components/CertificateImportProgress";
import type { CertificateImportPhase } from "@/components/forms/general/certificados/_components/types";
import { FormDialogFooter } from "@/components/dialogs/shared/FormDialogContent";
import { DialogButton } from "@/components/misc/DialogButton";
import { fullName } from "@/lib/person-name";

// PHP descarta en silencio los archivos que superan `max_file_uploads` (20 por
// defecto). Nos quedamos en ese límite y acotamos también el tamaño total para
// no chocar con `post_max_size`.
const MAX_FILES = 20;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TOTAL_SIZE = 90 * 1024 * 1024;

interface BulkCreateCourseExamFormProps {
  examId: string;
  examName: string;
  courseId: string;
  onClose: () => void;
  /** Avisa al diálogo que no debe cerrarse mientras el lote está en curso. */
  onRunningChange?: (running: boolean) => void;
}

interface SelectedFile {
  id: string;
  file: File;
  dni: string | null;
}

interface AttendanceEmployee {
  dni?: string;
  first_name?: string;
  last_name?: string;
}

export const BulkCreateCourseExamForm = ({
  examId,
  examName,
  courseId,
  onClose,
  onRunningChange,
}: BulkCreateCourseExamFormProps) => {
  const params = useParams();
  const companySlug = params.company as string;
  const queryClient = useQueryClient();

  const { data: attendanceList, isLoading: loadingEmployees } =
    useGetCourseAttendanceList({ company: companySlug, course_id: courseId });
  const { mutateAsync: bulkCreate, isPending: isUploading } =
    useBulkCreateCourseExams();

  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const [phase, setPhase] = useState<CertificateImportPhase>("editing");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [importId, setImportId] = useState<string | null>(null);
  const [initialImport, setInitialImport] = useState<CourseExamImport | null>(
    null,
  );
  const finishedNotified = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: importStatus } = useGetCourseExamImportStatus(
    companySlug,
    importId,
    phase === "processing",
  );

  const currentImport = importStatus ?? initialImport;
  const currentStatus = currentImport?.status;

  const effectivePhase: CertificateImportPhase =
    phase === "processing" &&
    (currentStatus === "completed" || currentStatus === "failed")
      ? "done"
      : phase;

  const employees = useMemo(() => {
    const seen = new Set<string>();

    return (attendanceList ?? [])
      .filter((attendance) => Boolean(attendance.attended))
      .map((attendance) => attendance.employee as AttendanceEmployee | null)
      .filter((employee): employee is AttendanceEmployee => !!employee?.dni)
      .filter((employee) => {
        const dni = normalizeDni(String(employee.dni));

        if (seen.has(dni)) return false;

        seen.add(dni);
        return true;
      });
  }, [attendanceList]);

  const employeeLookup = useMemo(() => {
    const byNormalized = new Map<string, AttendanceEmployee>();
    const byDigits = new Map<string, AttendanceEmployee>();
    // Si dos DNIs distintos comparten los mismos dígitos (V-123 y E-123), el
    // atajo por dígitos no puede decidir: se marca ambiguo y no se usa. El
    // backend aplica la misma regla.
    const ambiguousDigits = new Set<string>();

    for (const employee of employees) {
      const normalized = normalizeDni(String(employee.dni ?? ""));
      if (normalized) byNormalized.set(normalized, employee);

      const digits = String(employee.dni ?? "").replace(/\D/g, "");

      if (!digits || ambiguousDigits.has(digits)) continue;

      if (byDigits.has(digits)) {
        ambiguousDigits.add(digits);
        byDigits.delete(digits);
      } else {
        byDigits.set(digits, employee);
      }
    }

    return { byNormalized, byDigits };
  }, [employees]);

  const matchEmployee = useCallback(
    (dni: string | null) => {
      if (!dni) return null;

      const normalized = normalizeDni(dni);
      const direct = employeeLookup.byNormalized.get(normalized);
      if (direct) return direct;

      const withoutPrefix = normalized.replace(/^[A-Z]/, "");
      const prefixed = employeeLookup.byNormalized.get(withoutPrefix);
      if (prefixed) return prefixed;

      const digits = dni.replace(/\D/g, "");
      return employeeLookup.byDigits.get(digits) ?? null;
    },
    [employeeLookup],
  );

  const matchedCount = useMemo(
    () => files.filter((item) => matchEmployee(item.dni)).length,
    [files, matchEmployee],
  );

  const isRunning =
    effectivePhase === "uploading" || effectivePhase === "processing";

  useEffect(() => {
    onRunningChange?.(isRunning);
  }, [isRunning, onRunningChange]);

  useEffect(() => {
    return () => onRunningChange?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!currentImport || finishedNotified.current) return;

    if (
      currentImport.status === "completed" ||
      currentImport.status === "failed"
    ) {
      finishedNotified.current = true;
      queryClient.invalidateQueries({ queryKey: ["course-exam-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["course-exams"] });
      queryClient.invalidateQueries({ queryKey: ["course-exam-documents"] });

      if (currentImport.status === "failed") {
        toast.error("La importación falló", {
          description:
            currentImport.error ?? "No se pudo completar el lote de exámenes.",
        });
      } else if (currentImport.imported > 0) {
        toast.success("Lote procesado", {
          description: `${currentImport.imported} de ${currentImport.total} exámenes fueron asignados.`,
        });
      } else {
        toast.warning("No se asignó ningún examen", {
          description:
            "Revise el detalle de los archivos al final del resumen.",
        });
      }
    }
  }, [currentImport, queryClient]);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const selected = Array.from(fileList);
    const nextFiles: SelectedFile[] = [];
    const rejected: string[] = [];
    let totalSize = files.reduce((sum, item) => sum + item.file.size, 0);

    for (const file of selected) {
      if (files.length + nextFiles.length >= MAX_FILES) {
        rejected.push(`${file.name} (máximo ${MAX_FILES} archivos)`);
        continue;
      }

      if (!isAllowedExamFile(file)) {
        rejected.push(`${file.name} (solo PDF, JPG, PNG o WebP)`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        rejected.push(`${file.name} (supera los 10 MB)`);
        continue;
      }

      if (totalSize + file.size > MAX_TOTAL_SIZE) {
        rejected.push(`${file.name} (el lote supera los 90 MB en total)`);
        continue;
      }

      const duplicate = [...files, ...nextFiles].some(
        (item) =>
          item.file.name === file.name &&
          item.file.size === file.size &&
          item.file.lastModified === file.lastModified,
      );

      if (duplicate) continue;

      totalSize += file.size;

      nextFiles.push({
        id: buildFileId(),
        file,
        dni: extractDniFromFileName(file.name),
      });
    }

    if (rejected.length > 0) {
      toast.error(
        rejected.length === 1
          ? "Un archivo no se agregó"
          : `${rejected.length} archivos no se agregaron`,
        {
          description: rejected.slice(0, 3).join(" · "),
        },
      );
    }

    if (nextFiles.length > 0) {
      setFiles((previous) => [...previous, ...nextFiles]);
    }
  };

  const removeFile = (id: string) => {
    setFiles((previous) => previous.filter((item) => item.id !== id));
  };

  const resetForAnotherBatch = () => {
    setFiles([]);
    setPhase("editing");
    setUploadProgress(0);
    setImportId(null);
    setInitialImport(null);
    finishedNotified.current = false;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (files.length === 0) {
      toast.error("Agregue al menos un archivo");
      return;
    }

    if (matchedCount === 0) {
      toast.error("Ningún archivo coincide con un empleado con asistencia", {
        description:
          "Los nombres deben empezar con el DNI del empleado: dni_nombre_apellido.pdf",
      });
      return;
    }

    const formData = new FormData();
    formData.append("documents_count", String(files.length));
    files.forEach((item) => formData.append("documents[]", item.file));

    setPhase("uploading");
    setUploadProgress(0);
    finishedNotified.current = false;

    try {
      const started = await bulkCreate({
        company: companySlug,
        exam_id: examId,
        data: formData,
        onUploadProgress: (event) => {
          if (!event.total) return;
          setUploadProgress(
            Math.min(100, Math.round((event.loaded / event.total) * 100)),
          );
        },
      });

      setInitialImport(started);
      setImportId(started.id);
      setPhase("processing");
    } catch {
      // useBulkCreateCourseExams ya muestra el aviso de error.
      setPhase("editing");
    }
  };

  const percentage =
    effectivePhase === "uploading"
      ? uploadProgress
      : (currentImport?.percentage ?? (effectivePhase === "done" ? 100 : 0));

  const total = currentImport?.total ?? files.length;
  const imported = currentImport?.imported ?? 0;
  const failed = currentImport?.failed ?? 0;

  if (effectivePhase !== "editing") {
    const results = currentImport?.results ?? [];

    return (
      <div className="space-y-4 py-2">
        <CertificateImportProgress
          phase={effectivePhase}
          percentage={percentage}
          total={total}
          imported={imported}
          failed={failed}
          processed={currentImport?.processed ?? 0}
          courseName={examName}
          error={currentImport?.error}
          importFailed={currentImport?.status === "failed"}
          results={results}
        />

        <FormDialogFooter className="-mx-4 sm:-mx-6">
          {effectivePhase === "done" ? (
            <>
              <DialogButton
                tone="secondary"
                onClick={resetForAnotherBatch}
              >
                Cargar otro lote
              </DialogButton>
              <DialogButton tone="secondary" onClick={onClose}>
                Cerrar
              </DialogButton>
            </>
          ) : (
            <DialogButton tone="primary" busy disabled>
              {effectivePhase === "uploading" ? "Subiendo…" : "Procesando…"}
            </DialogButton>
          )}
        </FormDialogFooter>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PanelSection icon={FileText} title="Examen seleccionado" compact>
        <p className="truncate text-sm font-semibold text-foreground">
          {examName}
        </p>
      </PanelSection>

      <PanelSection
        icon={UploadCloud}
        title="Archivos de examen"
        hint={`${files.length}/${MAX_FILES} archivos`}
        compact
      >
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp"
            multiple
            className="hidden"
            onChange={(event) => {
              addFiles(event.target.files);
              event.target.value = "";
            }}
          />

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              setIsDragging(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              addFiles(event.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "cursor-pointer rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors",
              isDragging
                ? "border-primary bg-primary/5"
                : "border-slate-300 bg-background hover:border-primary/40 hover:bg-muted/30 dark:border-slate-700",
            )}
          >
            <UploadCloud className="mx-auto mb-2 size-8 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              {isDragging
                ? "Suelte los exámenes aquí"
                : "Arrastre los exámenes o haga clic para seleccionarlos"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              PDF, JPG, PNG o WebP · máx. 10 MB por archivo · hasta {MAX_FILES}{" "}
              archivos · 90 MB en total
            </p>
            <p className="mt-1 text-xs font-medium text-primary">
              El nombre debe empezar con la cédula: 12345678_nombre_apellido.pdf
            </p>
          </div>

          {files.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-3.5 py-2">
                <div className="flex flex-wrap items-center gap-3 text-xs font-medium tabular-nums">
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <UserCheck className="size-3.5" />
                    {matchedCount} con empleado
                  </span>
                  <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                    <UserX className="size-3.5" />
                    {files.length - matchedCount} sin coincidencia
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setFiles([]);
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Trash2 className="size-3.5" />
                  Quitar todos
                </button>
              </div>

              <ScrollArea className="h-56">
                <div className="flex flex-col divide-y divide-border/60">
                  {files.map((item) => {
                    const employee = matchEmployee(item.dni);

                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-2.5 px-3.5 py-2"
                      >
                        <FileText
                          className={cn(
                            "size-4 shrink-0",
                            employee
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400",
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-foreground">
                            {item.file.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {item.dni
                              ? `Cédula ${item.dni}`
                              : "Sin cédula en el nombre"}
                            {employee
                              ? ` · ${fullName(employee)}`
                              : " · No se encontró un empleado con asistencia"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(item.id)}
                          aria-label={`Quitar ${item.file.name}`}
                          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>
      </PanelSection>

      <div className="rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-3 text-xs text-slate-700 dark:text-slate-300">
        <p className="flex items-center gap-1.5 font-semibold text-primary">
          <FileCheck2 className="size-3.5 shrink-0" />
          Cada archivo se asigna por la cédula del nombre
        </p>
        <p className="mt-1 text-muted-foreground">
          Ejemplo:{" "}
          <span className="font-mono text-foreground">
            27506361_juan_perez.pdf
          </span>
          . Solo se aceptan empleados activos con asistencia registrada en este
          curso. Al finalizar verá el balance de importados y fallidos.
        </p>
      </div>

      <FormDialogFooter className="-mx-4 sm:-mx-6">
        <DialogButton
          tone="cancel"
          onClick={onClose}
          disabled={isUploading || loadingEmployees}
        >
          Cancelar
        </DialogButton>
        <DialogButton
          type="submit"
          tone="primary"
          icon={<UploadCloud className="size-4" />}
          busy={isUploading}
          disabled={loadingEmployees || files.length === 0 || !examId}
          className="min-w-40"
        >
          {`Cargar ${files.length || ""} examen${files.length === 1 ? "" : "es"}`}
        </DialogButton>
      </FormDialogFooter>
    </form>
  );
};
