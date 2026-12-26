"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Check,
  CheckCheck,
  Plus,
  Save,
  Search,
  SearchX,
  UserRound,
  Users,
  X,
} from "lucide-react";

import { useCreateCourseAttendance } from "@/actions/general/asistencia_curso/actions";
import { FormDialogFooter } from "@/components/dialogs/shared/FormDialogContent";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { DialogButton } from "@/components/misc/DialogButton";
import { EmptyState } from "@/components/misc/EmptyState";
import {
  SegmentedTabs,
  SegmentedTabsContent,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { TagBadge } from "@/components/misc/TagBadge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetCourseEnrollementStatus } from "@/hooks/curso/useGetCourseEnrollementStatus";
import { useGetSmsTrainingGroups } from "@/hooks/curso/useGetSmsTrainingGroups";
import { useResettingState } from "@/hooks/useResettingState";
import { fullName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import { zodResolver } from "@/lib/zod-resolver";
import { useCompanyStore } from "@/stores/CompanyStore";
import { Course, SmsTrainingGroup } from "@/types";

interface FormProps {
  onClose: () => void;
  initialData: Course;
}

interface EmployeeSelection {
  dni: string;
  first_name: string;
  last_name: string;
  job_title: string;
  job_title_id?: number;
  department: string;
  isSelected: boolean;
  wasEnrolled: boolean;
}

const FormSchema = z.object({
  addedEmployees: z.array(
    z.object({
      dni: z.string(),
      first_name: z.string(),
      last_name: z.string(),
    }),
  ),
  removedEmployees: z.array(
    z.object({
      dni: z.string(),
      first_name: z.string(),
      last_name: z.string(),
    }),
  ),
});

type FormSchemaType = z.infer<typeof FormSchema>;

type TabValue = "groups" | "people";

export function AddToCourseForm({ onClose, initialData }: FormProps) {
  const [tab, setTab] = useState<TabValue>("groups");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeGroupIds, setActiveGroupIds] = useState<number[]>([]);
  const { selectedCompany } = useCompanyStore();
  const { createCourseAttendance } = useCreateCourseAttendance();

  const value = {
    course_id: initialData.id.toString(),
    company: selectedCompany!.slug,
  };
  const { data: employeesData, isLoading: isLoadingEnrolledEmployee } =
    useGetCourseEnrollementStatus(value);
  const { data: trainingGroups, isLoading: isLoadingTrainingGroups } =
    useGetSmsTrainingGroups(selectedCompany?.slug);

  const form = useForm<FormSchemaType>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      addedEmployees: [],
      removedEmployees: [],
    },
  });

  // Quién se agrega y quién se quita respecto de lo que ya estaba guardado.
  const toAttendanceLists = (selections: EmployeeSelection[]) => {
    const added = selections.filter((e) => e.isSelected && !e.wasEnrolled);
    const removed = selections.filter((e) => !e.isSelected && e.wasEnrolled);

    return {
      addedEmployees: added.map((e) => ({
        dni: e.dni,
        first_name: e.first_name,
        last_name: e.last_name,
      })),
      removedEmployees: removed.map((e) => ({
        dni: e.dni,
        first_name: e.first_name,
        last_name: e.last_name,
      })),
    };
  };

  const [employeeSelections, setEmployeeSelections] = useResettingState<
    EmployeeSelection[]
  >(() => {
    if (!employeesData) return [];

    const enrolled = employeesData.enrolled ?? [];
    const notEnrolled = employeesData.not_enrolled ?? [];
    const enrolledDni = new Set(enrolled.map((e) => e.dni));

    const toSelection = (employee: {
      dni: string;
      first_name: string;
      last_name: string;
      job_title?: { id?: string | number; name: string } | null;
      job_title_id?: number | null;
      department?: { name: string } | null;
    }): EmployeeSelection => {
      const wasEnrolled = enrolledDni.has(employee.dni);
      const jobTitleId =
        employee.job_title_id ??
        (employee.job_title?.id !== undefined
          ? Number(employee.job_title.id)
          : undefined);

      return {
        dni: employee.dni,
        first_name: employee.first_name,
        last_name: employee.last_name,
        job_title: employee.job_title?.name ?? "",
        job_title_id: jobTitleId,
        department: employee.department?.name ?? "",
        isSelected: wasEnrolled,
        wasEnrolled,
      };
    };

    return [...enrolled, ...notEnrolled].map(toSelection);
  }, [employeesData]);

  const toggleEmployeeSelection = (dni: string) => {
    setEmployeeSelections((prev) =>
      prev.map((emp) =>
        emp.dni === dni ? { ...emp, isSelected: !emp.isSelected } : emp,
      ),
    );
  };

  const toggleAllEmployees = () => {
    const allSelectedNow = employeeSelections.every((emp) => emp.isSelected);
    setEmployeeSelections((prev) =>
      prev.map((emp) => ({ ...emp, isSelected: !allSelectedNow })),
    );
  };

  const employeesInGroup = (group: SmsTrainingGroup) => {
    const jobTitleIds = new Set(
      group.job_titles.map((jobTitle) => jobTitle.id),
    );
    return employeeSelections.filter(
      (employee) =>
        employee.job_title_id !== undefined &&
        jobTitleIds.has(employee.job_title_id),
    );
  };

  const applyTrainingGroup = (group: SmsTrainingGroup) => {
    const jobTitleIds = new Set(
      group.job_titles.map((jobTitle) => jobTitle.id),
    );

    setActiveGroupIds((current) =>
      current.includes(group.id) ? current : [...current, group.id],
    );

    setEmployeeSelections((current) =>
      current.map((employee) =>
        employee.job_title_id !== undefined &&
        jobTitleIds.has(employee.job_title_id)
          ? { ...employee, isSelected: true }
          : employee,
      ),
    );
  };

  const filteredEmployees = employeeSelections.filter((employee) => {
    const searchLower = searchQuery.trim().toLowerCase();
    if (!searchLower) return true;
    return (
      employee.first_name.toLowerCase().includes(searchLower) ||
      employee.last_name.toLowerCase().includes(searchLower) ||
      employee.dni.toLowerCase().includes(searchLower) ||
      employee.job_title.toLowerCase().includes(searchLower) ||
      employee.department.toLowerCase().includes(searchLower)
    );
  });

  const selectedCount = employeeSelections.filter((e) => e.isSelected).length;
  const allSelected =
    employeeSelections.length > 0 &&
    employeeSelections.every((e) => e.isSelected);

  const onSubmit = async () => {
    const { addedEmployees, removedEmployees } =
      toAttendanceLists(employeeSelections);
    try {
      await createCourseAttendance.mutateAsync({
        company: selectedCompany!.slug,
        course_id: initialData?.id.toString(),
        employees_list: {
          addedEmployees,
          removedEmployees,
          training_group_ids: activeGroupIds,
        },
      });
      onClose();
    } catch {
      // El error se notifica en la mutación.
    }
  };

  if (isLoadingEnrolledEmployee) {
    return (
      <div className="space-y-3 py-2">
        <Skeleton className="h-9 w-56 rounded-lg" />
        <div className="grid gap-2.5 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <SegmentedTabs
        value={tab}
        onValueChange={(val) => setTab(val as TabValue)}
        className="w-full"
      >
        <SegmentedTabsList>
          <SegmentedTabsTrigger value="groups" className="gap-1.5">
            <Users className="size-4" />
            Grupos
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value="people" className="gap-1.5">
            <UserRound className="size-4" />
            Personas
            {selectedCount > 0 && (
              <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary/15 px-1 text-[10px] font-semibold tabular-nums text-primary">
                {selectedCount}
              </span>
            )}
          </SegmentedTabsTrigger>
        </SegmentedTabsList>

        <SegmentedTabsContent value="groups" className="mt-4 space-y-3">
          {isLoadingTrainingGroups ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-28 rounded-xl" />
              ))}
            </div>
          ) : (trainingGroups?.length ?? 0) === 0 ? (
            <EmptyState
              icon={Users}
              title="Sin grupos de capacitación"
              description="No hay grupos configurados en esta empresa. Puede seleccionar empleados desde la pestaña Personas."
              className="rounded-xl border border-slate-200 px-6 py-10 dark:border-slate-700/60"
            />
          ) : (
            <div className="grid max-h-80 gap-2.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
              {trainingGroups?.map((group) => {
                const groupEmployees = employeesInGroup(group);
                const selectedInGroup = groupEmployees.filter(
                  (employee) => employee.isSelected,
                ).length;
                const isComplete =
                  groupEmployees.length > 0 &&
                  selectedInGroup === groupEmployees.length;

                return (
                  <div
                    key={group.id}
                    className={cn(
                      "flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 transition-colors dark:border-slate-700/60 dark:bg-slate-900/60",
                      isComplete &&
                        "border-primary/40 bg-primary/5 dark:border-primary/40 dark:bg-primary/10",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {group.name}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {group.job_titles
                            .map((jobTitle) => jobTitle.name)
                            .join(", ") || "Sin cargos asociados"}
                        </p>
                      </div>
                      <TagBadge tone="slate" className="shrink-0 tabular-nums">
                        {groupEmployees.length}
                      </TagBadge>
                    </div>

                    <button
                      type="button"
                      disabled={groupEmployees.length === 0}
                      onClick={() => applyTrainingGroup(group)}
                      className={cn(
                        "mt-3 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50",
                        isComplete
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-slate-300/80 bg-background text-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary dark:border-slate-700",
                      )}
                    >
                      {groupEmployees.length === 0 ? (
                        "Sin empleados activos"
                      ) : isComplete ? (
                        <>
                          <Check className="size-3.5" />
                          Grupo agregado
                        </>
                      ) : (
                        <>
                          <Plus className="size-3.5" />
                          Agregar {groupEmployees.length}{" "}
                          {groupEmployees.length === 1
                            ? "empleado"
                            : "empleados"}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Los grupos agregan a todos los empleados activos de sus cargos.
            Luego puede ajustar personas individualmente en la pestaña Personas.
          </p>
        </SegmentedTabsContent>

        <SegmentedTabsContent value="people" className="mt-4 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, cédula, cargo o departamento…"
                className={cn(fieldClass, "pr-8 pl-9")}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={toggleAllEmployees}
              disabled={employeeSelections.length === 0}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-400/60 bg-background/70 px-3 text-xs font-medium text-foreground shadow-xs transition-colors hover:border-blue-400/40 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50 dark:border-slate-600/60"
            >
              {allSelected ? (
                <>
                  <X className="size-3.5 text-muted-foreground" />
                  Deseleccionar todos
                </>
              ) : (
                <>
                  <CheckCheck className="size-3.5 text-primary" />
                  Seleccionar todos
                </>
              )}
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
            {filteredEmployees.length === 0 ? (
              <EmptyState
                icon={searchQuery ? SearchX : Users}
                title={
                  searchQuery ? "Sin coincidencias" : "No hay empleados activos"
                }
                description={
                  searchQuery
                    ? "No se encontraron empleados con ese criterio."
                    : "No hay empleados disponibles para inscribir."
                }
                className="px-6 py-10"
              />
            ) : (
              <div className="divide-y divide-border/60">
                {filteredEmployees.map((employee) => (
                  <button
                    type="button"
                    key={employee.dni}
                    onClick={() => toggleEmployeeSelection(employee.dni)}
                    className={cn(
                      "flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/40",
                      employee.isSelected && "bg-primary/3",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border transition-colors",
                        employee.isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-slate-300 dark:border-slate-600",
                      )}
                    >
                      {employee.isSelected && <Check className="size-3" />}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-foreground">
                          {fullName(employee)}
                        </span>
                        {employee.wasEnrolled && (
                          <TagBadge tone="slate">Inscrito</TagBadge>
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground tabular-nums">
                        {employee.dni} · {employee.job_title || "Sin cargo"}
                        {employee.department ? ` · ${employee.department}` : ""}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </SegmentedTabsContent>
      </SegmentedTabs>

      <FormDialogFooter className="-mx-4 max-sm:flex-col max-sm:items-stretch sm:-mx-6">
        <p className="self-center text-xs tabular-nums text-muted-foreground sm:mr-auto">
          {selectedCount}{" "}
          {selectedCount === 1
            ? "persona seleccionada"
            : "personas seleccionadas"}
        </p>
        <div className="flex items-center gap-2 max-sm:flex-col-reverse max-sm:[&>button]:w-full">
          <DialogButton
            tone="cancel"
            disabled={createCourseAttendance.isPending}
            onClick={onClose}
          >
            Cancelar
          </DialogButton>
          <DialogButton
            type="submit"
            tone="primary"
            icon={<Save className="size-4" />}
            busy={createCourseAttendance.isPending}
            className="min-w-35"
          >
            Guardar cambios
          </DialogButton>
        </div>
      </FormDialogFooter>
    </form>
  );
}
