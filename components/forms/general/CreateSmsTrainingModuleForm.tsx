"use client";

import { useForm } from "react-hook-form";
import * as z from "zod";
import { BookOpen, Plus, Save } from "lucide-react";

import {
  useCreateSmsTrainingModule,
  useUpdateSmsTrainingModule,
} from "@/actions/general/cursos/training-modules";
import { FormDialogFooter } from "@/components/dialogs/shared/FormDialogContent";
import { PanelFieldLabel, PanelSection } from "@/components/forms/PanelSection";
import {
  fieldClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { DialogButton } from "@/components/misc/DialogButton";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { zodResolver } from "@/lib/zod-resolver";
import { useCompanyStore } from "@/stores/CompanyStore";
import { SmsTrainingModule } from "@/types";

const moduleSchema = z.object({
  number: z.coerce
    .number({ error: "El número es obligatorio." })
    .int()
    .min(1, "El número debe ser mayor a 0."),
  name: z.string().trim().min(1, "El nombre es obligatorio."),
  description: z.string().optional(),
});

type ModuleForm = z.infer<typeof moduleSchema>;

interface Props {
  onSuccess?: () => void;
  module?: SmsTrainingModule;
}

export function CreateSmsTrainingModuleForm({ onSuccess, module }: Props) {
  const { selectedCompany } = useCompanyStore();
  const { createSmsTrainingModule } = useCreateSmsTrainingModule();
  const { updateSmsTrainingModule } = useUpdateSmsTrainingModule();
  const mutation = module ? updateSmsTrainingModule : createSmsTrainingModule;

  const form = useForm<ModuleForm>({
    resolver: zodResolver(moduleSchema),
    defaultValues: {
      number: module?.number ?? 1,
      name: module?.name ?? "",
      description: module?.description ?? "",
    },
  });

  const onSubmit = async (data: ModuleForm) => {
    const company = selectedCompany!.slug;
    const payload = {
      number: data.number,
      name: data.name.trim(),
      description: data.description?.trim() || undefined,
    };

    try {
      if (module) {
        await updateSmsTrainingModule.mutateAsync({
          company,
          id: module.id,
          data: payload,
        });
      } else {
        await createSmsTrainingModule.mutateAsync({ company, data: payload });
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
        <PanelSection icon={BookOpen} title="Datos del módulo" compact>
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="number"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Número *</PanelFieldLabel>
                  <FormControl>
                    <Input
                      type="text"
                      inputMode="numeric"
                      className={fieldClass}
                      value={
                        field.value === undefined ? "" : String(field.value)
                      }
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D+/g, "");
                        field.onChange(digits === "" ? "" : Number(digits));
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <PanelFieldLabel>Nombre del módulo *</PanelFieldLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej.: Introducción al SMS"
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
                      placeholder="Descripción opcional"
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
              module ? (
                <Save className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )
            }
            busy={mutation.isPending}
            className="min-w-35"
          >
            {module ? "Actualizar módulo" : "Crear módulo"}
          </DialogButton>
        </FormDialogFooter>
      </form>
    </Form>
  );
}
