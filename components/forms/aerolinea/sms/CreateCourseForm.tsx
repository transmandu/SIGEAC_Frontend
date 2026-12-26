"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import {
  CalendarClock,
  Check,
  ChevronDown,
  FileText,
  GraduationCap,
  Save,
  Users,
  X,
} from "lucide-react";

import { zodResolver } from "@/lib/zod-resolver";
import { toCalendarPayload } from "@/lib/date";
import { cn } from "@/lib/utils";
import { Course } from "@/types";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  useCreateCourse,
  useUpdateCourse,
} from "@/actions/general/cursos/actions";
import { useGetSmsTrainingGroups } from "@/hooks/curso/useGetSmsTrainingGroups";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DateField } from "@/components/misc/DateField";
import { TimeField } from "@/components/misc/TimeField";
import { DialogButton } from "@/components/misc/DialogButton";
import { FormDialogFooter } from "@/components/dialogs/shared/FormDialogContent";
import {
  PanelFieldLabel,
  PanelSection,
} from "@/components/forms/PanelSection";
import {
  fieldClass,
  selectTriggerClass,
  textareaClass,
  triggerButtonClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import FolderSelect from "@/components/library/FolderSelect";

const COURSE_HOURS_BY_TYPE: Record<"RECURRENTE" | "INICIAL", number[]> = {
  INICIAL: [40, 16, 8],
  RECURRENTE: [20, 8, 4],
};

const FormSchema = z
  .object({
    description: z.string().trim().min(1, "La descripción es obligatoria."),
    course_type: z.string().min(1, "Seleccione el tipo de curso."),
    instructor: z.string().optional(),
    hours: z.coerce
      .number({ error: "Seleccione las horas del curso." })
      .int()
      .min(1, { message: "Seleccione las horas del curso." }),
    end_date: z.string().min(1, "Seleccione la fecha de finalización."),
    start_date: z.string().min(1, "Seleccione la fecha de inicio."),
    end_time: z.string().min(1, "Seleccione la hora de finalización."),
    start_time: z.string().min(1, "Seleccione la hora de inicio."),
    training_group_ids: z.array(z.number()).optional().default([]),
    document: z
      .instanceof(File)
      .refine((file) => file.size <= 10 * 1024 * 1024, "Máximo 10 MB.")
      .refine(
        (file) => file.type === "application/pdf",
        "Solo se permiten archivos PDF.",
      )
      .optional(),
    library_folder_paths: z.array(z.string()).optional().default([]),
  })
  .refine(
    (data) =>
      (
        COURSE_HOURS_BY_TYPE[
          data.course_type as keyof typeof COURSE_HOURS_BY_TYPE
        ] ?? []
      ).includes(data.hours),
    {
      message: "Seleccione una duración válida para el tipo de curso.",
      path: ["hours"],
    },
  )
  .refine((data) => data.end_date >= data.start_date, {
    message:
      "La fecha de finalización debe ser igual o posterior a la fecha de inicio.",
    path: ["end_date"],
  });

type FormSchemaType = z.infer<typeof FormSchema>;

interface FormProps {
  onClose: (open: boolean) => void;
  initialData?: Course;
  isEditing?: boolean;
  selectedDate?: string;
}

export function CreateCourseForm({
  onClose,
  isEditing,
  initialData,
  selectedDate,
}: FormProps) {
  const { selectedCompany, selectedStation } = useCompanyStore();
  const { createCourse } = useCreateCourse();
  const { updateCourse } = useUpdateCourse();
  const [groupsOpen, setGroupsOpen] = useState(false);

  const form = useForm<FormSchemaType>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      course_type: initialData?.course_type || "",
      description: initialData?.description ?? "",
      instructor: initialData?.instructor ?? "",
      hours: initialData?.hours,
      start_date: initialData?.start_date
        ? (toCalendarPayload(initialData.start_date) ?? "")
        : selectedDate
          ? selectedDate.slice(0, 10)
          : "",
      end_date: initialData?.end_date
        ? (toCalendarPayload(initialData.end_date) ?? "")
        : "",
      start_time: initialData
        ? initialData.start_time
        : selectedDate
          ? selectedDate.split(" ")[1] ?? ""
          : "",
      end_time: initialData
        ? initialData.end_time
        : selectedDate
          ? selectedDate.split(" ")[1] ?? ""
          : "",
      training_group_ids: [],
      library_folder_paths: initialData?.library_folder_paths ?? [],
    },
  });

  const selectedCourseType = useWatch({
    control: form.control,
    name: "course_type",
  });

  const selectedHours = useWatch({
    control: form.control,
    name: "hours",
  });

  const selectedStartDate = useWatch({
    control: form.control,
    name: "start_date",
  });

  const hourOptions = selectedCourseType
    ? (COURSE_HOURS_BY_TYPE[
        selectedCourseType as keyof typeof COURSE_HOURS_BY_TYPE
      ] ?? [])
    : [];

  const { data: trainingGroups, isLoading: isLoadingTrainingGroups } =
    useGetSmsTrainingGroups(selectedCompany?.slug);

  const selectedTrainingGroupIds =
    useWatch({
      control: form.control,
      name: "training_group_ids",
    }) ?? [];

  const selectedTrainingGroups =
    trainingGroups?.filter((group) =>
      selectedTrainingGroupIds.includes(group.id),
    ) ?? [];

  const selectedDocument = useWatch({
    control: form.control,
    name: "document",
  });

  const pruneIncompatibleGroups = (
    nextType: string,
    nextHours: number | undefined,
  ) => {
    if (!trainingGroups || !nextHours) return;
    const currentIds = form.getValues("training_group_ids") ?? [];
    if (currentIds.length === 0) return;

    const validIds = currentIds.filter((id) => {
      const group = trainingGroups.find((g) => g.id === id);
      if (!group) return false;
      const required =
        nextType === "RECURRENTE"
          ? (group.recurrent_total_hours ?? 0)
          : (group.initial_total_hours ?? 0);
      return required <= nextHours;
    });

    if (validIds.length !== currentIds.length) {
      form.setValue("training_group_ids", validIds, { shouldDirty: true });
    }
  };

  const toggleTrainingGroup = (groupId: number) => {
    const current = form.getValues("training_group_ids") ?? [];
    form.setValue(
      "training_group_ids",
      current.includes(groupId)
        ? current.filter((id) => id !== groupId)
        : [...current, groupId],
      { shouldDirty: true },
    );
  };

  const isSubmitting = createCourse.isPending || updateCourse.isPending;

  const onSubmit = async (data: FormSchemaType) => {
    const start_date = data.start_date;
    const end_date = data.end_date;

    if (!start_date || !end_date || !selectedCompany?.slug) return;

    try {
      if (initialData && isEditing) {
        await updateCourse.mutateAsync({
          id: initialData.id,
          company: selectedCompany.slug,
          data: {
            description: data.description,
            instructor: data.instructor?.trim() || undefined,
            hours: data.hours,
            start_date,
            end_date,
            start_time: data.start_time,
            end_time: data.end_time,
            course_type: data.course_type,
            document: data.document,
            library_folder_paths: data.library_folder_paths,
          },
        });
      } else {
        await createCourse.mutateAsync({
          company: selectedCompany.slug,
          location_id: selectedStation!,
          course: {
            description: data.description,
            instructor: data.instructor?.trim() || undefined,
            hours: data.hours,
            start_date,
            end_date,
            start_time: data.start_time,
            end_time: data.end_time,
            course_type: data.course_type,
            training_group_ids: data.training_group_ids,
            document: data.document,
            library_folder_paths: data.library_folder_paths,
          },
        });
      }
      onClose(false);
    } catch {
      // El toast de error ya lo muestra la mutación; mantenemos el diálogo abierto.
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-4"
      >
        <PanelSection
          icon={GraduationCap}
          title="Datos del curso"
          compact
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="course_type"
              render={({ field }) => (
                <FormItem data-tour="cursos-create-tipo">
                  <PanelFieldLabel>Tipo de curso *</PanelFieldLabel>
                  <Select
                    value={field.value || undefined}
                    onValueChange={(value) => {
                      field.onChange(value);
                      const currentHours = form.getValues("hours");
                      const allowed =
                        COURSE_HOURS_BY_TYPE[
                          value as keyof typeof COURSE_HOURS_BY_TYPE
                        ] ?? [];

                      if (currentHours && !allowed.includes(currentHours)) {
                        form.setValue("hours", undefined as unknown as number, {
                          shouldValidate: true,
                        });
                        pruneIncompatibleGroups(value, undefined);
                      } else {
                        pruneIncompatibleGroups(value, currentHours);
                      }
                    }}
                  >
                    <FormControl>
                      <SelectTrigger className={selectTriggerClass}>
                        <SelectValue placeholder="Seleccione el tipo" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="INICIAL">Inicial</SelectItem>
                      <SelectItem value="RECURRENTE">Recurrente</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="hours"
              render={({ field }) => (
                <FormItem data-tour="cursos-create-horas">
                  <PanelFieldLabel>Duración *</PanelFieldLabel>
                  <Select
                    value={field.value ? String(field.value) : undefined}
                    onValueChange={(value) => {
                      const numeric = Number(value);
                      field.onChange(numeric);
                      pruneIncompatibleGroups(selectedCourseType, numeric);
                    }}
                    disabled={hourOptions.length === 0}
                  >
                    <FormControl>
                      <SelectTrigger className={selectTriggerClass}>
                        <SelectValue
                          placeholder={
                            selectedCourseType
                              ? "Seleccione las horas"
                              : "Elija primero el tipo"
                          }
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {hourOptions.map((hours) => (
                        <SelectItem key={hours} value={String(hours)}>
                          {hours} horas
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="instructor"
              render={({ field }) => (
                <FormItem
                  className="sm:col-span-2"
                  data-tour="cursos-create-instructor"
                >
                  <PanelFieldLabel>Instructor</PanelFieldLabel>
                  <FormControl>
                    <Input
                      placeholder="Nombre del instructor (opcional)"
                      className={fieldClass}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem
                  className="sm:col-span-2"
                  data-tour="cursos-create-descripcion"
                >
                  <PanelFieldLabel>Descripción *</PanelFieldLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder="Describa el objetivo o contenido del curso"
                      className={textareaClass}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </PanelSection>

        <PanelSection
          icon={CalendarClock}
          title="Programación"
          compact
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="start_date"
              render={({ field }) => (
                <FormItem data-tour="cursos-create-fechas">
                  <PanelFieldLabel>Fecha de inicio *</PanelFieldLabel>
                  <FormControl>
                    <DateField
                      value={field.value}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="start_time"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Hora de inicio *</PanelFieldLabel>
                  <FormControl>
                    <TimeField
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="end_date"
              render={({ field }) => (
                <FormItem data-tour="cursos-create-fin">
                  <PanelFieldLabel>Fecha de finalización *</PanelFieldLabel>
                  <FormControl>
                    <DateField
                      value={field.value}
                      onChange={field.onChange}
                      min={selectedStartDate || undefined}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="end_time"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Hora de finalización *</PanelFieldLabel>
                  <FormControl>
                    <TimeField
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </PanelSection>

        {!isEditing && (
          <PanelSection
            icon={Users}
            title="Inscripción por grupos"
            hint="Opcional"
            compact
          >
            <FormField
              control={form.control}
              name="training_group_ids"
              render={({ field }) => (
                <FormItem data-tour="cursos-create-grupos">
                  <PanelFieldLabel preventClick>
                    Grupos de capacitación
                  </PanelFieldLabel>
                  <Popover
                    modal
                    open={groupsOpen}
                    onOpenChange={setGroupsOpen}
                  >
                    <PopoverTrigger asChild>
                      <FormControl>
                        <button
                          type="button"
                          role="combobox"
                          aria-controls="course-training-groups-list"
                          aria-expanded={groupsOpen}
                          disabled={isLoadingTrainingGroups}
                          className={cn(
                            triggerButtonClass,
                            "inline-flex w-full items-center justify-between gap-2 text-left",
                            selectedTrainingGroups.length === 0 &&
                              "text-muted-foreground",
                          )}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {selectedTrainingGroups.length > 0
                              ? `${selectedTrainingGroups.length} ${
                                  selectedTrainingGroups.length === 1
                                    ? "grupo seleccionado"
                                    : "grupos seleccionados"
                                }`
                              : isLoadingTrainingGroups
                                ? "Cargando grupos…"
                                : "Seleccione grupos"}
                          </span>
                          <ChevronDown
                            className={cn(
                              "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                              groupsOpen && "rotate-180 text-primary",
                            )}
                          />
                        </button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent
                      align="center"
                      collisionPadding={12}
                      className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 p-0 shadow-lg dark:border-slate-700/60"
                    >
                      <Command>
                        <CommandInput placeholder="Buscar grupo…" />
                        <CommandList id="course-training-groups-list">
                          <CommandEmpty>
                            No hay grupos de capacitación disponibles.
                          </CommandEmpty>
                          <CommandGroup>
                            {trainingGroups?.map((group) => {
                              const isSelected = (field.value ?? []).includes(
                                group.id,
                              );
                              const requiredHours =
                                selectedCourseType === "RECURRENTE"
                                  ? (group.recurrent_total_hours ?? 0)
                                  : (group.initial_total_hours ?? 0);
                              const exceedsCourse =
                                !!selectedHours &&
                                requiredHours > Number(selectedHours);

                              return (
                                <CommandItem
                                  key={group.id}
                                  value={group.name}
                                  disabled={
                                    !group.pattern ||
                                    !group.active_employees_count ||
                                    exceedsCourse
                                  }
                                  onSelect={() => toggleTrainingGroup(group.id)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4 shrink-0",
                                      isSelected ? "opacity-100" : "opacity-0",
                                    )}
                                  />
                                  <div className="flex min-w-0 flex-col">
                                    <span className="truncate font-medium">
                                      {group.name}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      {group.pattern?.name ?? "Sin patrón"} ·{" "}
                                      {requiredHours} h requeridas ·{" "}
                                      {group.active_employees_count} empleado(s)
                                      {exceedsCourse
                                        ? " · supera las horas del curso"
                                        : ""}
                                    </span>
                                  </div>
                                </CommandItem>
                              );
                            })}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  {selectedTrainingGroups.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedTrainingGroups.map((group) => (
                        <span
                          key={group.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-muted/50 py-1 pr-1.5 pl-2 text-xs font-medium text-foreground"
                        >
                          <Users className="size-3 shrink-0 text-muted-foreground" />
                          <span>
                            {group.name}{" "}
                            <span className="text-muted-foreground tabular-nums">
                              ({group.active_employees_count})
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleTrainingGroup(group.id)}
                            aria-label={`Quitar ${group.name}`}
                            className="inline-flex size-4 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          >
                            <X className="size-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground">
                    Se inscribirán automáticamente los empleados activos de los
                    cargos incluidos en los grupos seleccionados. Los duplicados
                    se descartan.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
          </PanelSection>
        )}

        <PanelSection
          icon={FileText}
          title="Documento asociado"
          hint="Opcional · PDF hasta 10 MB"
          compact
        >
          <div
            className="flex flex-col gap-4"
            data-tour="cursos-create-document"
          >
            <FormField
              control={form.control}
              name="document"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Documento PDF</PanelFieldLabel>
                  <FormControl>
                    <Input
                      type="file"
                      accept="application/pdf"
                      className={cn(fieldClass, "pt-2")}
                      onChange={(e) => field.onChange(e.target.files?.[0])}
                    />
                  </FormControl>
                  {field.value && (
                    <p className="text-xs font-medium text-foreground">
                      Archivo seleccionado: {(field.value as File).name}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Se guardará en la biblioteca digital con el tipo de curso,
                    su duración y la fecha de inicio.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedDocument && (
              <FormField
                control={form.control}
                name="library_folder_paths"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel preventClick>
                      Carpetas en Biblioteca Digital
                    </PanelFieldLabel>
                    <FolderSelect
                      company={selectedCompany?.slug}
                      value={field.value ?? []}
                      onChange={(paths) => field.onChange(paths)}
                    />
                    <p className="text-xs text-muted-foreground">
                      El documento guardado también estará disponible en la
                      biblioteca dentro de estas carpetas.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </div>
        </PanelSection>

        <FormDialogFooter className="-mx-4 sm:-mx-6">
          <DialogButton
            tone="cancel"
            disabled={isSubmitting}
            onClick={() => onClose(false)}
          >
            Cancelar
          </DialogButton>
          <DialogButton
            type="submit"
            tone="primary"
            icon={
              isEditing ? (
                <Save className="h-4 w-4" />
              ) : (
                <GraduationCap className="h-4 w-4" />
              )
            }
            busy={isSubmitting}
            className="min-w-35"
            data-tour="cursos-create-submit"
          >
            {isEditing ? "Guardar cambios" : "Crear curso"}
          </DialogButton>
        </FormDialogFooter>
      </form>
    </Form>
  );
}
