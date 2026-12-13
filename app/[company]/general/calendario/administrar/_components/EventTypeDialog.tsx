"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Palette, Plus, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  CalendarEventTypeData,
  useCreateCalendarEventType,
  useUpdateCalendarEventType,
} from "@/actions/general/calendario/actions";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { PanelFieldLabel, PanelSection } from "@/components/forms/PanelSection";
import { DialogButton } from "@/components/misc/DialogButton";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import { Dialog } from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { CalendarEventType } from "@/types";

const COLOR_PRESETS = [
  "#2563eb",
  "#0284c7",
  "#7c3aed",
  "#059669",
  "#d97706",
  "#e11d48",
  "#475569",
];

const formSchema = z.object({
  label: z.string().trim().min(1, "Ingrese un nombre para el tipo de evento."),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Ingrese un color hexadecimal válido (ej: #2563eb)."),
});

type FormValues = z.infer<typeof formSchema>;

interface EventTypeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company: string;
  eventType?: CalendarEventType;
}

export function EventTypeDialog({
  open,
  onOpenChange,
  company,
  eventType,
}: EventTypeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <EventTypeFormBody
          company={company}
          eventType={eventType}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}

function EventTypeFormBody({
  company,
  eventType,
  onClose,
}: {
  company: string;
  eventType?: CalendarEventType;
  onClose: () => void;
}) {
  const { createCalendarEventType } = useCreateCalendarEventType();
  const { updateCalendarEventType } = useUpdateCalendarEventType();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      label: eventType?.label ?? "",
      color: eventType?.color ?? "#2563eb",
    },
  });

  const isEditing = Boolean(eventType);
  const isPending =
    createCalendarEventType.isPending || updateCalendarEventType.isPending;

  const onSubmit = (values: FormValues) => {
    const data: CalendarEventTypeData = {
      label: values.label.trim(),
      color: values.color.trim(),
    };

    if (eventType) {
      updateCalendarEventType.mutate(
        { id: eventType.id, company, data },
        { onSuccess: onClose },
      );
    } else {
      createCalendarEventType.mutate({ company, data }, { onSuccess: onClose });
    }
  };

  return (
    <FormDialogContent
      className="sm:max-w-md"
      icon={Palette}
      title={isEditing ? "Editar tipo de evento" : "Nuevo tipo de evento"}
      description={
        isEditing
          ? "Actualice el nombre visible y el color identificador de esta categoría."
          : "Cree una categoría con color propio para los eventos del calendario."
      }
      footer={
        <>
          <DialogButton tone="cancel" onClick={onClose} disabled={isPending}>
            Cancelar
          </DialogButton>
          <DialogButton
            type="submit"
            form="event-type-form"
            tone="primary"
            icon={
              isEditing ? (
                <Save className="size-4" />
              ) : (
                <Plus className="size-4" />
              )
            }
            busy={isPending}
            disabled={isEditing && !form.formState.isDirty}
          >
            {isEditing ? "Guardar cambios" : "Crear tipo"}
          </DialogButton>
        </>
      }
    >
      <Form {...form}>
        <form
          id="event-type-form"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <PanelSection icon={Palette} title="Identidad del tipo" compact>
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>
                      Nombre <RequiredIndicator />
                    </PanelFieldLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: Auditorías"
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
                name="color"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>
                      Color <RequiredIndicator />
                    </PanelFieldLabel>
                    <div className="flex flex-wrap items-center gap-2 pb-1">
                      {COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          aria-label={`Color ${preset}`}
                          onClick={() =>
                            form.setValue("color", preset, {
                              shouldDirty: true,
                              shouldValidate: true,
                            })
                          }
                          className={cn(
                            "size-6 rounded-full ring-offset-2 ring-offset-background transition-transform hover:scale-110",
                            field.value.toLowerCase() === preset &&
                              "ring-2 ring-primary",
                          )}
                          style={{ backgroundColor: preset }}
                        />
                      ))}
                    </div>
                    <FormControl>
                      <div className="flex items-center gap-2">
                        <Input
                          type="color"
                          aria-label="Selector de color"
                          className={cn(fieldClass, "h-10 w-14 p-1")}
                          value={
                            /^#[0-9a-fA-F]{6}$/.test(field.value)
                              ? field.value
                              : "#2563eb"
                          }
                          onChange={(e) => field.onChange(e.target.value)}
                        />
                        <Input
                          placeholder="#2563eb"
                          className={cn(fieldClass, "font-mono")}
                          {...field}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </PanelSection>
        </form>
      </Form>
    </FormDialogContent>
  );
}
