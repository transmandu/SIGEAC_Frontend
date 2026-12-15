"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, Loader2, X } from "lucide-react";
import {
  type Control,
  type FieldPath,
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
  useGeoCities,
  useGeoCountries,
  useGeoMunicipalities,
  useGeoParishes,
  useGeoStates,
  type GeoOption,
} from "@/hooks/helpers/useGeoOptions";
import { uppercaseOnBlur } from "@/lib/form-normalize";
import { cn } from "@/lib/utils";
import type { EmployeeFormValues } from "./employeeSchema";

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

function GeoCombobox({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyLabel,
  loading,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  options: GeoOption[];
  placeholder: string;
  searchPlaceholder: string;
  emptyLabel: string;
  loading?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const canClear = Boolean(value) && !disabled;
  const valueKey = normalizeKey(value);

  return (
    <div className="relative">
      <Popover open={open} onOpenChange={setOpen} modal>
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
              !value && "text-muted-foreground",
            )}
          >
            <span className="min-w-0 truncate text-left">
              {value || placeholder}
            </span>
            {loading ? (
              <Loader2 className="ml-2 size-3.5 shrink-0 animate-spin opacity-60" />
            ) : (
              <ChevronsUpDown className="ml-2 size-3.5 shrink-0 opacity-50" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="center"
          collisionPadding={12}
          className="w-(--radix-popover-trigger-width) min-w-52 max-w-[calc(100vw-2rem)] overflow-hidden p-0"
        >
          <Command>
            <CommandInput placeholder={searchPlaceholder} className="h-9" />
            <CommandList>
              <CommandEmpty>
                {loading ? "Cargando..." : emptyLabel}
              </CommandEmpty>
              <CommandGroup>
                {options.map((opt) => {
                  const selected =
                    valueKey !== "" && valueKey === normalizeKey(opt.value);
                  return (
                    <CommandItem
                      key={opt.value}
                      value={opt.label}
                      onSelect={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 size-3.5 shrink-0",
                          selected ? "opacity-100" : "opacity-0",
                        )}
                      />
                      <span className="min-w-0 truncate">{opt.label}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {canClear && (
        <button
          type="button"
          aria-label="Limpiar selección"
          onClick={() => onChange("")}
          className="absolute top-1/2 right-8 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground/70 hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

interface GeoAddressFieldsProps {
  control: Control<EmployeeFormValues>;
  /** Vacío para dirección del empleado, o `personal_references.${index}.` para una referencia. */
  prefix?: `personal_references.${number}.` | "";
  disabled?: boolean;
}

/**
 * Campos de ubicación en cascada (País -> Estado -> Ciudad / Municipio -> Parroquia)
 * y Dirección en una cuadrícula 50/50.
 */
export function GeoAddressFields({
  control,
  prefix = "",
  disabled,
}: GeoAddressFieldsProps) {
  const { setValue } = useFormContext<EmployeeFormValues>();

  const countryName = `${prefix}country` as FieldPath<EmployeeFormValues>;
  const stateName = `${prefix}state` as FieldPath<EmployeeFormValues>;
  const cityName = `${prefix}city` as FieldPath<EmployeeFormValues>;
  const municipalityName =
    `${prefix}municipality` as FieldPath<EmployeeFormValues>;
  const parishName = `${prefix}parish` as FieldPath<EmployeeFormValues>;
  const addressName = `${prefix}address` as FieldPath<EmployeeFormValues>;

  const country = (useWatch({ control, name: countryName }) as string) ?? "";
  const state = (useWatch({ control, name: stateName }) as string) ?? "";
  const municipality =
    (useWatch({ control, name: municipalityName }) as string) ?? "";

  const { data: countries = [], isLoading: loadingCountries } =
    useGeoCountries();
  const { data: states = [], isLoading: loadingStates } =
    useGeoStates(country);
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

  const vzla = isVenezuela(country);
  const useStateSelect =
    vzla || !country || loadingStates || states.length > 0;
  const useCitySelect = vzla || !state || loadingCities || cities.length > 0;
  const clearField = (name: FieldPath<EmployeeFormValues>) =>
    setValue(name, "" as never, { shouldDirty: true });

  return (
    <>
      <FormField
        control={control}
        name={countryName}
        render={({ field }) => (
          <FormItem>
            <PanelFieldLabel preventClick>País</PanelFieldLabel>
            <FormControl>
              <GeoCombobox
                value={(field.value as string) ?? ""}
                onChange={(next) => {
                  if ((next || "") !== ((field.value as string) || "")) {
                    field.onChange(next);
                    clearField(stateName);
                    clearField(cityName);
                    clearField(municipalityName);
                    clearField(parishName);
                  }
                }}
                options={countries}
                placeholder="Seleccione un país"
                searchPlaceholder="Buscar país..."
                emptyLabel="Sin resultados."
                loading={loadingCountries}
                disabled={disabled}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name={stateName}
        render={({ field }) => (
          <FormItem>
            <PanelFieldLabel preventClick={useStateSelect}>
              Estado
            </PanelFieldLabel>
            <FormControl>
              {useStateSelect ? (
                <GeoCombobox
                  value={(field.value as string) ?? ""}
                  onChange={(next) => {
                    if ((next || "") !== ((field.value as string) || "")) {
                      field.onChange(next);
                      clearField(cityName);
                      clearField(municipalityName);
                      clearField(parishName);
                    }
                  }}
                  options={states}
                  placeholder={
                    country
                      ? "Seleccione un estado"
                      : "Seleccione un país primero"
                  }
                  searchPlaceholder="Buscar estado..."
                  emptyLabel="Sin estados disponibles."
                  loading={loadingStates}
                  disabled={disabled || !country}
                />
              ) : (
                <Input
                  placeholder="Opcional"
                  autoComplete="off"
                  maxLength={100}
                  disabled={disabled}
                  className={fieldClass}
                  {...field}
                  value={(field.value as string) ?? ""}
                  onBlur={uppercaseOnBlur(field)}
                />
              )}
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name={cityName}
        render={({ field }) => (
          <FormItem>
            <PanelFieldLabel preventClick={useCitySelect}>
              Ciudad
            </PanelFieldLabel>
            <FormControl>
              {useCitySelect ? (
                <GeoCombobox
                  value={(field.value as string) ?? ""}
                  onChange={field.onChange}
                  options={cities}
                  placeholder={
                    state
                      ? "Seleccione una ciudad"
                      : "Seleccione un estado primero"
                  }
                  searchPlaceholder="Buscar ciudad..."
                  emptyLabel="Sin ciudades disponibles."
                  loading={loadingCities}
                  disabled={disabled || !state}
                />
              ) : (
                <Input
                  placeholder="Opcional"
                  autoComplete="off"
                  maxLength={100}
                  disabled={disabled}
                  className={fieldClass}
                  {...field}
                  value={(field.value as string) ?? ""}
                  onBlur={uppercaseOnBlur(field)}
                />
              )}
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name={municipalityName}
        render={({ field }) => (
          <FormItem>
            <PanelFieldLabel preventClick={vzla || !country}>
              Municipio
            </PanelFieldLabel>
            <FormControl>
              {vzla || !country ? (
                <GeoCombobox
                  value={(field.value as string) ?? ""}
                  onChange={(next) => {
                    if ((next || "") !== ((field.value as string) || "")) {
                      field.onChange(next);
                      clearField(parishName);
                    }
                  }}
                  options={municipalities}
                  placeholder={
                    state
                      ? "Seleccione un municipio"
                      : "Seleccione un estado primero"
                  }
                  searchPlaceholder="Buscar municipio..."
                  emptyLabel="Sin municipios disponibles."
                  loading={loadingMunicipalities}
                  disabled={disabled || !state}
                />
              ) : (
                <Input
                  placeholder="Opcional"
                  autoComplete="off"
                  maxLength={100}
                  disabled={disabled}
                  className={fieldClass}
                  {...field}
                  value={(field.value as string) ?? ""}
                  onBlur={uppercaseOnBlur(field)}
                />
              )}
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name={parishName}
        render={({ field }) => (
          <FormItem>
            <PanelFieldLabel preventClick={vzla || !country}>
              Parroquia
            </PanelFieldLabel>
            <FormControl>
              {vzla || !country ? (
                <GeoCombobox
                  value={(field.value as string) ?? ""}
                  onChange={field.onChange}
                  options={parishes}
                  placeholder={
                    municipality
                      ? "Seleccione una parroquia"
                      : "Seleccione un municipio primero"
                  }
                  searchPlaceholder="Buscar parroquia..."
                  emptyLabel="Sin parroquias disponibles."
                  loading={loadingParishes}
                  disabled={disabled || !municipality}
                />
              ) : (
                <Input
                  placeholder="Opcional"
                  autoComplete="off"
                  maxLength={100}
                  disabled={disabled}
                  className={fieldClass}
                  {...field}
                  value={(field.value as string) ?? ""}
                  onBlur={uppercaseOnBlur(field)}
                />
              )}
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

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
