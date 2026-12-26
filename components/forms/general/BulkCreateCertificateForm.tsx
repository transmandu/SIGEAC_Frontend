"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  FileCheck2,
  FileText,
  GraduationCap,
  Trash2,
  UploadCloud,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  useGetSMSCoursesList,
  useGetEmployeesList,
} from "@/hooks/sms/useGetCertificates";
import { useGetCertificateImportStatus } from "@/hooks/sms/useGetCertificateImportStatus";
import { useBulkCreateSMSCertificates } from "@/actions/sms/certificates/actions";
import { companyNow, toCalendarPayload } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { SMSCertificateImport } from "@/types";

import { FormDialogFooter } from "@/components/dialogs/shared/FormDialogContent";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { CourseCombobox } from "@/components/forms/general/cursos/_components/CourseCombobox";
import { DateField } from "@/components/misc/DateField";
import { DialogButton } from "@/components/misc/DialogButton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CertificateImportProgress } from "./certificados/_components/CertificateImportProgress";
import type { CertificateImportPhase } from "./certificados/_components/types";
import { fullName } from "@/lib/person-name";

// PHP descarta en silencio los archivos que superan `max_file_uploads`, que
// por defecto es 20. Nos quedamos en ese límite y además acotamos el tamaño
// total para no chocar con `post_max_size`.
const MAX_FILES = 20;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TOTAL_SIZE = 90 * 1024 * 1024;

interface BulkCreateCertificateFormProps {
  onClose: () => void;
  /** Avisa al diálogo que no debe cerrarse mientras el lote está en curso. */
  onRunningChange?: (running: boolean) => void;
}

interface SelectedFile {
  id: string;
  file: File;
  dni: string | null;
}

const buildId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

/** El contrato es `dni_nombre...`; se admite `V-12345678_nombre`. */
const extractDni = (fileName: string): string | null => {
  const baseName = fileName.replace(/\.[^/.]+$/, "").trim();
  const match = baseName.match(/^([A-Za-z]?[-\s]?\d{5,12})(?=[_\-\s]|$)/);

  return match ? match[1].trim() : null;
};

const normalizeDni = (dni: string) =>
  dni.replace(/[^0-9a-z]/gi, "").toUpperCase();

const isPdf = (file: File) =>
  file.type === "application/pdf" || /\.pdf$/i.test(file.name);

export const BulkCreateCertificateForm = ({
  onClose,
  onRunningChange,
}: BulkCreateCertificateFormProps) => {
  const params = useParams();
  const companySlug = params.company as string;
  const queryClient = useQueryClient();

  const { data: courses, isLoading: loadingCourses } =
    useGetSMSCoursesList(companySlug);
  const { data: employees, isLoading: loadingEmployees } =
    useGetEmployeesList(companySlug);
  const { mutateAsync: bulkCreate, isPending: isUploading } =
    useBulkCreateSMSCertificates();

  const [courseId, setCourseId] = useState("");
  const [completionDate, setCompletionDate] = useState(
    toCalendarPayload(companyNow()) ?? "",
  );
  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const [phase, setPhase] = useState<CertificateImportPhase>("editing");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [importId, setImportId] = useState<string | null>(null);
  const [initialImport, setInitialImport] =
    useState<SMSCertificateImport | null>(null);
  const finishedNotified = useRef(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: importStatus } = useGetCertificateImportStatus(
    companySlug,
    importId,
    phase === "processing",
  );

  const currentImport = importStatus ?? initialImport;

  // El estado del backend manda: en cuanto la importación termina, la UI pasa
  // a la vista de balance sin esperar a un setState dentro de un efecto.
  // `initialImport` ya trae el estado final cuando el backend procesó el lote
  // en la misma petición, así que no dependemos del primer sondeo.
  const currentStatus = (importStatus ?? initialImport)?.status;

  const effectivePhase: CertificateImportPhase =
    phase === "processing" &&
    (currentStatus === "completed" || currentStatus === "failed")
      ? "done"
      : phase;

  const employeeLookup = useMemo(() => {
    const byNormalized = new Map<string, any>();
    const byDigits = new Map<string, any>();
    // Si dos DNIs distintos comparten los mismos dígitos (V-123 y E-123), el
    // atajo por dígitos no puede decidir: se marca ambiguo y no se usa. El
    // backend aplica la misma regla.
    const ambiguousDigits = new Set<string>();

    for (const employee of employees ?? []) {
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
      queryClient.invalidateQueries({ queryKey: ["sms-certificates"] });
      queryClient.invalidateQueries({
        queryKey: ["course-uploaded-certificates"],
      });
      queryClient.invalidateQueries({
        queryKey: ["employee-training-profile"],
      });

      if (currentImport.status === "failed") {
        toast.error("La importación falló", {
          description:
            currentImport.error ??
            "No se pudo completar el lote de certificados.",
        });
      } else if (currentImport.imported > 0) {
        toast.success("Lote procesado", {
          description: `${currentImport.imported} de ${currentImport.total} certificados fueron asignados.`,
        });
      } else {
        toast.warning("No se asignó ningún certificado", {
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

      if (!isPdf(file)) {
        rejected.push(`${file.name} (solo se aceptan PDF)`);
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
        id: buildId(),
        file,
        dni: extractDni(file.name),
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

    if (!courseId) {
      toast.error("Seleccione un curso", {
        description:
          "Todos los certificados del lote quedarán asociados a ese curso.",
      });
      return;
    }

    if (!completionDate) {
      toast.error("Seleccione la fecha de carga");
      return;
    }

    if (files.length === 0) {
      toast.error("Agregue al menos un PDF");
      return;
    }

    if (matchedCount === 0) {
      toast.error("Ningún archivo coincide con un empleado", {
        description:
          "Los nombres deben empezar con el DNI del empleado: dni_nombre.pdf",
      });
      return;
    }

    const formData = new FormData();
    formData.append("course_id", courseId);
    formData.append("completion_date", completionDate);
    formData.append("documents_count", String(files.length));
    files.forEach((item) => formData.append("documents[]", item.file));

    setPhase("uploading");
    setUploadProgress(0);
    finishedNotified.current = false;

    try {
      const started = await bulkCreate({
        company: companySlug,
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
      // useBulkCreateSMSCertificates ya muestra el aviso de error.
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
          courseName={currentImport?.course_name}
          completionDate={currentImport?.completion_date}
          error={currentImport?.error}
          importFailed={currentImport?.status === "failed"}
          results={results}
        />

        <FormDialogFooter className="-mx-4 sm:-mx-6">
          {effectivePhase === "done" ? (
            <>
              <DialogButton tone="secondary" onClick={resetForAnotherBatch}>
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
      <PanelSection icon={GraduationCap} title="Datos del lote" compact>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <PanelStaticLabel>Curso / Capacitación *</PanelStaticLabel>
            <CourseCombobox
              value={courseId}
              onChange={setCourseId}
              courses={courses}
              loading={loadingCourses}
              placeholder="Seleccione el curso"
            />
          </div>

          <div className="space-y-1.5">
            <PanelStaticLabel>Fecha de carga *</PanelStaticLabel>
            <DateField
              id="bulk-completion-date"
              value={completionDate}
              onChange={setCompletionDate}
              clearable={false}
            />
          </div>
        </div>
      </PanelSection>

      <PanelSection
        icon={UploadCloud}
        title="Archivos PDF"
        hint={`Máx. ${MAX_FILES} archivos · 10 MB por archivo · nombre: cédula_nombre.pdf`}
        compact
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Archivos seleccionados</span>
            <span className="font-medium tabular-nums">
              {files.length}/{MAX_FILES}
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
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
            <UploadCloud
              className={cn(
                "mx-auto mb-2 size-7 transition-colors",
                isDragging ? "text-primary" : "text-muted-foreground",
              )}
            />
            <p className="text-sm font-medium text-foreground">
              {isDragging
                ? "Suelte los PDF aquí"
                : "Arrastre los certificados o haga clic para seleccionarlos"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Solo PDF · hasta {MAX_FILES} archivos · 90 MB en total
            </p>
            <p className="mt-1 text-xs font-medium text-primary">
              El nombre debe empezar con la cédula: 12345678_nombre.pdf
            </p>
          </div>

          {files.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
              <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-3.5 py-2">
                <div className="flex items-center gap-3 text-xs tabular-nums">
                  <span className="flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                    <UserCheck className="size-3.5" />
                    {matchedCount} con empleado
                  </span>
                  <span className="flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400">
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
                  className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <Trash2 className="size-3.5" />
                  Quitar todos
                </button>
              </div>

              <ScrollArea className="h-52">
                <div className="divide-y divide-border/60">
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
                              : " · No se encontró el empleado"}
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

          <div className="rounded-lg border border-blue-200/70 bg-blue-50/50 p-3 text-xs text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200">
            <p className="flex items-center gap-1.5 font-semibold">
              <FileCheck2 className="size-3.5 shrink-0" />
              Cada PDF se asigna por la cédula al inicio del nombre
            </p>
            <p className="mt-1 opacity-85">
              Ejemplo:{" "}
              <span className="font-mono">27506361_juan_perez.pdf</span>. El
              curso y la fecha se aplican a todo el lote. Al finalizar verá el
              balance de importados y fallidos.
            </p>
          </div>
        </div>
      </PanelSection>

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
          disabled={
            loadingCourses ||
            loadingEmployees ||
            files.length === 0 ||
            !courseId
          }
          className="min-w-44"
        >
          {`Cargar ${files.length || ""} certificado${files.length === 1 ? "" : "s"}`}
        </DialogButton>
      </FormDialogFooter>
    </form>
  );
};
