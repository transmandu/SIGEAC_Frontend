"use client";

import { Check, ChevronsUpDown, Hash, Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { useWatch, type Control, type UseFormReturn } from "react-hook-form";
import { Switch } from "@/components/ui/switch";

import { CreateManufacturerDialog } from "@/components/dialogs/general/CreateManufacturerDialog";
import { CreateBatchDialog } from "@/components/dialogs/mantenimiento/almacen/CreateBatchDialog";
import { MultiInputField } from "@/components/misc/MultiInputField";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Batch, Manufacturer } from "@/types";

import {
  FieldLabelRow,
  FormSection,
  fieldClass,
  hintClass,
  labelClass,
  triggerButtonClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";

/** Combobox con buscador; los tres selectores de la sección comparten forma. */
export const SearchableSelect = <
  T extends { id: number | string; name: string },
>({
  options,
  value,
  onSelect,
  placeholder,
  searchPlaceholder,
  emptyLabel,
  loading,
  disabled,
  renderLabel,
  searchText,
}: {
  options?: T[];
  value?: string;
  onSelect: (option: T) => void;
  placeholder: string;
  searchPlaceholder: string;
  emptyLabel: string;
  loading?: boolean;
  disabled?: boolean;
  renderLabel?: (option: T) => React.ReactNode;
  searchText?: (option: T) => string;
}) => {
  const [open, setOpen] = useState(false);
  const selected = options?.find((option) => `${option.id}` === value);

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <FormControl>
          <Button
            type="button"
            disabled={disabled}
            variant="outline"
            role="combobox"
            className={cn(
              triggerButtonClass,
              !value && "text-muted-foreground",
            )}
          >
            {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
            <span className="truncate">
              {selected ? selected.name : placeholder}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </FormControl>
      </PopoverTrigger>
      {/* Al ancho del disparador: un desplegable más angosto o más ancho
                que su campo no se lee como parte de él. */}
      <PopoverContent
        matchTriggerWidth
        align="start"
        sideOffset={6}
        // `overflow-hidden` recorta el Command interior, que trae fondo
        // propio y esquinas más cerradas: sin él tapa el redondeo.
        className="overflow-hidden rounded-xl border-slate-400/60 p-0 shadow-lg dark:border-slate-600/60"
      >
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList className="max-h-60 overflow-y-auto">
            <CommandEmpty className="p-2 text-center text-xs">
              {emptyLabel}
            </CommandEmpty>
            <CommandGroup>
              {options?.map((option) => (
                <CommandItem
                  key={option.id}
                  value={
                    searchText
                      ? searchText(option)
                      : `${option.name} ${option.id}`
                  }
                  onSelect={() => {
                    onSelect(option);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4 shrink-0",
                      `${option.id}` === value ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {renderLabel ? renderLabel(option) : option.name}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

const upper = (value?: string) => value?.trim().toUpperCase() ?? "";

/**
 * Identificación del artículo: los campos que toda categoría comparte.
 *
 * Cada formulario añade después lo suyo (calibración, life limit, cantidades).
 */
export const IdentificationSection = ({
  form,
  batches,
  batchesLoading,
  manufacturers,
  manufacturersLoading,
  batchLabel,
  batchCategory,
  onBatchCreated,
  purchaseOrderLocked,
  manufacturerRequired,
  disabled,
  /** Campos propios de la categoría, dentro del mismo grid. */
  children,
  identifiers,
}: {
  form: UseFormReturn<any>;
  batches?: Batch[];
  batchesLoading?: boolean;
  manufacturers?: Manufacturer[];
  manufacturersLoading?: boolean;
  batchLabel: string;
  batchCategory: string;
  onBatchCreated?: (batchName: string) => void | Promise<void>;
  purchaseOrderLocked?: boolean;
  /** Solo las herramientas lo exigen: en el resto el fabricante es opcional. */
  manufacturerRequired?: boolean;
  disabled?: boolean;
  children?: React.ReactNode;
  /**
   * Campos que acumulan varios valores (seriales). Van en la fila final junto
   * a los números de parte alternos, con los que comparten forma.
   */
  identifiers?: React.ReactNode;
}) => {
  const control: Control<any> = form.control;
  const isPma = Boolean(useWatch({ control, name: "is_pma" }));

  return (
    <FormSection
      icon={Hash}
      title="Identificación"
      hint="Con qué datos se reconoce el artículo en el inventario."
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <FormField
          control={control}
          name="part_number"
          render={({ field, fieldState }) => (
            <FormItem className="w-full">
              <FieldLabelRow>
                <FormLabel className={labelClass}>
                  Nro. de parte
                  <RequiredIndicator invalid={!!fieldState.error} />
                </FormLabel>
              </FieldLabelRow>
              <FormControl>
                <Input
                  placeholder="Ej: 234ABAC"
                  {...field}
                  value={field.value ?? ""}
                  disabled={disabled}
                  className={fieldClass}
                  onBlur={(e) => field.onChange(upper(e.target.value))}
                />
              </FormControl>
              <FormDescription className={hintClass}>
                Identificador principal del artículo.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="batch_id"
          render={({ field, fieldState }) => (
            <FormItem className="w-full">
              <FieldLabelRow
                action={
                  onBatchCreated && (
                    <CreateBatchDialog
                      defaultCategory={batchCategory}
                      onSuccess={onBatchCreated}
                      triggerButton={
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 px-1.5 text-xs"
                        >
                          <Plus className="mr-1 h-3 w-3" />
                          Crear
                        </Button>
                      }
                    />
                  )
                }
              >
                <FormLabel className={labelClass}>
                  {batchLabel}
                  <RequiredIndicator invalid={!!fieldState.error} />
                </FormLabel>
              </FieldLabelRow>
              <SearchableSelect
                options={batches}
                value={field.value}
                loading={batchesLoading}
                disabled={disabled || batchesLoading}
                placeholder="Elegir descripción..."
                searchPlaceholder="Buscar descripción..."
                emptyLabel="No se encontró ninguna descripción."
                onSelect={(batch) =>
                  form.setValue("batch_id", batch.id.toString(), {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
              />
              <FormDescription className={hintClass}>
                Descripción del artículo a registrar.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="manufacturer_id"
          render={({ field, fieldState }) => (
            <FormItem className="w-full">
              <FieldLabelRow
                action={
                  <CreateManufacturerDialog
                    defaultType="PART"
                    onSuccess={(manufacturer) => {
                      if (manufacturer?.id) {
                        form.setValue(
                          "manufacturer_id",
                          manufacturer.id.toString(),
                          { shouldValidate: true, shouldDirty: true },
                        );
                      }
                    }}
                    triggerButton={
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 px-1.5 text-xs"
                      >
                        <Plus className="mr-1 h-3 w-3" />
                        Crear
                      </Button>
                    }
                  />
                }
              >
                <FormLabel className={labelClass}>
                  Fabricante
                  <RequiredIndicator
                    show={!!manufacturerRequired}
                    invalid={!!fieldState.error}
                  />
                </FormLabel>
              </FieldLabelRow>
              <SearchableSelect
                options={manufacturers}
                value={field.value}
                loading={manufacturersLoading}
                disabled={disabled || manufacturersLoading}
                placeholder="Seleccione fabricante..."
                searchPlaceholder="Buscar fabricante..."
                emptyLabel="No se encontró el fabricante."
                onSelect={(manufacturer) =>
                  form.setValue("manufacturer_id", manufacturer.id.toString(), {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
              />
              <FormDescription className={hintClass}>
                Marca del artículo.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="purchase_order_number"
          render={({ field }) => (
            <FormItem className="w-full">
              <FieldLabelRow>
                <FormLabel className={labelClass}>
                  Nro. de orden de compra
                </FormLabel>
              </FieldLabelRow>
              <FormControl>
                <Input
                  placeholder="Ej: OC-2026-014"
                  {...field}
                  value={field.value ?? ""}
                  readOnly={purchaseOrderLocked}
                  disabled={disabled}
                  className={fieldClass}
                />
              </FormControl>
              <FormDescription className={hintClass}>
                {purchaseOrderLocked
                  ? "Proviene de una orden del sistema: no puede modificarse."
                  : "Número del formato que lleva compras, si no nace de un ciclo de compra."}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="zone"
          render={({ field }) => (
            <FormItem className="w-full">
              <FieldLabelRow>
                <FormLabel className={labelClass}>Ubicación interna</FormLabel>
              </FieldLabelRow>
              <FormControl>
                <Input
                  placeholder="Ej: Pasillo 4, Estante B"
                  {...field}
                  value={field.value ?? ""}
                  disabled={disabled}
                  className={fieldClass}
                />
              </FormControl>
              <FormDescription className={hintClass}>
                Zona física en almacén.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {children}
      </div>

      {/* Los campos que acumulan valores van juntos y en su propia fila:
                crecen hacia abajo con las insignias y descuadrarían el grid. */}
      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-400/30 pt-4 md:grid-cols-2 dark:border-slate-600/30">
        {identifiers}

        <FormField
          control={control}
          name="alternative_part_number"
          render={({ field }) => (
            <FormItem className="w-full">
              <FieldLabelRow>
                <FormLabel className={labelClass}>
                  Nros. de parte alternos
                </FormLabel>
              </FieldLabelRow>
              <FormControl>
                <MultiInputField
                  values={field.value || []}
                  onChange={(values: string[]) =>
                    field.onChange(values.map(upper))
                  }
                  placeholder="Ej: 234ABAC"
                  disabled={disabled}
                />
              </FormControl>
              {/* Los cinco campos vecinos llevan línea de apoyo y
                                este no: sin ella su celda medía menos y la fila
                                quedaba descuadrada. */}
              <FormDescription className={hintClass}>
                Otros identificadores con que llega el artículo.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* PMA (Parts Manufacturer Approval): si el artículo ES un PMA indica a qué OEM reemplaza; si es OEM lista PMAs equivalentes. */}
      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-400/30 pt-4 md:grid-cols-2 dark:border-slate-600/30">
        <FormField
          control={control}
          name="is_pma"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border border-slate-400/40 bg-background/40 px-3.5 py-2.5 dark:border-slate-600/40">
              <div className="space-y-0.5 pr-3">
                <FormLabel className={labelClass}>
                  ¿Es un artículo PMA?
                </FormLabel>
                <FormDescription className={hintClass}>
                  Marque si esta pieza es fabricada bajo aprobación PMA (no
                  OEM).
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={Boolean(field.value)}
                  onCheckedChange={(checked) => {
                    field.onChange(checked);
                    if (checked) {
                      form.setValue("pma_part_numbers" as any, [], {
                        shouldDirty: true,
                      });
                    } else {
                      form.setValue("oem_part_number" as any, "", {
                        shouldDirty: true,
                      });
                    }
                  }}
                  disabled={disabled}
                />
              </FormControl>
            </FormItem>
          )}
        />

        {isPma ? (
          <FormField
            control={control}
            name="oem_part_number"
            render={({ field }) => (
              <FormItem className="w-full">
                <FieldLabelRow>
                  <FormLabel className={labelClass}>
                    P/N OEM al que reemplaza
                  </FormLabel>
                </FieldLabelRow>
                <FormControl>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(upper(e.target.value))}
                    placeholder="Ej: MS21042-3"
                    className={fieldClass}
                    disabled={disabled}
                  />
                </FormControl>
                <FormDescription className={hintClass}>
                  Número de parte original del fabricante de la aeronave.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : (
          <FormField
            control={control}
            name="pma_part_numbers"
            render={({ field }) => (
              <FormItem className="w-full">
                <FieldLabelRow>
                  <FormLabel className={labelClass}>
                    Nros. de parte PMA equivalentes
                  </FormLabel>
                </FieldLabelRow>
                <FormControl>
                  <MultiInputField
                    values={field.value || []}
                    onChange={(values: string[]) =>
                      field.onChange(values.map(upper))
                    }
                    placeholder="Ej: PMA-12345"
                    disabled={disabled}
                  />
                </FormControl>
                <FormDescription className={hintClass}>
                  Equivalentes PMA aprobados por ingeniería como alternativa.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
      </div>
    </FormSection>
  );
};
