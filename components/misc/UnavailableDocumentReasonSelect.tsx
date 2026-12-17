"use client";

import { useMemo, useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";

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
import { cn } from "@/lib/utils";

export const UNAVAILABLE_DOCUMENT_REASONS = [
  "Por la forma de compra no es posible obtener esta documentación",
  "El artículo no aplica para este tipo de documento",
  "Documentación no disponible para este artículo",
] as const;

interface Props {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Selector de motivo para documentos marcados como "No se puede obtener".
 * Permite elegir una opción frecuente o escribir y seleccionar un motivo
 * propio en el mismo campo (mismo patrón que la orden de trabajo).
 */
export function UnavailableDocumentReasonSelect({
  value,
  onChange,
  disabled,
  className,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const trimmed = search.trim();

  const filteredReasons = useMemo(() => {
    if (!trimmed) return [...UNAVAILABLE_DOCUMENT_REASONS];
    const query = trimmed.toLowerCase();
    return UNAVAILABLE_DOCUMENT_REASONS.filter((reason) =>
      reason.toLowerCase().includes(query),
    );
  }, [trimmed]);

  const exactMatch = UNAVAILABLE_DOCUMENT_REASONS.some(
    (reason) => reason.toLowerCase() === trimmed.toLowerCase(),
  );

  const canSelectCustom = trimmed.length >= 5 && !exactMatch;

  const selectReason = (reason: string) => {
    onChange(reason);
    setSearch("");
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
          disabled={disabled}
          className={cn(
            "h-9 w-full justify-between px-3 text-left text-xs font-normal",
            !value && "text-muted-foreground",
            className,
          )}
        >
          <span className="truncate">
            {value || "Seleccione o escriba un motivo..."}
          </span>
          <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        matchTriggerWidth
        align="start"
        sideOffset={4}
        className="overflow-hidden p-0"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Buscar o escribir motivo (mín. 5 caracteres)..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {filteredReasons.length === 0 && !canSelectCustom && (
              <CommandEmpty className="p-2 text-center text-xs text-muted-foreground">
                {trimmed.length > 0 && trimmed.length < 5
                  ? "Escriba al menos 5 caracteres para usar este motivo."
                  : "No se encontraron coincidencias."}
              </CommandEmpty>
            )}

            {canSelectCustom && (
              <CommandGroup heading="Motivo personalizado">
                <CommandItem
                  value={`custom ${trimmed}`}
                  onSelect={() => selectReason(trimmed)}
                >
                  <Check
                    className={cn(
                      "mr-2 h-3.5 w-3.5 shrink-0",
                      value === trimmed ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <span className="text-xs">&quot;{trimmed}&quot;</span>
                </CommandItem>
              </CommandGroup>
            )}

            {filteredReasons.length > 0 && (
              <CommandGroup heading="Motivos frecuentes">
                {filteredReasons.map((reason) => (
                  <CommandItem
                    key={reason}
                    value={reason}
                    onSelect={() => selectReason(reason)}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-3.5 w-3.5 shrink-0",
                        value === reason ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <span className="text-xs">{reason}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
