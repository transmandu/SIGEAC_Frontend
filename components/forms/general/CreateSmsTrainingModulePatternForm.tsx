"use client";

import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import {
  BookOpen,
  Check,
  ChevronDown,
  Layers,
  ListPlus,
  Plus,
  Save,
  Trash2,
} from "lucide-react";

import {
  useCreateSmsTrainingModulePattern,
  useUpdateSmsTrainingModulePattern,
} from "@/actions/general/cursos/training-modules";
import { FormDialogFooter } from "@/components/dialogs/shared/FormDialogContent";
import { PanelFieldLabel, PanelSection } from "@/components/forms/PanelSection";
import {
  fieldClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { DialogButton } from "@/components/misc/DialogButton";
import { EmptyState } from "@/components/misc/EmptyState";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useGetSmsTrainingModules } from "@/hooks/curso/useGetSmsTrainingModules";
import { cn } from "@/lib/utils";
import { zodResolver } from "@/lib/zod-resolver";
import { useCompanyStore } from "@/stores/CompanyStore";
import { SmsTrainingModulePattern } from "@/types";

const ALLOWED_TOTAL_HOURS = [8, 16, 40] as const;

const patternSchema = z
  .object({
    name: z.string().trim().min(1, "El nombre es obligatorio."),
    description: z.string().optional(),
    modules: z
      .array(
        z.object({
          module_id: z.number(),
          initial_hours: z.coerce.number().min(0, "Mínimo 0."),
          sort_order: z.number().optional(),
        }),
      )
      .min(1, "Seleccione al menos un módulo."),
  })
  .refine(
    (data) => {
      const total = data.modules.reduce(
        (sum, module) => sum + Number(module.initial_hours || 0),
        0,
      );
      return (ALLOWED_TOTAL_HOURS as readonly number[]).includes(
        Math.round(total * 100) / 100,
      );
    },
    {
      message: "El total de horas iniciales debe ser 8, 16 o 40.",
      path: ["modules"],
    },
  );

type PatternForm = z.infer<typeof patternSchema>;

interface Props {
  onSuccess?: () => void;
  pattern?: SmsTrainingModulePattern;
}

const formatHours = (value: number) => {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded} h` : `${rounded} h`;
};

export function CreateSmsTrainingModulePatternForm({
  onSuccess,
  pattern,
}: Props) {
  const [openModules, setOpenModules] = useState(false);
  const { selectedCompany } = useCompanyStore();
  const { data: modules, isLoading: isLoadingModules } =
    useGetSmsTrainingModules(selectedCompany?.slug);
  const { createSmsTrainingModulePattern } =
    useCreateSmsTrainingModulePattern();
  const { updateSmsTrainingModulePattern } =
    useUpdateSmsTrainingModulePattern();
  const mutation = pattern
    ? updateSmsTrainingModulePattern
    : createSmsTrainingModulePattern;

  const form = useForm<PatternForm>({
    resolver: zodResolver(patternSchema),
    defaultValues: {
      name: pattern?.name ?? "",
      description: pattern?.description ?? "",
      modules:
        pattern?.modules.map((module) => ({
          module_id: module.id,
          initial_hours: Number(module.pivot.initial_hours),
          sort_order: Number(module.pivot.sort_order),
        })) ?? [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "modules",
  });

  const watchedModules =
    useWatch({ control: form.control, name: "modules" }) ?? [];
  const totalInitial =
    Math.round(
      watchedModules.reduce(
        (sum, module) => sum + Number(module.initial_hours || 0),
        0,
      ) * 100,
    ) / 100;
  const totalRecurrent = Math.round((totalInitial / 2) * 100) / 100;
  const totalIsValid = (ALLOWED_TOTAL_HOURS as readonly number[]).includes(
    totalInitial,
  );

  const modulesError = form.formState.errors.modules as
    { message?: string } | Array<{ message?: string }> | undefined;
  const modulesErrorMessage = Array.isArray(modulesError)
    ? modulesError[0]?.message
    : modulesError?.message;

  const selectedIds = fields.map((field) => field.module_id);
  const availableModules =
    modules?.filter((module) => !selectedIds.includes(module.id)) ?? [];

  const addAllModules = () => {
    if (availableModules.length === 0) return;

    append(
      availableModules.map((module) => ({
        module_id: module.id,
        initial_hours: 0,
        sort_order: module.number,
      })),
    );
  };

  const onSubmit = async (data: PatternForm) => {
    const company = selectedCompany!.slug;
    const payload = {
      name: data.name.trim(),
      description: data.description?.trim() || undefined,
      modules: data.modules.map((module, index) => ({
        module_id: module.module_id,
        initial_hours: Number(module.initial_hours),
        sort_order: module.sort_order ?? index + 1,
      })),
    };

    try {
      if (pattern) {
        await updateSmsTrainingModulePattern.mutateAsync({
          company,
          id: pattern.id,
          data: payload,
        });
      } else {
        await createSmsTrainingModulePattern.mutateAsync({
          company,
          data: payload,
        });
        form.reset();
      }
      onSuccess?.();
    } catch {
      // El aviso lo muestra la mutación.
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={(e) => {
          e.stopPropagation();
          form.handleSubmit(onSubmit)(e);
        }}
        className="space-y-4"
      >
        <PanelSection icon={Layers} title="Datos del patrón" compact>
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Nombre del patrón *</PanelFieldLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej.: Patrón Gerencial"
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
                <FormItem>
                  <PanelFieldLabel>Descripción</PanelFieldLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Descripción opcional del patrón"
                      className={cn(textareaClass, "min-h-20")}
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
          icon={BookOpen}
          title="Módulos y carga horaria"
          hint="La suma inicial debe ser 8, 16 o 40 h (la recurrente es la mitad)"
          compact
        >
          <div className="space-y-3">
            {/* Controles para agregar módulos */}
            <div className="flex flex-wrap items-center gap-2">
              <Popover modal open={openModules} onOpenChange={setOpenModules}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    disabled={isLoadingModules || availableModules.length === 0}
                    className="inline-flex h-9 flex-1 items-center justify-between gap-2 rounded-lg border border-slate-400/60 bg-background/70 px-3 text-xs font-medium text-foreground shadow-xs transition-colors hover:border-blue-400/40 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50 dark:border-slate-600/60"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Plus className="size-3.5 text-primary" />
                      {availableModules.length === 0
                        ? "Todos los módulos agregados"
                        : "Agregar módulo…"}
                    </span>
                    <ChevronDown
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                        openModules && "rotate-180 text-primary",
                      )}
                    />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="center"
                  collisionPadding={12}
                  className="w-(--radix-popover-trigger-width) min-w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 p-0 shadow-lg dark:border-slate-700/60"
                >
                  <Command>
                    <CommandInput placeholder="Buscar módulo…" />
                    <CommandList>
                      <CommandEmpty>No hay módulos disponibles.</CommandEmpty>
                      <CommandGroup>
                        {availableModules.map((module) => (
                          <CommandItem
                            key={module.id}
                            value={`${module.number} ${module.name}`}
                            onSelect={() => {
                              append({
                                module_id: module.id,
                                initial_hours: 0,
                                sort_order: module.number,
                              });
                              setOpenModules(false);
                            }}
                          >
                            <span className="mr-2 inline-flex size-5 shrink-0 items-center justify-center rounded bg-muted text-[11px] font-semibold tabular-nums text-muted-foreground">
                              {module.number}
                            </span>
                            <span className="truncate">{module.name}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>

              <button
                type="button"
                onClick={addAllModules}
                disabled={isLoadingModules || availableModules.length === 0}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-400/60 bg-background/70 px-3 text-xs font-medium text-foreground shadow-xs transition-colors hover:border-blue-400/40 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50 dark:border-slate-600/60"
              >
                <ListPlus className="size-3.5 text-primary" />
                Agregar todos
              </button>
            </div>

            {/* Lista estructurada de módulos */}
            {fields.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                <EmptyState
                  icon={BookOpen}
                  title="Sin módulos agregados"
                  description="Agregue módulos y asigne sus horas iniciales hasta completar 8, 16 o 40 horas."
                  className="px-6 py-8"
                />
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
                <div className="hidden grid-cols-[2rem_minmax(0,1fr)_5.5rem_4.5rem_2rem] items-center gap-2 border-b border-border/60 bg-muted/30 px-3 py-2 text-xs font-medium text-muted-foreground sm:grid">
                  <span className="text-center">#</span>
                  <span>Módulo</span>
                  <span className="text-center">Inicial</span>
                  <span className="text-center">Recurr.</span>
                  <span className="sr-only">Quitar</span>
                </div>

                <div className="max-h-60 divide-y divide-border/60 overflow-y-auto">
                  {fields.map((field, index) => {
                    const moduleItem = modules?.find(
                      (item) => item.id === field.module_id,
                    );
                    const initialVal = Number(
                      watchedModules[index]?.initial_hours || 0,
                    );
                    const recurrentVal =
                      Math.round((initialVal / 2) * 100) / 100;

                    return (
                      <div
                        key={field.id}
                        className="flex flex-col gap-2 px-3 py-2.5 sm:grid sm:grid-cols-[2rem_minmax(0,1fr)_5.5rem_4.5rem_2rem] sm:items-center sm:py-2"
                      >
                        <div className="flex items-center gap-2 sm:contents">
                          <span className="w-6 shrink-0 text-center text-xs font-semibold tabular-nums text-muted-foreground sm:w-auto">
                            {moduleItem?.number ?? "—"}
                          </span>

                          <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                            {moduleItem?.name ?? "Módulo"}
                          </span>

                          <button
                            type="button"
                            onClick={() => remove(index)}
                            aria-label={`Quitar ${moduleItem?.name ?? "módulo"}`}
                            className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 sm:hidden dark:hover:text-rose-400"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-3 pl-8 sm:contents sm:pl-0">
                          <FormField
                            control={form.control}
                            name={`modules.${index}.initial_hours`}
                            render={({ field: hoursField }) => (
                              <FormItem className="flex items-center gap-2 space-y-0 sm:block">
                                <span className="text-xs text-muted-foreground sm:hidden">
                                  Inicial:
                                </span>
                                <FormControl>
                                  <div className="relative w-24 sm:w-auto">
                                    <Input
                                      type="text"
                                      inputMode="decimal"
                                      aria-label={`Horas iniciales de ${moduleItem?.name ?? "módulo"}`}
                                      className={cn(
                                        fieldClass,
                                        "h-8 pr-6 text-center text-xs tabular-nums max-sm:h-9 max-sm:text-base",
                                      )}
                                      value={
                                        hoursField.value === undefined
                                          ? ""
                                          : String(hoursField.value)
                                      }
                                      onChange={(e) => {
                                        const cleaned = e.target.value.replace(
                                          /[^0-9.]/g,
                                          "",
                                        );
                                        hoursField.onChange(
                                          cleaned === "" ? "" : Number(cleaned),
                                        );
                                      }}
                                    />
                                    <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-xs text-muted-foreground">
                                      h
                                    </span>
                                  </div>
                                </FormControl>
                                <FormMessage className="text-xs" />
                              </FormItem>
                            )}
                          />

                          <span className="text-center text-xs tabular-nums text-muted-foreground">
                            <span className="sm:hidden">Recurr.: </span>
                            {formatHours(recurrentVal)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => remove(index)}
                          aria-label={`Quitar ${moduleItem?.name ?? "módulo"}`}
                          className="hidden size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 sm:inline-flex dark:hover:text-rose-400"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Resumen unificado de horas */}
            <div
              className={cn(
                "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition-colors",
                fields.length === 0
                  ? "border-border/60 bg-muted/20 text-muted-foreground"
                  : totalIsValid
                    ? "border-emerald-500/30 bg-emerald-500/8 text-emerald-800 dark:text-emerald-300"
                    : "border-rose-500/30 bg-rose-500/8 text-rose-700 dark:text-rose-300",
              )}
            >
              <div className="flex items-center gap-3 tabular-nums">
                <div>
                  <span className="text-muted-foreground">Inicial: </span>
                  <span className="font-semibold text-foreground">
                    {formatHours(totalInitial)}
                  </span>
                </div>
                <span className="h-3.5 w-px bg-border/80" />
                <div>
                  <span className="text-muted-foreground">Recurrente: </span>
                  <span className="font-semibold text-foreground">
                    {formatHours(totalRecurrent)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 tabular-nums">
                {ALLOWED_TOTAL_HOURS.map((target) => {
                  const matched = totalInitial === target;
                  return (
                    <span
                      key={target}
                      className={cn(
                        "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium",
                        matched
                          ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                          : "bg-background/70 text-muted-foreground",
                      )}
                    >
                      {matched && <Check className="size-3" />}
                      {target} h
                    </span>
                  );
                })}
              </div>
            </div>

            {modulesErrorMessage && (
              <p className="text-xs font-medium text-destructive">
                {modulesErrorMessage}
              </p>
            )}
          </div>
        </PanelSection>

        <FormDialogFooter className="-mx-4 sm:-mx-6">
          {onSuccess ? (
            <DialogButton
              tone="cancel"
              disabled={mutation.isPending}
              onClick={onSuccess}
            >
              Cancelar
            </DialogButton>
          ) : null}
          <DialogButton
            type="submit"
            tone="primary"
            icon={
              pattern ? (
                <Save className="size-4" />
              ) : (
                <Plus className="size-4" />
              )
            }
            busy={mutation.isPending}
            className="min-w-35"
          >
            {pattern ? "Actualizar patrón" : "Crear patrón"}
          </DialogButton>
        </FormDialogFooter>
      </form>
    </Form>
  );
}
