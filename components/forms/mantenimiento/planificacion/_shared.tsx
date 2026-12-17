"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  Control,
  FieldErrors,
  UseFormReturn,
  useFormContext,
  useWatch,
} from "react-hook-form";
import { format } from "date-fns";
import { toast } from "sonner";
import { Calendar as CalendarIcon, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useGetMaintenanceAircrafts } from "@/hooks/mantenimiento/planificacion/useGetMaintenanceAircrafts";
import { useGetMaintenanceProviders } from "@/hooks/mantenimiento/planificacion/useGetMaintenanceProviders";
import { useGetCatalogManuals } from "@/hooks/mantenimiento/catalogo/useGetCatalogManuals";
import { MaintenanceAircraftPart, PartCounterSource } from "@/types";
import { comparePartsByOrder, partTypeLabel } from "@/lib/maintenancePartTypes";
import { SearchableSelect, fieldClass, hintClass, labelClass } from "./_theme";
import { companyNow } from "@/lib/date";

/**
 * Campos que comparten los formularios de Control de Mantenimiento y de
 * Control de Componentes — misma aeronave, mismos proveedores, mismo
 * catálogo de manuales, misma fecha compacta.
 */

export function AircraftSelect({
  control,
  name,
  excludeIds = [],
  hint = "Solo se listan las que aún no tienen un control.",
  locked = false,
}: {
  control: Control<any>;
  name: string;
  excludeIds?: string[];
  hint?: string;
  locked?: boolean;
}) {
  const { selectedCompany } = useCompanyStore();
  const {
    data: aircrafts,
    isLoading,
    isError,
  } = useGetMaintenanceAircrafts(selectedCompany?.slug);

  // La aeronave actualmente seleccionada siempre puede mostrarse (por eso el
  // lookup usa la lista completa); solo se excluyen del desplegable las que
  // ya tienen otro control.
  const selectableAircrafts = useMemo(
    () =>
      (aircrafts ?? [])
        .filter((a) => !excludeIds.includes(String(a.id)))
        .map((a) => ({ ...a, name: a.acronym })),
    [aircrafts, excludeIds],
  );

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="w-full">
          <FormLabel className={labelClass}>Aeronave</FormLabel>
          <SearchableSelect
            options={selectableAircrafts}
            value={field.value}
            loading={isLoading}
            disabled={isError || locked}
            placeholder="Elige la aeronave..."
            searchPlaceholder="Busque una aeronave..."
            emptyLabel="No se ha encontrado ninguna aeronave."
            onSelect={(aircraft) => field.onChange(aircraft.id.toString())}
          />
          <FormDescription className={hintClass}>
            {locked
              ? "La aeronave no se puede cambiar una vez creado el control."
              : hint}
          </FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * Propone "Control de <Tipo> <MATRÍCULA>" como título al elegir la aeronave.
 *
 * Es una sugerencia, no un valor impuesto: solo escribe si el campo está
 * vacío o si todavía tiene la sugerencia de la aeronave anterior, así un
 * título que el usuario escribió a mano nunca se pisa al cambiar de aeronave.
 * En edición arranca con el título ya guardado como "última sugerencia" solo
 * si coincide con la fórmula; si no, se respeta desde el primer render.
 */
export function useSuggestedControlTitle(
  form: UseFormReturn<any>,
  controlLabel: string,
) {
  const { control, setValue, getValues } = form;
  const { selectedCompany } = useCompanyStore();
  const { data: aircrafts } = useGetMaintenanceAircrafts(selectedCompany?.slug);
  const aircraftId = useWatch({ control, name: "aircraft_id" }) as string;

  const buildTitle = (acronym: string) =>
    `Control de ${controlLabel} ${acronym}`;

  // Se compara contra la fórmula, no contra la matrícula suelta: así el
  // título guardado de un control existente cuenta como sugerencia y se
  // actualiza al cambiar de aeronave, igual que uno recién generado.
  const lastSuggestion = useRef<string | null>(
    (() => {
      const current = (getValues("title") as string)?.trim();
      if (!current) return null;
      return /^Control de .+ \S+$/.test(current) ? current : null;
    })(),
  );

  useEffect(() => {
    const acronym = aircrafts?.find(
      (a) => String(a.id) === aircraftId,
    )?.acronym;
    if (!acronym) return;

    const current = ((getValues("title") as string) ?? "").trim();
    if (current && current !== lastSuggestion.current) return;

    const suggestion = buildTitle(acronym);
    if (current === suggestion) return;

    lastSuggestion.current = suggestion;
    setValue("title", suggestion, { shouldValidate: true, shouldDirty: true });
    // setValue/getValues no son estables en RHF; basta con reaccionar al
    // cambio de aeronave y a la llegada de la lista.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aircraftId, aircrafts, controlLabel]);
}

// Input de texto normal (sin flechitas ni scroll-cambia-el-valor de
// type="number") que solo deja escribir dígitos y un punto decimal.
export function NumericInput({
  value,
  onChange,
  onBlur,
  name,
  className,
  placeholder,
}: {
  value: unknown;
  onChange: (value: string) => void;
  onBlur?: () => void;
  name?: string;
  className?: string;
  placeholder?: string;
}) {
  return (
    <Input
      type="text"
      inputMode="decimal"
      placeholder={placeholder}
      className={className}
      name={name}
      value={(value as string) ?? ""}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === "" || /^\d*\.?\d*$/.test(raw)) {
          onChange(raw);
        }
      }}
      onBlur={onBlur}
    />
  );
}

/** Rótulo de un campo dentro de la fila de un ítem (cada ítem lleva los suyos). */
export const itemLabelClass =
  "block truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground/70";

/**
 * La fecha del último cumplimiento solo es obligatoria con un límite en días
 * (es el único dato de ese cálculo). En horas o ciclos el reloj parte de la
 * lectura con que arrancó el período y la fecha es informativa: se carga si se
 * conoce y si no se deja vacía. Mismo criterio que AppliedDateRule en el backend.
 */
export function requiresAppliedDate(
  intervals: { counting_method?: string }[] | undefined,
): boolean {
  return (intervals ?? []).some((i) => i.counting_method === "DAYS");
}

export const APPLIED_DATE_REQUIRED_MESSAGE =
  "Un límite en días corre desde la fecha del último cumplimiento: indíquela";

export const APPLIED_DATE_OPTIONAL_HINT =
  "Opcional: con límites en horas o ciclos el cálculo parte de la lectura. Con un límite en días la fecha es obligatoria.";

export function CompactDateField({
  control,
  name,
  label,
}: {
  control: Control<any>;
  name: string;
  label?: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={label ? "space-y-1" : "space-y-0"}>
          {label && <FormLabel className={itemLabelClass}>{label}</FormLabel>}
          <Popover>
            <PopoverTrigger asChild>
              <FormControl>
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    fieldClass,
                    "w-full justify-start px-2.5 font-normal hover:shadow-none",
                    !field.value && "text-muted-foreground",
                  )}
                >
                  <CalendarIcon className="mr-1.5 size-3.5 shrink-0 opacity-60" />
                  <span className="truncate">
                    {field.value ? format(field.value, "dd/MM/yy") : "Fecha"}
                  </span>
                </Button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent
              className="w-auto overflow-hidden rounded-xl border-slate-400/60 p-0 shadow-lg dark:border-slate-600/60"
              align="start"
            >
              <Calendar
                mode="single"
                selected={field.value}
                onSelect={field.onChange}
                disabled={(date) =>
                  date > companyNow() || date < new Date("1900-01-01")
                }
                captionLayout="dropdown"
                startMonth={new Date(1900, 0)}
                endMonth={new Date(new Date().getFullYear(), 11)}
                autoFocus
              />
            </PopoverContent>
          </Popover>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * Umbral de alerta propio de una fila. Vacío hereda el porcentaje general del
 * control, que se muestra como placeholder.
 *
 * Con `follows`, el campo trae el valor escrito en vez de vacío y sigue al
 * general mientras nadie lo toque a mano: al mover el % del control se
 * actualizan las filas que aún tenían el valor heredado, y las editadas
 * quedan como están.
 */
export function RemainingPercentageField({
  control,
  name,
  follows = false,
}: {
  control: Control<any>;
  name: string;
  follows?: boolean;
}) {
  const { setValue, getValues } = useFormContext<any>();
  const controlPercentage = useWatch({ control, name: "remaining_percentage" });

  // Se compara contra el valor general anterior, no contra el actual: así se
  // distingue "quedó heredado" de "lo escribió el usuario, y da igual".
  const previousControlPercentage = useRef(controlPercentage);
  useEffect(() => {
    if (!follows) return;

    const previous = previousControlPercentage.current;
    previousControlPercentage.current = controlPercentage;
    if (previous === controlPercentage) return;

    const current = getValues(name);
    const wasInherited =
      current === undefined ||
      current === "" ||
      String(current) === String(previous);

    if (wasInherited) {
      // shouldDirty: en edición este campo termina con un valor distinto al
      // guardado, y el formulario exige motivo de corrección según isDirty.
      setValue(name, controlPercentage, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    // setValue/getValues no son estables en RHF.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlPercentage, follows, name]);

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="space-y-0">
          <FormControl>
            <div className="relative">
              <NumericInput
                className={cn(fieldClass, "pr-6")}
                placeholder={
                  controlPercentage != null ? String(controlPercentage) : ""
                }
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
              />
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                %
              </span>
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

const NEVER_PERFORMED_OPTION_ID = "__NEVER_PERFORMED__";
const NEVER_PERFORMED_OPTION = {
  id: NEVER_PERFORMED_OPTION_ID,
  name: "A realizar (nunca realizado)",
};

/**
 * Con `neverPerformedName` el selector ofrece, arriba de las entidades, la
 * opción "A realizar": el ítem nunca se ha realizado, así que no hay entidad y
 * la fecha y lecturas son solo el punto desde el que corre el límite. Elegirla
 * prende ese campo booleano y vacía la entidad; elegir una entidad lo apaga.
 * Solo para los tipos de ítem donde la entidad es obligatoria (ver ProviderState
 * en el backend); en los demás, vacío significa "no lleva entidad".
 */
export function ProviderSelect({
  control,
  name,
  label,
  neverPerformedName,
}: {
  control: Control<any>;
  name: string;
  label?: string;
  neverPerformedName?: string;
}) {
  const { selectedCompany } = useCompanyStore();
  const { setValue } = useFormContext<any>();
  const { data: providers, isLoading } = useGetMaintenanceProviders(
    selectedCompany?.slug,
  );
  // Sin `neverPerformedName` se observa el propio campo (no vale un nombre vacío:
  // useWatch observaría todo el formulario) y el resultado se descarta.
  const watched = useWatch({ control, name: neverPerformedName ?? name });
  const neverPerformed = neverPerformedName ? watched === true : false;
  const options = useMemo<{ id: number | string; name: string }[]>(
    () =>
      neverPerformedName
        ? [NEVER_PERFORMED_OPTION, ...(providers ?? [])]
        : (providers ?? []),
    [providers, neverPerformedName],
  );

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem
          className={cn("min-w-0 flex-1", label ? "space-y-1" : "space-y-0")}
        >
          {label && <FormLabel className={itemLabelClass}>{label}</FormLabel>}
          <SearchableSelect
            options={options}
            value={neverPerformed ? NEVER_PERFORMED_OPTION_ID : field.value}
            loading={isLoading}
            placeholder="Seleccione..."
            searchPlaceholder="Buscar entidad..."
            emptyLabel="No se encontró ninguna entidad."
            renderLabel={(option) =>
              option.id === NEVER_PERFORMED_OPTION_ID ? (
                <span className="italic">{option.name}</span>
              ) : (
                option.name
              )
            }
            onSelect={(provider) => {
              const isNeverPerformed =
                provider.id === NEVER_PERFORMED_OPTION_ID;
              if (neverPerformedName) {
                setValue(neverPerformedName, isNeverPerformed, {
                  shouldDirty: true,
                  shouldValidate: true,
                });
              }
              field.onChange(isNeverPerformed ? "" : String(provider.id));
            }}
          />
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * Elige un manual del catálogo y llena reference_manual con su nombre (sigue
 * editable a mano después) — el catálogo ayuda a llenar, nunca reemplaza el
 * texto libre. Espera los campos `maintenance_catalog_manual_id` y
 * `reference_manual` en el formulario que lo monta.
 */
export function CatalogManualField({
  control,
  aircraftId,
}: {
  control: Control<any>;
  aircraftId?: string;
}) {
  const { setValue } = useFormContext<any>();
  const { selectedCompany } = useCompanyStore();
  const manualId = useWatch({ control, name: "maintenance_catalog_manual_id" });
  const { data: manuals, isLoading } = useGetCatalogManuals(
    selectedCompany?.slug,
    {
      status: "ACTIVE",
      aircraftId,
    },
  );

  return (
    <FormItem className="w-full">
      <FormLabel className={labelClass}>Manual del Catálogo</FormLabel>
      <div className="flex items-center gap-1">
        <SearchableSelect
          options={manuals ?? []}
          value={manualId ? String(manualId) : undefined}
          loading={isLoading}
          placeholder="Elegir del catálogo (opcional)..."
          searchPlaceholder="Buscar manual..."
          emptyLabel={
            aircraftId
              ? "Ningún manual del catálogo tiene servicios asignados a esta aeronave."
              : "Seleccione primero una aeronave para filtrar."
          }
          onSelect={(manual) => {
            setValue("maintenance_catalog_manual_id", manual.id as number, {
              shouldValidate: true,
            });
            setValue("reference_manual", manual.name, { shouldValidate: true });
          }}
        />
        {manualId && (
          <TooltipProvider disableHoverableContent>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0 text-muted-foreground/70 hover:text-destructive"
                  onClick={() =>
                    setValue("maintenance_catalog_manual_id", undefined, {
                      shouldValidate: true,
                    })
                  }
                >
                  <X className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Desvincular del catálogo (conserva el texto)
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
      <FormDescription className={hintClass}>
        Si el manual está cargado en el catálogo del Sistema, el nombre y los
        servicios/certificados del selector se acotan a él.
      </FormDescription>
    </FormItem>
  );
}

/** Valor centinela del select de conjunto: "Fuselaje" = la aeronave misma (aircraft_part_id null). */
export const FUSELAGE = "__fuselage__";

/**
 * `label` es el texto de una línea que usan los selects de conjunto padre;
 * `typeLabel`, `name` y `serial` son las mismas partes por separado, para las
 * tarjetas de selección de dos líneas (tipo arriba, identidad + serial
 * abajo) — dos partes del mismo tipo y modelo ("Motor 1", "Motor 2") solo se
 * distinguen por su serial.
 */
export type ParentOption = {
  id: string;
  label: string;
  typeLabel: string;
  name: string;
  serial?: string;
  hasTso?: boolean;
};

/**
 * "Fuselaje" más las partes asignadas a la aeronave, numeradas por tipo
 * ("Motor 1 - serial", "Motor 2 - serial") igual que en el Control de
 * Mantenimiento — el contador de la parte elegida es la referencia del cálculo.
 */
export function useParentOptions(aircraftId?: string): ParentOption[] {
  const { selectedCompany } = useCompanyStore();
  const { data: aircrafts } = useGetMaintenanceAircrafts(selectedCompany?.slug);

  return useMemo(() => {
    const aircraft = aircrafts?.find((a) => String(a.id) === aircraftId);
    const parts = (aircraft?.aircraft_assignments ?? [])
      .map((assignment) => ({
        ...assignment.aircraft_part,
        current_assignment: { part_order: assignment.part_order },
      }))
      .filter((part) => !!part.id)
      .sort(comparePartsByOrder);

    const counters: Record<string, number> = {};
    return [
      { id: FUSELAGE, label: "Fuselaje", typeLabel: "", name: "Fuselaje" },
      ...parts.map((part) => {
        const type = (part.type ?? "").toUpperCase();
        counters[type] = (counters[type] ?? 0) + 1;
        const typeLabel = `${partTypeLabel(part.type)} ${counters[type]}`;
        return {
          id: String(part.id),
          // El select conserva el texto con serial que ya mostraba.
          label: `${typeLabel}${part.serial ? ` - ${part.serial}` : ""}`,
          typeLabel,
          name: part.part_name || part.part_number,
          serial: part.serial || undefined,
          hasTso: partHasTso(part),
        };
      }),
    ];
  }, [aircrafts, aircraftId]);
}

type FirstError = { path: string; message: string };

function firstFieldError(
  node: unknown,
  path: string[] = [],
): FirstError | null {
  if (!node || typeof node !== "object") return null;
  const { message } = node as { message?: unknown };
  if (typeof message === "string" && message && path.length) {
    return { path: path.join("."), message };
  }
  for (const [key, child] of Object.entries(node)) {
    if (key === "ref" || key === "message" || key === "type") continue;
    const found = firstFieldError(child, [...path, key]);
    if (found) return found;
  }
  return null;
}

/**
 * Segundo argumento de `form.handleSubmit` en los formularios de control.
 * Son largos y con secciones de filas: un campo inválido suele quedar fuera de
 * pantalla, y sin esto "Guardar" parecía no hacer nada. Avisa, dice dónde y
 * lleva el foco al primer campo con error.
 */
export function notifyInvalidForm<T extends Record<string, any>>(
  form: UseFormReturn<T>,
) {
  return (errors: FieldErrors<T>) => {
    console.warn("[Formulario de control] Validación fallida:", errors);
    const first = firstFieldError(errors);
    toast.error("¡Ops! Faltan datos o hay valores inválidos", {
      description: first?.message ?? "Revise los campos marcados en rojo.",
    });
    if (first) {
      try {
        form.setFocus(first.path as never);
      } catch {
        // El campo no tiene un ref enfocable (selector, fecha): el mensaje del
        // toast y el texto en rojo bajo el campo bastan.
      }
    }
  };
}

const APPLICATION_KEYS = [
  "applied_date",
  "never_performed",
  "maintenance_provider_id",
  "action",
  "initial_value",
  "consumed_at_event",
];

/**
 * Si el usuario tocó algo de la APLICACIÓN vigente de un ítem existente
 * (fecha, quién la hizo, acción, lecturas). `dirty` es su rama de
 * `formState.dirtyFields`. Si no la tocó, el envío no la lleva y el backend
 * deja intacto el cumplimiento que ya tenía, en vez de reescribirlo con lo
 * mismo (o de exigir lecturas que ese cumplimiento nunca guardó).
 */
export function applicationEdited(dirty: unknown): boolean {
  if (!dirty || typeof dirty !== "object") return false;
  return Object.entries(dirty).some(([key, value]) =>
    APPLICATION_KEYS.includes(key)
      ? value === true || applicationEdited(value)
      : applicationEdited(value),
  );
}

/**
 * Quita del envío la aplicación de un ítem existente que el usuario no tocó
 * (ver applicationEdited). Lo nuevo y lo editado viaja completo.
 */
export function withoutUnchangedApplication<
  T extends {
    id?: number;
    applied_date?: string;
    intervals?: { initial_value?: number }[];
  },
>(item: T, dirty: unknown): T {
  if (item.id === undefined || applicationEdited(dirty)) return item;
  return {
    ...item,
    applied_date: undefined,
    intervals: item.intervals?.map((interval) => ({
      ...interval,
      initial_value: undefined,
    })),
  };
}

/** Rama `index` de una lista de `dirtyFields` (que son arrays de objetos). */
export function dirtyAt(list: unknown, index: number): unknown {
  return Array.isArray(list) ? list[index] : undefined;
}

export function partHasTso(
  part: MaintenanceAircraftPart | null | undefined,
): boolean {
  if (!part) return false;
  return part.time_since_overhaul != null || part.cycles_since_overhaul != null;
}

export function partCountersFor(
  part: MaintenanceAircraftPart | null | undefined,
  source: PartCounterSource = "TSN",
): { hours: number; cycles: number } {
  if (!part) return { hours: 0, cycles: 0 };
  const useTso = source === "TSO";
  return {
    hours: Number(
      useTso ? (part.time_since_overhaul ?? 0) : (part.time_since_new ?? 0),
    ),
    cycles: Number(
      useTso ? (part.cycles_since_overhaul ?? 0) : (part.cycles_since_new ?? 0),
    ),
  };
}

export function counterSourcePrefix(
  item: {
    aircraft_part_id?: number | string | null;
    counter_source?: PartCounterSource;
    intervals?: { counting_method: string }[];
  },
  unit?: string,
): string | null {
  if (!item.aircraft_part_id) return null;
  const method = unit ?? item.intervals?.[0]?.counting_method;
  if (method !== "HOURS" && method !== "CYCLES") return null;
  const isTso = item.counter_source === "TSO";
  if (method === "HOURS") return isTso ? "TSO" : "TSN";
  return isTso ? "CSO" : "CSN";
}

/**
 * Switch píldora TSN / TSO (o CSN / CSO según las unidades del ítem) para
 * ítems asociados a una parte (motor, hélice, APU).
 * Cuando `lockedToTso` está activo (ej. OVERHAUL en Control de Componentes),
 * fija el valor en TSO/CSO y explica el motivo en el subtexto.
 */
export function CounterSourceSwitch({
  value = "TSN",
  onChange,
  units,
  hasTso = true,
  lockedToTso = false,
  lockedReason = "Los overhaul sobre una parte se miden contra TSO / CSO.",
  labelStyle = "item",
}: {
  value?: PartCounterSource;
  onChange: (next: PartCounterSource) => void;
  units?: string[];
  hasTso?: boolean;
  lockedToTso?: boolean;
  lockedReason?: string;
  labelStyle?: "item" | "field";
}) {
  const hasHours = units ? units.includes("HOURS") : true;
  const hasCycles = units ? units.includes("CYCLES") : true;

  if (!hasHours && !hasCycles) return null;

  const tsnLabel =
    hasHours && hasCycles ? "TSN / CSN" : hasHours ? "TSN" : "CSN";
  const tsoLabel =
    hasHours && hasCycles ? "TSO / CSO" : hasHours ? "TSO" : "CSO";

  const effective: PartCounterSource = lockedToTso ? "TSO" : value;

  return (
    <FormItem className="w-full space-y-1">
      <FormLabel
        className={labelStyle === "item" ? itemLabelClass : labelClass}
      >
        Contador
      </FormLabel>
      <div
        role="group"
        aria-label="Contador de referencia"
        className={cn(
          "grid h-11 w-full grid-cols-2 items-center gap-1 rounded-lg border border-slate-400/60 bg-background/60 p-1 backdrop-blur-md dark:border-slate-600/60",
          hasHours && hasCycles ? "text-[11px]" : "text-xs",
          labelStyle === "field" && "max-w-56",
        )}
      >
        {(["TSN", "TSO"] as const).map((option) => {
          const active = effective === option;
          const disabled =
            (lockedToTso && option === "TSN") ||
            (option === "TSO" && !hasTso && !lockedToTso);

          return (
            <button
              key={option}
              type="button"
              disabled={disabled}
              onClick={() => onChange(option)}
              className={cn(
                "flex h-full items-center justify-center rounded-md px-1.5 font-medium whitespace-nowrap transition-colors",
                active
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
                disabled && "cursor-not-allowed opacity-45",
              )}
            >
              {option === "TSN" ? tsnLabel : tsoLabel}
            </button>
          );
        })}
      </div>

      {lockedToTso && <p className={hintClass}>{lockedReason}</p>}
      {!lockedToTso && !hasTso && (
        <p className={hintClass}>
          Sin {tsoLabel} registrado; se usa {tsnLabel}.
        </p>
      )}
    </FormItem>
  );
}
