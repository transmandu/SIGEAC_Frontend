"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import {
  Briefcase,
  Check,
  ChevronDown,
  Plus,
  Save,
  UsersRound,
  X,
} from "lucide-react";

import {
  useCreateSmsTrainingGroup,
  useUpdateSmsTrainingGroup,
} from "@/actions/general/cursos/training-groups";
import { FormDialogFooter } from "@/components/dialogs/shared/FormDialogContent";
import {
  PanelFieldLabel,
  PanelSection,
} from "@/components/forms/PanelSection";
import {
  fieldClass,
  textareaClass,
  triggerButtonClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { DialogButton } from "@/components/misc/DialogButton";
import { TrainingPatternCombobox } from "@/components/forms/general/cursos/_components/TrainingPatternCombobox";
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
import { useGetJobTitles } from "@/hooks/ajustes/cargo/useGetJobTitles";
import { useGetSmsTrainingModulePatterns } from "@/hooks/curso/useGetSmsTrainingModulePatterns";
import { cn } from "@/lib/utils";
import { zodResolver } from "@/lib/zod-resolver";
import { useCompanyStore } from "@/stores/CompanyStore";
import { SmsTrainingGroup } from "@/types";

const groupSchema = z.object({
  name: z.string().min(1, "El nombre es obligatorio"),
  description: z.string().optional(),
  sms_training_module_pattern_id: z.coerce
    .number({ error: "Seleccione un patrón" })
    .int()
    .positive("Seleccione un patrón"),
  job_title_ids: z.array(z.number()).min(1, "Seleccione al menos un cargo"),
});

type GroupForm = z.infer<typeof groupSchema>;

interface Props {
  onSuccess?: () => void;
  group?: SmsTrainingGroup;
}

export function CreateSmsTrainingGroupForm({ onSuccess, group }: Props) {
  const [open, setOpen] = useState(false);
  const { selectedCompany } = useCompanyStore();
  const { data: jobTitles, isLoading: isLoadingJobTitles } = useGetJobTitles(
    selectedCompany?.slug,
  );
  const { data: patterns, isLoading: isLoadingPatterns } =
    useGetSmsTrainingModulePatterns(selectedCompany?.slug);
  const { createSmsTrainingGroup } = useCreateSmsTrainingGroup();
  const { updateSmsTrainingGroup } = useUpdateSmsTrainingGroup();
  const mutation = group ? updateSmsTrainingGroup : createSmsTrainingGroup;

  const form = useForm<GroupForm>({
    resolver: zodResolver(groupSchema),
    defaultValues: {
      name: group?.name ?? "",
      description: group?.description ?? "",
      sms_training_module_pattern_id:
        group?.sms_training_module_pattern_id ?? undefined,
      job_title_ids: group?.job_titles?.map((jobTitle) => jobTitle.id) ?? [],
    },
  });

  const selectedIds =
    useWatch({ control: form.control, name: "job_title_ids" }) ?? [];
  const selectedJobTitles =
    jobTitles?.filter((jobTitle) => selectedIds.includes(jobTitle.id)) ?? [];

  const toggleJobTitle = (jobTitleId: number) => {
    const current = form.getValues("job_title_ids") ?? [];
    form.setValue(
      "job_title_ids",
      current.includes(jobTitleId)
        ? current.filter((id) => id !== jobTitleId)
        : [...current, jobTitleId],
      { shouldValidate: true, shouldDirty: true },
    );
  };

  const onSubmit = async (data: GroupForm) => {
    const company = selectedCompany!.slug;
    const payload = {
      name: data.name.trim(),
      description: data.description?.trim() || undefined,
      sms_training_module_pattern_id: data.sms_training_module_pattern_id,
      job_title_ids: data.job_title_ids,
    };

    try {
      if (group) {
        await updateSmsTrainingGroup.mutateAsync({
          company,
          id: group.id,
          data: payload,
        });
      } else {
        await createSmsTrainingGroup.mutateAsync({ company, data: payload });
        form.reset();
      }
      onSuccess?.();
    } catch {
      // El aviso lo muestra la mutación; el formulario queda abierto.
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
        <PanelSection icon={UsersRound} title="Datos del grupo" compact>
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Nombre del grupo *</PanelFieldLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej.: Gerencial"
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
                      placeholder="Descripción opcional del grupo"
                      className={cn(textareaClass, "min-h-20")}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="sms_training_module_pattern_id"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel preventClick>
                    Patrón de módulos *
                  </PanelFieldLabel>
                  <FormControl>
                    <TrainingPatternCombobox
                      value={field.value}
                      onChange={field.onChange}
                      patterns={patterns}
                      loading={isLoadingPatterns}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="job_title_ids"
              render={() => (
                <FormItem>
                  <PanelFieldLabel preventClick>
                    Cargos incluidos *
                  </PanelFieldLabel>
                  <Popover modal open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <button
                          type="button"
                          role="combobox"
                          aria-controls="training-group-job-titles-list"
                          aria-expanded={open}
                          disabled={isLoadingJobTitles}
                          className={cn(
                            triggerButtonClass,
                            "inline-flex w-full items-center justify-between gap-2 text-left",
                            selectedJobTitles.length === 0 &&
                              "text-muted-foreground",
                          )}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {selectedJobTitles.length > 0
                              ? `${selectedJobTitles.length} ${
                                  selectedJobTitles.length === 1
                                    ? "cargo seleccionado"
                                    : "cargos seleccionados"
                                }`
                              : isLoadingJobTitles
                                ? "Cargando cargos…"
                                : "Seleccione cargos"}
                          </span>
                          <ChevronDown
                            className={cn(
                              "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                              open && "rotate-180 text-primary",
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
                        <CommandInput placeholder="Buscar cargo…" />
                        <CommandList id="training-group-job-titles-list">
                          <CommandEmpty>
                            No se encontraron cargos.
                          </CommandEmpty>
                          <CommandGroup>
                            {jobTitles?.map((jobTitle) => {
                              const isSelected = selectedIds.includes(
                                jobTitle.id,
                              );
                              return (
                                <CommandItem
                                  key={jobTitle.id}
                                  value={jobTitle.name}
                                  onSelect={() => toggleJobTitle(jobTitle.id)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 size-4 shrink-0 text-primary",
                                      isSelected ? "opacity-100" : "opacity-0",
                                    )}
                                  />
                                  <span className="truncate">
                                    {jobTitle.name}
                                  </span>
                                </CommandItem>
                              );
                            })}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  {selectedJobTitles.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedJobTitles.map((jobTitle) => (
                        <span
                          key={jobTitle.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-muted/50 py-1 pr-1.5 pl-2 text-xs font-medium text-foreground"
                        >
                          <Briefcase className="size-3 shrink-0 text-muted-foreground" />
                          <span>{jobTitle.name}</span>
                          <button
                            type="button"
                            onClick={() => toggleJobTitle(jobTitle.id)}
                            aria-label={`Quitar ${jobTitle.name}`}
                            className="inline-flex size-4 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          >
                            <X className="size-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <FormMessage />
                </FormItem>
              )}
            />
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
              group ? (
                <Save className="size-4" />
              ) : (
                <Plus className="size-4" />
              )
            }
            busy={mutation.isPending}
            className="min-w-35"
          >
            {group ? "Actualizar grupo" : "Crear grupo"}
          </DialogButton>
        </FormDialogFooter>
      </form>
    </Form>
  );
}
