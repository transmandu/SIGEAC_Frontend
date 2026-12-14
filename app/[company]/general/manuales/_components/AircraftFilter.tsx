"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, Plane } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface AircraftOption {
  id: number;
  acronym: string;
}

/** Con pocas aeronaves el buscador estorba; con muchas es lo único que sirve. */
const SEARCH_THRESHOLD = 7;

/**
 * Filtro por aeronave. Es un selector y no una fila de chips: la flota no
 * tiene tope (cada empresa mantiene las que tenga), así que ningún diseño que
 * las enumere en pantalla escala. Se lee como filtro —«Aeronave: HK-1234»—, no
 * como navegación, y usa el mismo patrón de desplegable del sistema
 * (`matchTriggerWidth`, centrado al botón y `CommandItem` estándar).
 */
export function AircraftFilter({
  aircrafts,
  value,
  onChange,
  className,
}: {
  aircrafts: AircraftOption[];
  value: number | null;
  onChange: (id: number | null) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = aircrafts.find((aircraft) => aircraft.id === value) ?? null;
  const active = current !== null;

  const pick = (id: number | null) => {
    onChange(id);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label="Filtrar por aeronave"
          className={cn(
            "h-8 min-w-0 justify-between gap-2 rounded-md border border-slate-200/60 bg-white/80 px-2.5 text-xs font-medium shadow-none transition-colors max-sm:h-10 max-sm:px-3 max-sm:text-base dark:border-slate-700/60 dark:bg-slate-900/60",
            "hover:border-primary/40 hover:bg-background hover:text-primary",
            "focus-visible:ring-1 focus-visible:ring-primary/40",
            active && "border-primary/40 bg-primary/10 text-primary",
            className,
          )}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <Plane className="size-3.5 shrink-0 max-sm:size-4" />
            <span className="min-w-0 truncate">
              <span className={cn(!active && "text-muted-foreground")}>
                Aeronave:
              </span>{" "}
              <span className="font-semibold">
                {current ? current.acronym : "Todas"}
              </span>
            </span>
          </span>
          <ChevronsUpDown className="size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        matchTriggerWidth
        align="center"
        sideOffset={4}
        collisionPadding={12}
        className="max-w-[calc(100vw-2rem)] overflow-hidden border-slate-200/60 p-0 dark:border-slate-700/60"
      >
        <Command>
          {aircrafts.length > SEARCH_THRESHOLD && (
            <CommandInput
              placeholder="Buscar aeronave..."
              className="max-sm:text-base"
            />
          )}
          <CommandList>
            <CommandEmpty>Sin resultados.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="todas las aeronaves"
                onSelect={() => pick(null)}
              >
                <Check
                  className={cn(
                    "mr-2 size-4 shrink-0",
                    active ? "opacity-0" : "opacity-100",
                  )}
                  aria-hidden
                />
                <span className="min-w-0 truncate">Todas las aeronaves</span>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup>
              {aircrafts.map((aircraft) => (
                <CommandItem
                  key={aircraft.id}
                  value={aircraft.acronym}
                  onSelect={() => pick(aircraft.id)}
                >
                  <Check
                    className={cn(
                      "mr-2 size-4 shrink-0",
                      aircraft.id === value ? "opacity-100" : "opacity-0",
                    )}
                    aria-hidden
                  />
                  <span className="min-w-0 truncate">{aircraft.acronym}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
