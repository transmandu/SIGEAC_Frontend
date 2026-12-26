"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Download,
  FileArchive,
  FileText,
  Search,
  SearchX,
  Users,
  X,
} from "lucide-react";

import {
  downloadCourseCertificatesBatch,
  downloadUploadedCourseCertificates,
} from "@/actions/general/cursos/certificates";
import {
  FormDialogContent,
  FormDialogFooter,
} from "@/components/dialogs/shared/FormDialogContent";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { DialogButton } from "@/components/misc/DialogButton";
import { EmptyState } from "@/components/misc/EmptyState";
import {
  SegmentedTabs,
  SegmentedTabsContent,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetCourseUploadedCertificates } from "@/hooks/curso/useGetCourseUploadedCertificates";
import { useResettingState } from "@/hooks/useResettingState";
import { fullName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import { Course } from "@/types";

interface EmployeeOption {
  dni: string;
  first_name: string;
  last_name: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course: Course;
  company: string;
  employees: EmployeeOption[];
  focusDni?: string | null;
}

type TabValue = "generated" | "uploaded";

export function DownloadCourseCertificatesDialog({
  open,
  onOpenChange,
  course,
  company,
  employees,
  focusDni,
}: Props) {
  const [tab, setTab] = useState<TabValue>("generated");
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<"all" | "selected" | null>(null);

  const visibleEmployees = useMemo(
    () =>
      focusDni
        ? employees.filter((employee) => employee.dni === focusDni)
        : employees,
    [employees, focusDni],
  );

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return visibleEmployees;
    return visibleEmployees.filter(
      (employee) =>
        fullName(employee).toLowerCase().includes(q) ||
        employee.dni.toLowerCase().includes(q),
    );
  }, [visibleEmployees, search]);

  const allDnis = useMemo(
    () => visibleEmployees.map((employee) => employee.dni),
    [visibleEmployees],
  );

  const [selected, setSelected] = useResettingState<string[]>(
    () => (open ? allDnis : []),
    [open, allDnis],
  );

  const uploadedQuery = useGetCourseUploadedCertificates(
    company,
    course.id,
    open && tab === "uploaded",
  );

  const uploadedCertificates = useMemo(
    () => uploadedQuery.data ?? [],
    [uploadedQuery.data],
  );
  const visibleUploadedCertificates = useMemo(
    () =>
      focusDni
        ? uploadedCertificates.filter(
            (certificate) => certificate.employee_dni === focusDni,
          )
        : uploadedCertificates,
    [uploadedCertificates, focusDni],
  );
  const filteredUploadedCertificates = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return visibleUploadedCertificates;
    return visibleUploadedCertificates.filter((certificate) => {
      const name = certificate.employee
        ? fullName(certificate.employee).toLowerCase()
        : "";
      return (
        name.includes(q) ||
        certificate.employee_dni.toLowerCase().includes(q) ||
        certificate.document.toLowerCase().includes(q)
      );
    });
  }, [visibleUploadedCertificates, search]);

  const uploadedIds = useMemo(
    () => visibleUploadedCertificates.map((certificate) => certificate.id),
    [visibleUploadedCertificates],
  );

  const [selectedUploaded, setSelectedUploaded] = useResettingState<number[]>(
    () => (open && tab === "uploaded" ? uploadedIds : []),
    [open, tab, uploadedIds],
  );

  const allSelected = allDnis.length > 0 && selected.length === allDnis.length;
  const allUploadedSelected =
    uploadedIds.length > 0 && selectedUploaded.length === uploadedIds.length;

  const toggleAll = (checked: boolean) => {
    if (tab === "generated") {
      setSelected(checked ? allDnis : []);
    } else {
      setSelectedUploaded(checked ? uploadedIds : []);
    }
  };

  const toggleEmployee = (dni: string, checked: boolean) => {
    setSelected((current) =>
      checked
        ? Array.from(new Set([...current, dni]))
        : current.filter((item) => item !== dni),
    );
  };

  const toggleUploaded = (id: number, checked: boolean) => {
    setSelectedUploaded((current) =>
      checked
        ? Array.from(new Set([...current, id]))
        : current.filter((item) => item !== id),
    );
  };

  const download = async (mode: "all" | "selected") => {
    setPending(mode);

    try {
      if (tab === "generated") {
        await downloadCourseCertificatesBatch({
          company,
          courseId: course.id,
          dnis: mode === "all" ? undefined : selected,
        });
      } else {
        await downloadUploadedCourseCertificates({
          company,
          courseId: course.id,
          certificateIds: mode === "all" ? uploadedIds : selectedUploaded,
        });
      }
    } finally {
      setPending(null);
    }
  };

  const totalSelected =
    tab === "generated" ? selected.length : selectedUploaded.length;
  const totalAvailable =
    tab === "generated" ? allDnis.length : uploadedIds.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={FileArchive}
        title="Certificados del curso"
        description="Descargue el certificado generado con la plantilla o el certificado cargado asociado a cada empleado."
        className="sm:max-w-2xl"
      >
        <SegmentedTabs
          value={tab}
          onValueChange={(value) => {
            setTab(value as TabValue);
            setSearch("");
          }}
        >
          <SegmentedTabsList>
            <SegmentedTabsTrigger value="generated" className="gap-1.5">
              <FileText className="size-4" />
              Generados
            </SegmentedTabsTrigger>
            <SegmentedTabsTrigger value="uploaded" className="gap-1.5">
              <FileArchive className="size-4" />
              Cargados
            </SegmentedTabsTrigger>
          </SegmentedTabsList>

          {!focusDni && (
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por empleado o cédula…"
                className={cn(fieldClass, "h-9 pr-8 pl-9 text-sm")}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )}

          <SegmentedTabsContent value="generated" className="mt-3 space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-muted/20 px-3.5 py-2.5 dark:border-slate-700/60">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {course.name}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {visibleEmployees.length}{" "}
                  {visibleEmployees.length === 1
                    ? "empleado inscrito"
                    : "empleados inscritos"}
                </p>
              </div>
              <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium text-foreground select-none">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={(checked) => toggleAll(checked === true)}
                  disabled={allDnis.length === 0}
                />
                Todos
              </label>
            </div>

            <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
              {filteredEmployees.length === 0 ? (
                <EmptyState
                  icon={search ? SearchX : Users}
                  title={search ? "Sin coincidencias" : "Sin participantes"}
                  description={
                    search
                      ? "No se encontraron empleados con ese criterio."
                      : "El curso no tiene empleados inscritos."
                  }
                  className="px-6 py-10"
                />
              ) : (
                <div className="divide-y divide-border/60">
                  {filteredEmployees.map((employee) => {
                    const checked = selected.includes(employee.dni);

                    return (
                      <label
                        key={employee.dni}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-muted/40",
                          checked && "bg-primary/3",
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(value) =>
                            toggleEmployee(employee.dni, value === true)
                          }
                        />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                          {fullName(employee)}
                        </span>
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {employee.dni}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </SegmentedTabsContent>

          <SegmentedTabsContent value="uploaded" className="mt-3 space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-muted/20 px-3.5 py-2.5 dark:border-slate-700/60">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Certificados cargados
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {uploadedIds.length}{" "}
                  {uploadedIds.length === 1
                    ? "archivo asociado al curso"
                    : "archivos asociados al curso"}
                </p>
              </div>
              <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium text-foreground select-none">
                <Checkbox
                  checked={allUploadedSelected}
                  onCheckedChange={(checked) => toggleAll(checked === true)}
                  disabled={uploadedIds.length === 0}
                />
                Todos
              </label>
            </div>

            <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
              {uploadedQuery.isLoading ? (
                <div className="space-y-2 p-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full rounded-lg" />
                  ))}
                </div>
              ) : uploadedQuery.isError ? (
                <EmptyState
                  icon={AlertTriangle}
                  tone="error"
                  title="No se pudieron cargar los certificados"
                  description="Ocurrió un problema al consultar los archivos asociados."
                  className="px-6 py-10"
                />
              ) : filteredUploadedCertificates.length === 0 ? (
                <EmptyState
                  icon={search ? SearchX : FileArchive}
                  title={
                    search ? "Sin coincidencias" : "Sin certificados cargados"
                  }
                  description={
                    search
                      ? "No se encontraron archivos con ese criterio."
                      : "Este curso no tiene certificados cargados."
                  }
                  className="px-6 py-10"
                />
              ) : (
                <div className="divide-y divide-border/60">
                  {filteredUploadedCertificates.map((certificate) => {
                    const checked = selectedUploaded.includes(certificate.id);
                    const employee = certificate.employee;

                    return (
                      <label
                        key={certificate.id}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-muted/40",
                          checked && "bg-primary/3",
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(value) =>
                            toggleUploaded(certificate.id, value === true)
                          }
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-foreground">
                            {employee
                              ? fullName(employee)
                              : certificate.employee_dni}
                          </span>
                          <span className="block text-xs tabular-nums text-muted-foreground">
                            {certificate.employee_dni} · Cargado:{" "}
                            {certificate.completion_date}
                          </span>
                        </span>
                        <span className="max-w-40 truncate text-xs text-muted-foreground max-sm:hidden">
                          {certificate.document.split("/").pop()}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </SegmentedTabsContent>
        </SegmentedTabs>

        <FormDialogFooter className="-mx-4 mt-4 max-sm:flex-col max-sm:items-stretch sm:-mx-6">
          <p className="self-center text-xs tabular-nums text-muted-foreground sm:mr-auto">
            {totalSelected} de {totalAvailable}{" "}
            {totalSelected === 1 ? "seleccionado" : "seleccionados"}
          </p>
          <div className="flex items-center gap-2 max-sm:flex-col-reverse max-sm:[&>button]:w-full">
            <DialogButton
              tone="secondary"
              icon={<FileArchive className="size-4" />}
              busy={pending === "all"}
              disabled={pending !== null || totalAvailable === 0}
              onClick={() => download("all")}
            >
              Descargar todos
            </DialogButton>
            <DialogButton
              tone="primary"
              icon={<Download className="size-4" />}
              busy={pending === "selected"}
              disabled={pending !== null || totalSelected === 0}
              onClick={() => download("selected")}
            >
              Descargar seleccionados
            </DialogButton>
          </div>
        </FormDialogFooter>
      </FormDialogContent>
    </Dialog>
  );
}
