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
import { cn } from "@/lib/utils";
import type { SmsTrainingModulePattern } from "@/types";

interface TrainingPatternComboboxProps {
  value?: number;
  onChange: (patternId: number) => void;
  patterns?: SmsTrainingModulePattern[];
  loading?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export function TrainingPatternCombobox({
  value,
  onChange,
  patterns,
  loading = false,
  disabled = false,
  placeholder = "Seleccione un patrón",
  className,
}: TrainingPatternComboboxProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  const selected = patterns?.find((pattern) => pattern.id === value);

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-controls={listId}
          aria-expanded={open}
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
              ? "Cargando patrones…"
              : selected
                ? selected.name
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
          <CommandInput placeholder="Buscar patrón…" />
          <CommandList id={listId} className="max-h-60 overflow-y-auto">
            <CommandEmpty>No se encontraron patrones.</CommandEmpty>
            <CommandGroup>
              {patterns?.map((pattern) => {
                const isSelected = pattern.id === value;
                return (
                  <CommandItem
                    key={pattern.id}
                    value={`${pattern.name} ${pattern.initial_total_hours}h ${pattern.recurrent_total_hours}h`}
                    onSelect={() => {
                      onChange(pattern.id);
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
                        {pattern.name}
                      </span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {pattern.initial_total_hours} h inicial ·{" "}
                        {pattern.recurrent_total_hours} h recurrente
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
