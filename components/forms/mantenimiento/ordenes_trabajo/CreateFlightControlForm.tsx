"use client";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { AirportCombobox } from "@/components/selects/AirportCombobox";
import { useGetMaintenanceAircrafts } from "@/hooks/mantenimiento/planificacion/useGetMaintenanceAircrafts";
import { zodResolver } from "@/lib/zod-resolver";
import {
  AlertTriangle,
  CalendarIcon,
  Check,
  ChevronsUpDown,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import {
  useCreateFlightControl,
  useUpdateFlightControl,
} from "@/actions/mantenimiento/planificacion/vuelos/actions";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  EditReasonFields,
  EditReasonValue,
  editReasonErrorFrom,
} from "@/components/forms/mantenimiento/planificacion/EditReasonFields";
import { useEffect, useMemo, useState } from "react";
import { parseCalendarDate, toCalendarPayload, companyNow } from "@/lib/date";
import { FlightDay } from "@/types";
import { formatNumber } from "@/lib/formatNumber";

const airportCodeSchema = z
  .string()
  .trim()
  .max(255, "Máximo 255 caracteres")
  .optional();

const legSchema = z.object({
  id: z.number().optional(),
  flight_number: z.string().optional(),
  aircraft_operator: z.string().optional(),
  origin: airportCodeSchema,
  destination: airportCodeSchema,
  flight_hours: z.coerce.number().min(0, "Debe ser ≥ 0"),
  flight_cycles: z.coerce
    .number()
    .int("Debe ser un número entero")
    .min(0, "Debe ser ≥ 0"),
});

const flightDaySchema = z.object({
  aircraft_id: z.string().min(1, "Seleccione una aeronave"),
  flight_date: z.date({ error: "Seleccione una fecha" }),
  is_manual_total: z.boolean(),
  total_hours: z.coerce.number().min(0, "Debe ser ≥ 0"),
  total_cycles: z.coerce.number().min(0, "Debe ser ≥ 0"),
  notes: z.string().max(1000, "Máximo 1000 caracteres").optional(),
  flights: z.array(legSchema),
});

type FlightDayFormValues = z.infer<typeof flightDaySchema>;

interface FormProps {
  onClose: () => void;
  flightDay?: FlightDay;
  deafultAircraftId?: string;
}

const toMilli = (n: number) => Math.round((Number.isFinite(n) ? n : 0) * 1000);
const fromMilli = (m: number) => Math.round(m) / 1000;

function AircraftSelect({
  control,
  name,
  disabled,
}: {
  control: any;
  name: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { selectedCompany } = useCompanyStore();
  const {
    data: aircrafts,
    isLoading,
    isError,
  } = useGetMaintenanceAircrafts(selectedCompany?.slug);

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex flex-col">
          <FormLabel>Aeronave</FormLabel>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <FormControl>
                <Button
                  type="button"
                  disabled={isLoading || isError || disabled}
                  variant="outline"
                  role="combobox"
                  className={cn(
                    "w-full justify-between",
                    !field.value && "text-muted-foreground",
                  )}
                >
                  {isLoading && (
                    <Loader2 className="size-4 animate-spin mr-2" />
                  )}
                  {field.value
                    ? aircrafts?.find((a) => a.id.toString() === field.value)
                        ?.acronym
                    : "Seleccione una aeronave..."}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent className="w-[260px] p-0">
              <Command>
                <CommandInput placeholder="Buscar aeronave..." />
                <CommandList>
                  <CommandEmpty>No se han encontrado aeronaves...</CommandEmpty>
                  <CommandGroup>
                    {aircrafts?.map((aircraft) => (
                      <CommandItem
                        value={aircraft.acronym}
                        key={aircraft.id}
                        onSelect={() => {
                          field.onChange(aircraft.id.toString());
                          setOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            aircraft.id.toString() === field.value
                              ? "opacity-100"
                              : "opacity-0",
                          )}
                        />
                        {aircraft.acronym}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export default function CreateFlightControlForm({
  onClose,
  flightDay,
  deafultAircraftId,
}: FormProps) {
  const isEditing = !!flightDay;
  const { selectedCompany } = useCompanyStore();
  const { createFlightControl } = useCreateFlightControl();
  const { updateFlightControl } = useUpdateFlightControl();

  const [reason, setReason] = useState<EditReasonValue>({});
  const [reasonError, setReasonError] = useState<string>();

  const form = useForm<FlightDayFormValues>({
    resolver: zodResolver(flightDaySchema),
    defaultValues: flightDay
      ? {
          aircraft_id: String(
            flightDay.aircraft_id ?? flightDay.aircraft?.id ?? "",
          ),
          flight_date: parseCalendarDate(flightDay.flight_date),
          is_manual_total: Boolean(flightDay.is_manual_total),
          total_hours: Number(flightDay.total_hours ?? 0),
          total_cycles: Number(flightDay.total_cycles ?? 0),
          notes: flightDay.notes ?? "",
          flights: (flightDay.flights ?? []).map((leg) => ({
            id: leg.id,
            flight_number: leg.flight_number ?? "",
            aircraft_operator: leg.aircraft_operator ?? "",
            origin: leg.origin ?? "",
            destination: leg.destination ?? "",
            flight_hours: Number(leg.flight_hours ?? 0),
            flight_cycles: Number(leg.flight_cycles ?? 0),
          })),
        }
      : {
          aircraft_id: deafultAircraftId ?? "",
          flight_date: companyNow(),
          is_manual_total: true,
          total_hours: 0,
          total_cycles: 0,
          notes: "",
          flights: [],
        },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "flights",
  });

  const watchedLegs =
    useWatch({ control: form.control, name: "flights" }) ?? [];
  const isManualTotal = useWatch({
    control: form.control,
    name: "is_manual_total",
  });
  const watchedTotalHours = Number(
    useWatch({ control: form.control, name: "total_hours" }) ?? 0,
  );
  const watchedTotalCycles = Number(
    useWatch({ control: form.control, name: "total_cycles" }) ?? 0,
  );

  const hasLegs = fields.length > 0;

  const legsSum = useMemo(() => {
    let hMilli = 0;
    let cMilli = 0;
    for (const leg of watchedLegs) {
      hMilli += toMilli(Number(leg?.flight_hours ?? 0));
      cMilli += toMilli(Number(leg?.flight_cycles ?? 0));
    }
    return {
      hours: fromMilli(hMilli),
      cycles: fromMilli(cMilli),
    };
  }, [watchedLegs]);

  // Si hay vuelos y está en modo automático, sincronizar total del día con la suma de vuelos.
  useEffect(() => {
    if (hasLegs && !isManualTotal) {
      form.setValue("total_hours", legsSum.hours, { shouldDirty: false });
      form.setValue("total_cycles", legsSum.cycles, { shouldDirty: false });
    }
  }, [hasLegs, isManualTotal, legsSum.hours, legsSum.cycles, form]);

  // Si quitan todos los vuelos, el total del día pasa automáticamente a manual.
  useEffect(() => {
    if (!hasLegs && !isManualTotal) {
      form.setValue("is_manual_total", true, { shouldDirty: false });
    }
  }, [hasLegs, isManualTotal, form]);

  const diffHours = fromMilli(
    toMilli(watchedTotalHours) - toMilli(legsSum.hours),
  );
  const diffCycles = fromMilli(
    toMilli(watchedTotalCycles) - toMilli(legsSum.cycles),
  );
  const hasLargeDiff =
    hasLegs &&
    isManualTotal &&
    (Math.abs(diffHours) > 0.25 || Math.abs(diffCycles) > 1);

  const handleAddLeg = () => {
    const firstLeg = !hasLegs;
    append({
      flight_number: "",
      origin: "",
      destination: "",
      aircraft_operator: "",
      flight_hours: 0,
      flight_cycles: 1,
    });
    // Al agregar el primer vuelo en un alta nueva con totales en 0, pasar a cálculo automático.
    if (
      firstLeg &&
      !isEditing &&
      watchedTotalHours === 0 &&
      watchedTotalCycles === 0
    ) {
      form.setValue("is_manual_total", false);
    }
  };

  const onSubmit = async (values: FlightDayFormValues) => {
    if (!selectedCompany) return;

    const effectiveManual =
      values.flights.length === 0 ? true : values.is_manual_total;
    const legsPayload = values.flights.map((leg) => ({
      ...(leg.id ? { id: leg.id } : {}),
      flight_number: leg.flight_number?.trim() || null,
      origin: leg.origin?.trim() || null,
      destination: leg.destination?.trim() || null,
      aircraft_operator: leg.aircraft_operator?.trim() || null,
      flight_hours: Number(leg.flight_hours ?? 0),
      flight_cycles: Number(leg.flight_cycles ?? 0),
    }));

    const flightDate = toCalendarPayload(values.flight_date);
    if (!flightDate) return;

    const basePayload = {
      flight_date: flightDate,
      is_manual_total: effectiveManual,
      total_hours: effectiveManual
        ? Number(values.total_hours ?? 0)
        : legsSum.hours,
      total_cycles: effectiveManual
        ? Number(values.total_cycles ?? 0)
        : legsSum.cycles,
      notes: values.notes?.trim() || null,
      flights: legsPayload,
    };

    try {
      if (isEditing && flightDay) {
        if (!reason.edit_reason) {
          setReasonError("Indique el motivo de la corrección.");
          return;
        }
        setReasonError(undefined);
        await updateFlightControl.mutateAsync({
          id: flightDay.id,
          company: selectedCompany.slug,
          data: { ...basePayload, ...reason },
        });
      } else {
        await createFlightControl.mutateAsync({
          company: selectedCompany.slug,
          data: {
            aircraft_id: values.aircraft_id,
            ...basePayload,
          },
        });
      }
      onClose();
    } catch (error) {
      const err = editReasonErrorFrom(error);
      if (err) setReasonError(err);
    }
  };

  const isPending =
    createFlightControl.isPending || updateFlightControl.isPending;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        {/* Cabecera: Aeronave + Fecha */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AircraftSelect
            control={form.control}
            name="aircraft_id"
            disabled={isEditing}
          />
          <FormField
            control={form.control}
            name="flight_date"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Fecha del Día</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        type="button"
                        variant="outline"
                        className={cn(
                          "w-full pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground",
                        )}
                      >
                        {field.value ? (
                          format(field.value, "PPP", { locale: es })
                        ) : (
                          <span>Seleccione una fecha</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      locale={es}
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Totales Oficiales del Día */}
        <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold">Total oficial del día</h3>
                <Badge
                  variant={hasLegs && !isManualTotal ? "secondary" : "outline"}
                  className="text-[11px] font-normal"
                >
                  {hasLegs && !isManualTotal
                    ? "Automático (suma de vuelos)"
                    : "Manual"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Este valor es el que se suma a la aeronave y a sus partes
                instaladas.
              </p>
            </div>
            {hasLegs && (
              <div className="flex items-center gap-2">
                <Switch
                  id="manual-total-switch"
                  checked={isManualTotal}
                  onCheckedChange={(checked) => {
                    form.setValue("is_manual_total", checked);
                    if (!checked) {
                      form.setValue("total_hours", legsSum.hours);
                      form.setValue("total_cycles", legsSum.cycles);
                    }
                  }}
                />
                <Label
                  htmlFor="manual-total-switch"
                  className="text-xs font-medium cursor-pointer"
                >
                  Ajustar total manualmente
                </Label>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="total_hours"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Horas totales del día</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="any"
                      min="0"
                      disabled={hasLegs && !isManualTotal}
                      className="tabular-nums"
                      onFocus={(e) => e.currentTarget.select()}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="total_cycles"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ciclos totales del día</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="any"
                      min="0"
                      disabled={hasLegs && !isManualTotal}
                      className="tabular-nums"
                      onFocus={(e) => e.currentTarget.select()}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {hasLegs && isManualTotal && (
            <div
              className={cn(
                "flex items-start gap-2 rounded-md border px-3 py-2 text-xs",
                hasLargeDiff
                  ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                  : "border-border bg-background text-muted-foreground",
              )}
            >
              {hasLargeDiff && (
                <AlertTriangle className="size-4 shrink-0 mt-0.5 text-amber-600" />
              )}
              <span>
                Suma de vuelos individuales:{" "}
                <strong className="tabular-nums">
                  {formatNumber(legsSum.hours, {
                    minDecimals: 3,
                    maxDecimals: 3,
                  })}{" "}
                  h
                </strong>{" "}
                ·{" "}
                <strong className="tabular-nums">
                  {formatNumber(legsSum.cycles)} ciclos
                </strong>
                {(diffHours !== 0 || diffCycles !== 0) && (
                  <>
                    {" "}
                    (diferencia:{" "}
                    <span className="font-medium tabular-nums">
                      {diffHours >= 0 ? `+${diffHours}` : diffHours} h
                      {diffCycles !== 0
                        ? `, ${diffCycles >= 0 ? `+${diffCycles}` : diffCycles} ciclos`
                        : ""}
                    </span>
                    )
                  </>
                )}
                {hasLargeDiff &&
                  " — Verifique que la diferencia no sea un error de captura."}
              </span>
            </div>
          )}
        </div>

        {/* Vuelos Individuales (opcional) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">
                Vuelos individuales del día (opcional)
              </h3>
              <p className="text-xs text-muted-foreground">
                Puede dejarlo vacío para registrar solo el total del día, o
                desglosar cada pierna.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={handleAddLeg}
            >
              <Plus className="size-3.5" />
              Agregar vuelo
            </Button>
          </div>

          {fields.length > 0 && (
            <div className="space-y-2">
              <div className="hidden md:grid md:grid-cols-[90px_1fr_1fr_110px_85px_75px_32px] gap-2 px-1 text-xs font-medium text-muted-foreground">
                <span>N° Vuelo</span>
                <span>Salida</span>
                <span>Destino</span>
                <span>Piloto</span>
                <span>Horas</span>
                <span>Ciclos</span>
                <span />
              </div>

              {fields.map((fieldItem, index) => (
                <div
                  key={fieldItem.id}
                  className="grid grid-cols-1 md:grid-cols-[90px_1fr_1fr_110px_85px_75px_32px] gap-2 items-start rounded-md border p-2 md:border-0 md:p-0"
                >
                  <FormField
                    control={form.control}
                    name={`flights.${index}.flight_number`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="md:hidden text-xs">
                          N° Vuelo
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="N°..."
                            className="h-8 text-sm"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`flights.${index}.origin`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="md:hidden text-xs">
                          Salida
                        </FormLabel>
                        <FormControl>
                          <AirportCombobox
                            value={field.value}
                            onChange={(code) => field.onChange(code ?? "")}
                            placeholder="Salida"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`flights.${index}.destination`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="md:hidden text-xs">
                          Destino
                        </FormLabel>
                        <FormControl>
                          <AirportCombobox
                            value={field.value}
                            onChange={(code) => field.onChange(code ?? "")}
                            placeholder="Destino"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`flights.${index}.aircraft_operator`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="md:hidden text-xs">
                          Piloto
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Piloto..."
                            className="h-8 text-sm"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`flights.${index}.flight_hours`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="md:hidden text-xs">
                          Horas
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            placeholder="0.0"
                            className="h-8 text-sm tabular-nums"
                            onFocus={(e) => e.currentTarget.select()}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`flights.${index}.flight_cycles`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="md:hidden text-xs">
                          Ciclos
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="1"
                            min="0"
                            placeholder="1"
                            className="h-8 text-sm tabular-nums"
                            onFocus={(e) => e.currentTarget.select()}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => remove(index)}
                    title="Quitar vuelo"
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Observaciones opcionales */}
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Observaciones (opcional)</FormLabel>
              <FormControl>
                <Input
                  placeholder="Ej. Ajuste por redondeo de bitácora..."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {isEditing && (
          <EditReasonFields
            value={reason}
            onChange={(next) => {
              setReason(next);
              if (next.edit_reason) setReasonError(undefined);
            }}
            error={reasonError}
          />
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditing ? "Guardar cambios" : "Registrar día"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
