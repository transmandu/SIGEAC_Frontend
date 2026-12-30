"use client";

import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Loader2, Plus } from "lucide-react";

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
import { Airport } from "@/types";
import { useAirports } from "@/hooks/general/aeropuertos/useAirports";
import { cn } from "@/lib/utils";

interface AirportComboboxProps {
  value: string | null | undefined;
  onChange: (code: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
}

const MAX_RESULTS = 50;

type AirportMatch = {
  airport: Airport;
  /** Código (IATA, ICAO o nombre de pista) que se guarda al seleccionar. */
  matchedCode: string;
};

const normalizeSearch = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const getPrimaryCode = (airport: Airport) => airport.iata || airport.icao;

const getAirportKey = (airport: Airport) =>
  `${airport.icao}-${airport.iata}-${airport.name}`;

function matchAirport(airport: Airport, term: string): AirportMatch | null {
  const primaryCode = getPrimaryCode(airport);
  if (!primaryCode) return null;
  if (!term) return { airport, matchedCode: primaryCode };

  if (airport.iata && normalizeSearch(airport.iata).includes(term)) {
    return { airport, matchedCode: airport.iata };
  }
  if (airport.icao && normalizeSearch(airport.icao).includes(term)) {
    return { airport, matchedCode: airport.icao };
  }
  if (
    normalizeSearch(airport.city).includes(term) ||
    normalizeSearch(airport.name).includes(term)
  ) {
    return { airport, matchedCode: primaryCode };
  }
  return null;
}

export function AirportCombobox({
  value,
  onChange,
  placeholder = "Seleccionar aeropuerto...",
  disabled,
}: AirportComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data: airports, isLoading, isError } = useAirports();

  const results = useMemo(() => {
    if (!airports) return [];

    const term = normalizeSearch(search.trim());
    const matches: AirportMatch[] = [];

    for (const airport of airports) {
      const match = matchAirport(airport, term);
      if (match) matches.push(match);
    }

    // Venezuela primero: la aerolínea opera desde ahí, así que sus aeropuertos
    // deben quedar arriba del listado sin importar el orden alfabético.
    matches.sort((a, b) => {
      const aIsVE = a.airport.country === "VE" ? 0 : 1;
      const bIsVE = b.airport.country === "VE" ? 0 : 1;
      if (aIsVE !== bIsVE) return aIsVE - bIsVE;
      return getPrimaryCode(a.airport).localeCompare(getPrimaryCode(b.airport));
    });

    return matches.slice(0, MAX_RESULTS);
  }, [airports, search]);

  const customCode = useMemo(() => {
    const term = search.trim().replace(/\s+/g, " ").toUpperCase();
    if (!term) return null;
    if (results.some((r) => r.matchedCode.toUpperCase() === term)) return null;
    return term;
  }, [search, results]);

  const selectCode = (code: string | null) => {
    onChange(code === value ? null : code);
    setOpen(false);
    setSearch("");
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          title={value || undefined}
          disabled={isLoading || isError || disabled}
          className={cn(
            "h-8 w-full justify-between px-2 text-sm font-normal",
            !value && "text-muted-foreground",
          )}
        >
          {isLoading && <Loader2 className="size-3.5 shrink-0 animate-spin" />}
          <span className="truncate">{value || placeholder}</span>
          <ChevronsUpDown className="ml-auto size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-[320px] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Buscar por código, ciudad o pista..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty className="p-2 text-center text-xs text-muted-foreground">
              Ningún aeropuerto del catálogo coincide. Puede escribir el código
              o nombre de la pista manualmente.
            </CommandEmpty>
            <CommandGroup>
              {results.map(({ airport, matchedCode }) => {
                const key = getAirportKey(airport);
                return (
                  <CommandItem
                    key={key}
                    value={key}
                    onSelect={() => selectCode(matchedCode)}
                  >
                    <Check
                      className={cn(
                        "mr-2 size-4 shrink-0",
                        matchedCode === value ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <span className="flex flex-col">
                      <span className="text-sm font-medium">
                        {airport.iata &&
                        airport.icao &&
                        airport.iata !== airport.icao &&
                        matchedCode === airport.icao
                          ? `${airport.icao} (${airport.iata})`
                          : matchedCode}
                        {airport.city ? ` — ${airport.city}` : ""}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {airport.name} ({airport.country})
                      </span>
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>

            {customCode && (
              <CommandGroup heading="No está en el catálogo">
                <CommandItem
                  value={`custom-${customCode}`}
                  onSelect={() => selectCode(customCode)}
                >
                  <Plus className="mr-2 size-4 shrink-0" />
                  <span className="truncate text-sm">
                    Usar <span className="font-medium">{customCode}</span>
                  </span>
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
