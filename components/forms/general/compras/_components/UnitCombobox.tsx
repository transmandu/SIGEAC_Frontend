"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, Plus, Ruler } from "lucide-react";
import { cn } from "@/lib/utils";
import { triggerButtonClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Dialog } from "@/components/ui/dialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import CreateUnitForm from "@/components/forms/ajustes/CreateUnitForm";
import type { Unit } from "@/types";
import { useCanManageCatalog } from "@/hooks/helpers/useCanManageCatalog";

interface UnitComboboxProps {
  /** Selected unit id as a string (matches the form field value). */
  value?: string;
  onChange: (value: string) => void;
  units?: Unit[];
  disabled?: boolean;
  invalid?: boolean | string;
  /** Extra classes for the trigger button (height, text size, etc.). */
  triggerClassName?: string;
  placeholder?: string;
  /** Permite volver a dejar el campo sin unidad (p. ej. requisitos opcionales). */
  clearable?: boolean;
}

export function UnitCombobox({
  value,
  onChange,
  units,
  disabled,
  invalid,
  triggerClassName,
  placeholder = "Seleccionar unidad",
  clearable = false,
}: UnitComboboxProps) {
  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const canCreate = useCanManageCatalog("units");

  const selected = units?.find((u) => u.id.toString() === value);

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              triggerButtonClass,
              "h-10 min-w-0 max-sm:text-base",
              !selected && "text-muted-foreground",
              invalid && "border-destructive/60 ring-1 ring-destructive/30",
              triggerClassName,
            )}
          >
            <span className="min-w-0 truncate">
              {selected ? selected.label : placeholder}
            </span>
            <ChevronsUpDown className="ml-1 size-3.5 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="center"
          collisionPadding={12}
          className="w-[max(var(--radix-popover-trigger-width),220px)] max-w-[calc(100vw-2rem)] overflow-hidden p-0"
        >
          <Command
            filter={(itemValue, search) =>
              itemValue.toLowerCase().includes(search.toLowerCase()) ? 1 : 0
            }
          >
            <CommandInput
              placeholder="Buscar unidad..."
              className="h-10 max-sm:text-base"
            />

            {canCreate && (
              <>
                {/* Crear unidad — always the first, non-filtered action */}
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setCreateOpen(true);
                  }}
                  className="flex w-full items-center gap-2 border-b px-3 py-2 text-sm font-medium max-sm:py-3 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                >
                  <Plus className="size-4" />
                  Crear unidad
                </button>
              </>
            )}

            <CommandList>
              <CommandEmpty>Sin resultados</CommandEmpty>
              <CommandGroup>
                {units?.map((unit) => (
                  <CommandItem
                    className="max-sm:py-3"
                    key={unit.id}
                    value={`${unit.label} ${unit.value}`}
                    onSelect={() => {
                      const next = unit.id.toString();
                      onChange(clearable && next === value ? "" : next);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 size-4 shrink-0",
                        unit.id.toString() === value
                          ? "opacity-100"
                          : "opacity-0",
                      )}
                    />
                    <span className="min-w-0 truncate">{unit.label}</span>
                    {unit.value && (
                      <span className="ml-auto pl-2 text-xs text-muted-foreground shrink-0">
                        {unit.value}
                      </span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {canCreate && (
        <>
          {/* Crear unidad modal — auto-selects the new unit on success */}
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <FormDialogContent
              className="sm:max-w-2xl"
              icon={Ruler}
              title="Creación de Unidad"
              description="Registre una unidad de medida rellenando la información necesaria."
            >
              <CreateUnitForm
                onClose={() => setCreateOpen(false)}
                onCreated={(unit) => onChange(unit.id.toString())}
              />
            </FormDialogContent>
          </Dialog>
        </>
      )}
    </>
  );
}
