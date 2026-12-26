"use client";

import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

import { triggerButtonClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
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
import { fullName } from "@/lib/person-name";
import { cn } from "@/lib/utils";

export interface CourseEmployeeOption {
  dni: string;
  first_name: string;
  last_name: string;
}

interface CourseEmployeeComboboxProps {
  value: string;
  onChange: (dni: string) => void;
  employees?: CourseEmployeeOption[];
  loading?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
  className?: string;
}

export function CourseEmployeeCombobox({
  value,
  onChange,
  employees,
  loading = false,
  disabled = false,
  invalid = false,
  placeholder = "Seleccione un empleado",
  className,
}: CourseEmployeeComboboxProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  const selected = employees?.find((emp) => emp.dni === value);

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-controls={listId}
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          disabled={disabled || loading}
          className={cn(
            triggerButtonClass,
            "inline-flex w-full items-center justify-between gap-2 text-left",
            !selected && "text-muted-foreground",
            className,
          )}
        >
          <span className="min-w-0 flex-1 truncate">
            {loading
              ? "Cargando empleados…"
              : selected
                ? fullName(selected)
                : placeholder}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
              open && "rotate-180 text-primary",
            )}
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="center"
        collisionPadding={12}
        onWheel={(e) => e.stopPropagation()}
        className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 p-0 shadow-lg dark:border-slate-700/60"
      >
        <Command shouldFilter>
          <CommandInput placeholder="Buscar por nombre o cédula…" />
          <CommandList id={listId} className="max-h-60 overflow-y-auto">
            <CommandEmpty>No se encontraron empleados.</CommandEmpty>
            <CommandGroup>
              {employees?.map((emp) => {
                const isSelected = emp.dni === value;
                return (
                  <CommandItem
                    key={emp.dni}
                    value={`${fullName(emp)} ${emp.dni}`}
                    onSelect={() => {
                      onChange(emp.dni);
                      setOpen(false);
                    }}
                    className="cursor-pointer"
                  >
                    <Check
                      className={cn(
                        "mr-2 size-4 shrink-0 text-primary",
                        isSelected ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium text-foreground">
                        {fullName(emp)}
                      </span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {emp.dni}
                      </span>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
