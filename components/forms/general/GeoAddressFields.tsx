"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  ChevronsUpDown,
  Loader2,
  MapPin,
  X,
} from "lucide-react";
import {
  type Control,
  type FieldPath,
  type FieldValues,
  useFormContext,
  useWatch,
} from "react-hook-form";

import {
  fieldClass,
  selectTriggerClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { PanelFieldLabel } from "@/components/forms/PanelSection";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  useGeoCities,
  useGeoCountries,
  useGeoMunicipalities,
  useGeoParishes,
  useGeoStates,
  type GeoOption,
} from "@/hooks/helpers/useGeoOptions";
import { cn } from "@/lib/utils";
import type { EmployeeFormValues } from "./employeeSchema";

type GeoStepKey = "country" | "state" | "city" | "municipality" | "parish";

const STEP_META: Record<
  GeoStepKey,
  { label: string; searchPlaceholder: string; emptyLabel: string }
> = {
  country: {
    label: "País",
    searchPlaceholder: "Buscar país...",
    emptyLabel: "Sin países encontrados.",
  },
  state: {
    label: "Estado",
    searchPlaceholder: "Buscar estado...",
    emptyLabel: "Sin estados disponibles.",
  },
  city: {
    label: "Ciudad",
    searchPlaceholder: "Buscar ciudad...",
    emptyLabel: "Sin ciudades disponibles.",
  },
  municipality: {
    label: "Municipio",
    searchPlaceholder: "Buscar municipio...",
    emptyLabel: "Sin municipios disponibles.",
  },
  parish: {
    label: "Parroquia",
    searchPlaceholder: "Buscar parroquia...",
    emptyLabel: "Sin parroquias disponibles.",
  },
};

const normalizeKey = (value: string) =>
  value
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();

const isVenezuela = (country: string) => {
  const norm = normalizeKey(country);
  return norm === "VENEZUELA" || norm === "VE";
};

interface GeoLocationFieldProps<
  TFieldValues extends FieldValues = EmployeeFormValues,
> {
  control: Control<TFieldValues>;
  /** Vacío para el empleado, o `personal_references.${index}.` para una referencia. */
  prefix?: `personal_references.${number}.` | "";
  disabled?: boolean;
  /** Si es false, oculta los botones de borrar/limpiar (guardia de no vaciado). */
  clearable?: boolean;
  label?: string;
  hint?: string;
}

/**
 * Selector secuencial único de ubicación (País → Estado → Ciudad → Municipio → Parroquia).
 * Guarda los 5 campos individuales en el formulario manteniendo la UI limpia en 1 solo control.
 */
export function GeoLocationField<
  TFieldValues extends FieldValues = EmployeeFormValues,
>({
  control,
  prefix = "",
  disabled,
  clearable = true,
  label = "Ubicación",
  hint,
}: GeoLocationFieldProps<TFieldValues>) {
  const { setValue } = useFormContext<TFieldValues>();
  const [open, setOpen] = useState(false);
  const [activeStep, setActiveStep] = useState<GeoStepKey>("country");
  const [search, setSearch] = useState("");
  const [manualText, setManualText] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const countryName = `${prefix}country` as FieldPath<TFieldValues>;
  const stateName = `${prefix}state` as FieldPath<TFieldValues>;
  const cityName = `${prefix}city` as FieldPath<TFieldValues>;
  const municipalityName = `${prefix}municipality` as FieldPath<TFieldValues>;
  const parishName = `${prefix}parish` as FieldPath<TFieldValues>;

  const country = (useWatch({ control, name: countryName }) as string) ?? "";
  const state = (useWatch({ control, name: stateName }) as string) ?? "";
  const city = (useWatch({ control, name: cityName }) as string) ?? "";
  const municipality =
    (useWatch({ control, name: municipalityName }) as string) ?? "";
  const parish = (useWatch({ control, name: parishName }) as string) ?? "";

  const vzla = !country || isVenezuela(country);
  const steps: GeoStepKey[] = useMemo(
    () =>
      vzla
        ? ["country", "state", "city", "municipality", "parish"]
        : ["country", "state", "city"],
    [vzla],
  );

  const { data: countries = [], isLoading: loadingCountries } =
    useGeoCountries();
  const { data: states = [], isLoading: loadingStates } = useGeoStates(country);
  const { data: cities = [], isLoading: loadingCities } = useGeoCities(
    country,
    state,
  );
  const { data: municipalities = [], isLoading: loadingMunicipalities } =
    useGeoMunicipalities(country, state);
  const { data: parishes = [], isLoading: loadingParishes } = useGeoParishes(
    country,
    state,
    municipality,
  );

  const valuesMap: Record<GeoStepKey, string> = {
    country,
    state,
    city,
    municipality,
    parish,
  };

  const setGeoField = (name: FieldPath<TFieldValues>, val: string) =>
    setValue(name, val as never, { shouldDirty: true, shouldValidate: true });

  const resolveInitialStep = (): GeoStepKey => {
    if (!country) return "country";
    if (!state) return "state";
    if (!city) return "city";
    if (vzla && !municipality) return "municipality";
    if (vzla && !parish) return "parish";
    return vzla ? "parish" : "city";
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      const initial = resolveInitialStep();
      setActiveStep(initial);
      setSearch("");
      setManualText(valuesMap[initial] ?? "");
    }
  };

  const isStepUnlocked = (step: GeoStepKey): boolean => {
    if (step === "country") return true;
    if (step === "state") return Boolean(country);
    if (step === "city") return Boolean(country && state);
    if (step === "municipality") return Boolean(vzla && country && state);
    if (step === "parish")
      return Boolean(vzla && country && state && municipality);
    return false;
  };

  const safeActiveStep: GeoStepKey =
    steps.includes(activeStep) && isStepUnlocked(activeStep)
      ? activeStep
      : "country";

  const activeStepIndex = steps.indexOf(safeActiveStep);

  const stepConfig: { options: GeoOption[]; loading: boolean } = {
    country: { options: countries, loading: loadingCountries },
    state: { options: states, loading: loadingStates },
    city: { options: cities, loading: loadingCities },
    municipality: { options: municipalities, loading: loadingMunicipalities },
    parish: { options: parishes, loading: loadingParishes },
  }[safeActiveStep];

  const allowManualFallback =
    !vzla &&
    (safeActiveStep === "state" || safeActiveStep === "city") &&
    !stepConfig.loading &&
    stepConfig.options.length === 0;

  const focusSearchSoon = () => {
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleSelectValue = (selected: string) => {
    const clean = selected.trim().toLocaleUpperCase("es-VE");

    if (safeActiveStep === "country") {
      if (normalizeKey(clean) !== normalizeKey(country)) {
        setGeoField(countryName, clean);
        setGeoField(stateName, "");
        setGeoField(cityName, "");
        setGeoField(municipalityName, "");
        setGeoField(parishName, "");
      }
      setActiveStep("state");
      setSearch("");
      setManualText("");
      focusSearchSoon();
      return;
    }

    if (safeActiveStep === "state") {
      if (normalizeKey(clean) !== normalizeKey(state)) {
        setGeoField(stateName, clean);
        setGeoField(cityName, "");
        setGeoField(municipalityName, "");
        setGeoField(parishName, "");
      }
      setActiveStep("city");
      setSearch("");
      setManualText("");
      focusSearchSoon();
      return;
    }

    if (safeActiveStep === "city") {
      setGeoField(cityName, clean);
      if (vzla) {
        setActiveStep("municipality");
        setSearch("");
        setManualText("");
        focusSearchSoon();
      } else {
        setOpen(false);
      }
      return;
    }

    if (safeActiveStep === "municipality") {
      if (normalizeKey(clean) !== normalizeKey(municipality)) {
        setGeoField(municipalityName, clean);
        setGeoField(parishName, "");
      }
      setActiveStep("parish");
      setSearch("");
      setManualText("");
      focusSearchSoon();
      return;
    }

    if (safeActiveStep === "parish") {
      setGeoField(parishName, clean);
      setOpen(false);
    }
  };

  const handleClearAll = () => {
    setGeoField(countryName, "");
    setGeoField(stateName, "");
    setGeoField(cityName, "");
    setGeoField(municipalityName, "");
    setGeoField(parishName, "");
    setActiveStep("country");
    setSearch("");
    setManualText("");
  };

  const summaryParts = [country, state, city, municipality, parish]
    .map((p) => p.trim())
    .filter(Boolean);
  const summaryText = summaryParts.join(" · ");
  const canClear = clearable && summaryParts.length > 0 && !disabled;
  const currentValueKey = normalizeKey(valuesMap[safeActiveStep] ?? "");

  return (
    <FormField
      control={control}
      name={countryName}
      render={() => (
        <FormItem>
          <PanelFieldLabel preventClick>{label}</PanelFieldLabel>
          <div className="relative">
            <Popover open={open} onOpenChange={handleOpenChange} modal>
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        disabled={disabled}
                        className={cn(
                          selectTriggerClass,
                          "w-full justify-between px-3 font-normal",
                          canClear && "pr-14",
                          !summaryText && "text-muted-foreground",
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <MapPin className="size-3.5 shrink-0 text-muted-foreground/80" />
                          <span className="min-w-0 truncate text-left">
                            {summaryText ||
                              "Seleccione país, estado, ciudad..."}
                          </span>
                        </span>
                        <ChevronsUpDown className="ml-2 size-3.5 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                  </TooltipTrigger>
                  {summaryText && (
                    <TooltipContent side="top" className="max-w-xs text-xs">
                      {summaryText}
                    </TooltipContent>
                  )}
                </Tooltip>
              </TooltipProvider>

              <PopoverContent
                align="center"
                collisionPadding={12}
                className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] overflow-hidden p-0"
              >
                {/* Cabecera secuencial de niveles */}
                <div className="border-b border-border/70 bg-muted/35 px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {steps.map((step, idx) => {
                      const unlocked = isStepUnlocked(step);
                      const active = step === safeActiveStep;
                      const value = valuesMap[step];
                      return (
                        <div key={step} className="flex items-center gap-1">
                          {idx > 0 && (
                            <ChevronRight className="size-3 shrink-0 text-muted-foreground/50" />
                          )}
                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => {
                              setActiveStep(step);
                              setSearch("");
                              setManualText(valuesMap[step] ?? "");
                              focusSearchSoon();
                            }}
                            className={cn(
                              "max-w-32 truncate rounded-md px-1.5 py-0.5 text-xs transition-colors",
                              active
                                ? "bg-primary/12 font-semibold text-primary"
                                : value
                                  ? "bg-background/80 font-medium text-foreground hover:bg-background"
                                  : unlocked
                                    ? "text-muted-foreground hover:bg-muted hover:text-foreground"
                                    : "cursor-not-allowed text-muted-foreground/45",
                            )}
                          >
                            {value || STEP_META[step].label}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Lista buscable o entrada manual de respaldo */}
                {allowManualFallback ? (
                  <div className="space-y-2.5 p-3">
                    <p className="text-xs text-muted-foreground">
                      No hay catálogo de{" "}
                      {STEP_META[safeActiveStep].label.toLowerCase()} para{" "}
                      {country}. Puede escribirlo manualmente:
                    </p>
                    <div className="flex items-center gap-2">
                      <Input
                        value={manualText}
                        onChange={(event) => setManualText(event.target.value)}
                        placeholder={`Ej: ${STEP_META[safeActiveStep].label.toUpperCase()}`}
                        maxLength={100}
                        className={fieldClass}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            if (manualText.trim()) {
                              handleSelectValue(manualText);
                            }
                          }
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={!manualText.trim()}
                        onClick={() => handleSelectValue(manualText)}
                      >
                        Aplicar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Command shouldFilter>
                    <CommandInput
                      ref={inputRef}
                      value={search}
                      onValueChange={setSearch}
                      placeholder={STEP_META[safeActiveStep].searchPlaceholder}
                      className="h-9"
                    />
                    <CommandList className="max-h-56">
                      <CommandEmpty>
                        {stepConfig.loading ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Loader2 className="size-3.5 animate-spin" />
                            Cargando{" "}
                            {STEP_META[safeActiveStep].label.toLowerCase()}
                            ...
                          </span>
                        ) : (
                          STEP_META[safeActiveStep].emptyLabel
                        )}
                      </CommandEmpty>
                      <CommandGroup>
                        {stepConfig.options.map((opt) => {
                          const selected =
                            currentValueKey !== "" &&
                            currentValueKey === normalizeKey(opt.value);
                          return (
                            <CommandItem
                              key={opt.value}
                              value={opt.label}
                              onSelect={() => handleSelectValue(opt.value)}
                            >
                              <Check
                                className={cn(
                                  "mr-2 size-3.5 shrink-0",
                                  selected ? "opacity-100" : "opacity-0",
                                )}
                              />
                              <span className="min-w-0 truncate">
                                {opt.label}
                              </span>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                )}

                {/* Pie del selector: mismo lenguaje que DateField */}
                <div className="flex items-center justify-between gap-2 border-t bg-muted/30 px-3 py-2">
                  <div className="flex items-center gap-1">
                    {activeStepIndex > 0 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const prev = steps[activeStepIndex - 1];
                          setActiveStep(prev);
                          setSearch("");
                          setManualText(valuesMap[prev] ?? "");
                          focusSearchSoon();
                        }}
                        className="h-8 gap-1 px-2 text-muted-foreground"
                      >
                        <ArrowLeft className="size-3.5" />
                        Anterior
                      </Button>
                    ) : clearable && summaryParts.length > 0 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleClearAll}
                        className="h-8 px-2 text-muted-foreground"
                      >
                        Borrar
                      </Button>
                    ) : (
                      <span className="px-1 text-xs text-muted-foreground">
                        Paso {activeStepIndex + 1} de {steps.length}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {clearable &&
                      activeStepIndex > 0 &&
                      summaryParts.length > 0 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleClearAll}
                          className="h-8 px-2 text-muted-foreground"
                        >
                          Borrar
                        </Button>
                      )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 font-medium text-primary hover:text-primary"
                      onClick={() => setOpen(false)}
                    >
                      Listo
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            {canClear && (
              <button
                type="button"
                aria-label="Limpiar ubicación"
                onClick={handleClearAll}
                className="absolute top-1/2 right-8 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground/70 hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * Par compacto en 2 columnas (50/50): Ubicación secuencial + Dirección.
 */
export function GeoAddressFields({
  control,
  prefix = "",
  disabled,
}: {
  control: Control<EmployeeFormValues>;
  prefix?: `personal_references.${number}.` | "";
  disabled?: boolean;
}) {
  const addressName = `${prefix}address` as FieldPath<EmployeeFormValues>;

  return (
    <>
      <GeoLocationField control={control} prefix={prefix} disabled={disabled} />

      <FormField
        control={control}
        name={addressName}
        render={({ field }) => (
          <FormItem>
            <PanelFieldLabel>Dirección</PanelFieldLabel>
            <FormControl>
              <Input
                placeholder="Calle, urbanización, edificio o n.º de casa"
                autoComplete={prefix === "" ? "street-address" : "off"}
                maxLength={255}
                disabled={disabled}
                className={fieldClass}
                {...field}
                value={(field.value as string) ?? ""}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}
