"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Bell, CalendarDays, CalendarPlus, FileText, Save } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import {
  ManualCalendarEventData,
  useCreateCalendarEvent,
  useUpdateCalendarEvent,
} from "@/actions/general/calendario/actions";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import {
  fieldClass,
  selectTriggerClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelFieldLabel,
  PanelSection,
  SwitchRow,
} from "@/components/forms/PanelSection";
import { DateField } from "@/components/misc/DateField";
import { DateTimeField } from "@/components/misc/DateTimeField";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useGetCalendarEventTypes } from "@/hooks/general/calendario/useGetCalendarEventTypes";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import {
  companyNow,
  parseCalendarDate,
  toCalendarPayload,
  toZonedWallClock,
  zonedWallClockToUtcIso,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import { ManualCalendarEvent } from "@/types";

const NO_TYPE_VALUE = "__none__";

export type EditableManualEvent = Pick<
  ManualCalendarEvent,
  | "calendar_event_type_id"
  | "title"
  | "description"
  | "start_at"
  | "end_at"
  | "all_day"
  | "notify_in_app"
  | "notify_same_day"
  | "notify_days_before"
> & {
  id: number | string;
};

const formSchema = z
  .object({
    calendar_event_type_id: z.string(),
    title: z.string().trim().min(1, "Ingrese un título para el evento."),
    description: z.string().optional(),
    all_day: z.boolean(),
    start_date: z.string(),
    end_date: z.string(),
    start_datetime: z.date().nullable(),
    end_datetime: z.date().nullable(),
    notify_in_app: z.boolean(),
    notify_same_day: z.boolean(),
    notify_before_enabled: z.boolean(),
    notify_days_before: z.string(),
  })
  .superRefine((vals, ctx) => {
    if (vals.notify_in_app) {
      const daysNum = Number(vals.notify_days_before);
      const validDays =
        vals.notify_before_enabled &&
        Number.isInteger(daysNum) &&
        daysNum >= 1 &&
        daysNum <= 90;

      if (vals.notify_before_enabled && !validDays) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Indique un número entero entre 1 y 90 días.",
          path: ["notify_days_before"],
        });
      }

      if (!vals.notify_same_day && !vals.notify_before_enabled) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Active el aviso el mismo día, el recordatorio previo o ambos.",
          path: ["notify_same_day"],
        });
      }
    }

    if (vals.all_day) {
      if (!vals.start_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Seleccione la fecha de inicio.",
          path: ["start_date"],
        });
      }
      if (!vals.end_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Seleccione la fecha de fin.",
          path: ["end_date"],
        });
      }
      if (vals.start_date && vals.end_date && vals.end_date < vals.start_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La fecha de fin debe ser igual o posterior al inicio.",
          path: ["end_date"],
        });
      }
      return;
    }

    if (!vals.start_datetime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Seleccione cuándo empieza.",
        path: ["start_datetime"],
      });
    }
    if (!vals.end_datetime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Seleccione cuándo termina.",
        path: ["end_datetime"],
      });
    }
    if (
      vals.start_datetime &&
      vals.end_datetime &&
      vals.end_datetime <= vals.start_datetime
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debe terminar después de la hora de inicio.",
        path: ["end_datetime"],
      });
    }
  });

type FormValues = z.infer<typeof formSchema>;

interface ManualEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company: string;
  event?: EditableManualEvent;
  defaultDate?: Date;
}

export function ManualEventDialog({
  open,
  onOpenChange,
  company,
  event,
  defaultDate,
}: ManualEventDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <ManualEventFormBody
          company={company}
          event={event}
          defaultDate={defaultDate}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}

function buildDefaultValues(
  event: EditableManualEvent | undefined,
  defaultDate: Date | undefined,
  timeZone: string,
): FormValues {
  const baseDay = defaultDate ?? companyNow();
  const baseDateStr =
    toCalendarPayload(baseDay) ?? format(baseDay, "yyyy-MM-dd");

  const defaultStartDt = new Date(
    baseDay.getFullYear(),
    baseDay.getMonth(),
    baseDay.getDate(),
    8,
    0,
    0,
    0,
  );
  const defaultEndDt = new Date(
    baseDay.getFullYear(),
    baseDay.getMonth(),
    baseDay.getDate(),
    9,
    0,
    0,
    0,
  );

  if (!event) {
    return {
      calendar_event_type_id: NO_TYPE_VALUE,
      title: "",
      description: "",
      all_day: false,
      start_date: baseDateStr,
      end_date: baseDateStr,
      start_datetime: defaultStartDt,
      end_datetime: defaultEndDt,
      notify_in_app: false,
      notify_same_day: true,
      notify_before_enabled: false,
      notify_days_before: "3",
    };
  }

  const startDateStr = event.start_at.slice(0, 10);
  const endDateStr = event.end_at.slice(0, 10);

  const startDt = event.all_day
    ? new Date(
        ...(startDateStr.split("-").map(Number) as [number, number, number]),
      )
    : (toZonedWallClock(event.start_at, timeZone) ?? defaultStartDt);
  if (event.all_day) {
    const parsed = parseCalendarDate(startDateStr) ?? baseDay;
    startDt.setFullYear(
      parsed.getFullYear(),
      parsed.getMonth(),
      parsed.getDate(),
    );
    startDt.setHours(8, 0, 0, 0);
  }

  const endDt = event.all_day
    ? new Date(
        ...(endDateStr.split("-").map(Number) as [number, number, number]),
      )
    : (toZonedWallClock(event.end_at, timeZone) ?? defaultEndDt);
  if (event.all_day) {
    const parsed = parseCalendarDate(endDateStr) ?? baseDay;
    endDt.setFullYear(
      parsed.getFullYear(),
      parsed.getMonth(),
      parsed.getDate(),
    );
    endDt.setHours(17, 0, 0, 0);
  }

  return {
    calendar_event_type_id: event.calendar_event_type_id
      ? String(event.calendar_event_type_id)
      : NO_TYPE_VALUE,
    title: event.title,
    description: event.description ?? "",
    all_day: event.all_day,
    start_date: startDateStr,
    end_date: endDateStr,
    start_datetime: startDt,
    end_datetime: endDt,
    notify_in_app: Boolean(event.notify_in_app),
    notify_same_day: event.notify_same_day ?? true,
    notify_before_enabled: Boolean(event.notify_days_before),
    notify_days_before: event.notify_days_before
      ? String(event.notify_days_before)
      : "3",
  };
}

function ManualEventFormBody({
  company,
  event,
  defaultDate,
  onClose,
}: {
  company: string;
  event?: EditableManualEvent;
  defaultDate?: Date;
  onClose: () => void;
}) {
  const timeZone = useCompanyTimezone();
  const { data: eventTypes = [] } = useGetCalendarEventTypes(company);
  const { createCalendarEvent } = useCreateCalendarEvent();
  const { updateCalendarEvent } = useUpdateCalendarEvent();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: buildDefaultValues(event, defaultDate, timeZone),
  });

  const allDay = useWatch({ control: form.control, name: "all_day" });
  const notifyInApp = useWatch({
    control: form.control,
    name: "notify_in_app",
  });
  const notifyBeforeEnabled = useWatch({
    control: form.control,
    name: "notify_before_enabled",
  });
  const isEditing = Boolean(event);
  const isPending =
    createCalendarEvent.isPending || updateCalendarEvent.isPending;

  const handleAllDayChange = (checked: boolean) => {
    form.setValue("all_day", checked, { shouldDirty: true });

    if (checked) {
      const startDt = form.getValues("start_datetime");
      const endDt = form.getValues("end_datetime");
      if (startDt) {
        form.setValue("start_date", toCalendarPayload(startDt) ?? "", {
          shouldDirty: true,
        });
      }
      if (endDt) {
        form.setValue("end_date", toCalendarPayload(endDt) ?? "", {
          shouldDirty: true,
        });
      }
    } else {
      const startParsed = parseCalendarDate(form.getValues("start_date"));
      const endParsed = parseCalendarDate(form.getValues("end_date"));
      if (startParsed) {
        const next = new Date(startParsed);
        next.setHours(8, 0, 0, 0);
        form.setValue("start_datetime", next, { shouldDirty: true });
      }
      if (endParsed) {
        const next = new Date(endParsed);
        next.setHours(17, 0, 0, 0);
        form.setValue("end_datetime", next, { shouldDirty: true });
      }
    }
  };

  const onSubmit = (values: FormValues) => {
    const startAt = values.all_day
      ? `${values.start_date} 00:00:00`
      : zonedWallClockToUtcIso(values.start_datetime as Date, timeZone);
    const endAt = values.all_day
      ? `${values.end_date} 23:59:59`
      : zonedWallClockToUtcIso(values.end_datetime as Date, timeZone);

    const data: ManualCalendarEventData = {
      calendar_event_type_id:
        values.calendar_event_type_id &&
        values.calendar_event_type_id !== NO_TYPE_VALUE
          ? Number(values.calendar_event_type_id)
          : null,
      title: values.title.trim(),
      description: values.description?.trim() || null,
      start_at: startAt,
      end_at: endAt,
      all_day: values.all_day,
      notify_in_app: values.notify_in_app,
      notify_same_day: values.notify_in_app ? values.notify_same_day : true,
      notify_days_before:
        values.notify_in_app && values.notify_before_enabled
          ? Number(values.notify_days_before)
          : null,
    };

    if (event) {
      updateCalendarEvent.mutate(
        { id: event.id, company, data },
        { onSuccess: onClose },
      );
    } else {
      createCalendarEvent.mutate({ company, data }, { onSuccess: onClose });
    }
  };

  return (
    <FormDialogContent
      className="sm:max-w-xl"
      icon={CalendarPlus}
      title={isEditing ? "Editar evento manual" : "Nuevo evento manual"}
      description={
        isEditing
          ? "Actualice los datos o el horario del evento en el calendario."
          : "Registre un evento puntual para mostrarlo en el calendario de la empresa."
      }
      footer={
        <>
          <DialogButton tone="cancel" onClick={onClose} disabled={isPending}>
            Cancelar
          </DialogButton>
          <DialogButton
            type="submit"
            form="manual-event-form"
            tone="primary"
            icon={
              isEditing ? (
                <Save className="size-4" />
              ) : (
                <CalendarPlus className="size-4" />
              )
            }
            busy={isPending}
            disabled={isEditing && !form.formState.isDirty}
          >
            {isEditing ? "Guardar cambios" : "Crear evento"}
          </DialogButton>
        </>
      }
    >
      <Form {...form}>
        <form
          id="manual-event-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
        >
          <PanelSection icon={FileText} title="Detalles del evento" compact>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <PanelFieldLabel>
                      Título <RequiredIndicator />
                    </PanelFieldLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: Auditoría externa"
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
                name="calendar_event_type_id"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <PanelFieldLabel preventClick>Categoría</PanelFieldLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={selectTriggerClass}>
                          <SelectValue placeholder="Sin categoría" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NO_TYPE_VALUE}>
                          Sin categoría
                        </SelectItem>
                        {eventTypes.map((type) => (
                          <SelectItem key={type.id} value={String(type.id)}>
                            <span className="flex items-center gap-2">
                              <span
                                className="size-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: type.color }}
                              />
                              <span>{type.label}</span>
                            </span>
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
                name="description"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <PanelFieldLabel>Descripción</PanelFieldLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Notas adicionales o contexto del evento (opcional)"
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

          <PanelSection icon={CalendarDays} title="Fecha y horario" compact>
            <div className="space-y-4">
              <SwitchRow
                id="manual-event-all-day"
                checked={allDay}
                onCheckedChange={handleAllDayChange}
                label="Todo el día"
                description="El evento ocupa días completos sin hora de inicio ni fin."
              />

              {allDay ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="start_date"
                    render={({ field }) => (
                      <FormItem>
                        <PanelFieldLabel preventClick>
                          Fecha de inicio <RequiredIndicator />
                        </PanelFieldLabel>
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
                    name="end_date"
                    render={({ field }) => (
                      <FormItem>
                        <PanelFieldLabel preventClick>
                          Fecha de fin <RequiredIndicator />
                        </PanelFieldLabel>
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
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="start_datetime"
                    render={({ field, fieldState }) => (
                      <FormItem>
                        <DateTimeField
                          label="Empieza *"
                          value={field.value}
                          onChange={field.onChange}
                          invalid={!!fieldState.error}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="end_datetime"
                    render={({ field, fieldState }) => (
                      <FormItem>
                        <DateTimeField
                          label="Termina *"
                          value={field.value}
                          onChange={field.onChange}
                          invalid={!!fieldState.error}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
            </div>
          </PanelSection>

          <PanelSection
            icon={Bell}
            title="Notificación in-app"
            hint="Se envía a los usuarios con visibilidad sobre este evento."
            compact
          >
            <div className="space-y-3">
              <FormField
                control={form.control}
                name="notify_in_app"
                render={({ field }) => (
                  <SwitchRow
                    id="manual-event-notify-in-app"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked)}
                    label="Activar notificación in-app"
                    description="Envía un aviso en la bandeja de notificaciones del sistema."
                  />
                )}
              />

              {notifyInApp && (
                <div className="space-y-3 border-t border-border/60 pt-3">
                  <FormField
                    control={form.control}
                    name="notify_same_day"
                    render={({ field }) => (
                      <FormItem>
                        <SwitchRow
                          id="manual-event-notify-same-day"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          label="Avisar el mismo día"
                          description="Notifica la mañana de la fecha de inicio del evento."
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="notify_before_enabled"
                    render={({ field }) => (
                      <SwitchRow
                        id="manual-event-notify-before"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        label="Recordatorio días antes"
                        description="Envía un aviso anticipado antes de la fecha del evento."
                      />
                    )}
                  />

                  {notifyBeforeEnabled && (
                    <FormField
                      control={form.control}
                      name="notify_days_before"
                      render={({ field }) => (
                        <FormItem>
                          <PanelFieldLabel>
                            Días de anticipación <RequiredIndicator />
                          </PanelFieldLabel>
                          <div className="flex flex-wrap items-center gap-2">
                            <FormControl>
                              <Input
                                inputMode="numeric"
                                placeholder="3"
                                className={cn(fieldClass, "w-24 tabular-nums")}
                                value={field.value}
                                onChange={(e) =>
                                  field.onChange(
                                    e.target.value
                                      .replace(/\D/g, "")
                                      .slice(0, 2),
                                  )
                                }
                              />
                            </FormControl>
                            <div className="flex items-center gap-1.5">
                              {["1", "3", "7", "15"].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() =>
                                    form.setValue(
                                      "notify_days_before",
                                      preset,
                                      {
                                        shouldDirty: true,
                                        shouldValidate: true,
                                      },
                                    )
                                  }
                                  className={cn(
                                    "rounded-md border px-2 py-1 text-xs font-medium transition-colors",
                                    field.value === preset
                                      ? "border-primary/40 bg-primary/10 text-primary"
                                      : "border-border/60 text-muted-foreground hover:text-foreground",
                                  )}
                                >
                                  {preset} {preset === "1" ? "día" : "días"}
                                </button>
                              ))}
                            </div>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              )}
            </div>
          </PanelSection>
        </form>
      </Form>
    </FormDialogContent>
  );
}
