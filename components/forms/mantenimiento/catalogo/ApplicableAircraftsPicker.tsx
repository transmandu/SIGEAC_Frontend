"use client";

import { useMemo, useState } from "react";
import { Check, Plane, Search, X } from "lucide-react";

import { TagBadge } from "@/components/misc/TagBadge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface AircraftOption {
  id: number;
  acronym: string;
}

interface ApplicableAircraftsPickerProps {
  aircrafts: AircraftOption[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  /** Altura máxima del listado desplazable. */
  maxHeightClass?: string;
}

const SEARCH_THRESHOLD = 6;

/**
 * Selector múltiple de aeronaves aplicables para servicios/certificados.
 * Escala a flotas grandes con buscador integrado, acciones rápidas
 * («Todas» / «Limpiar») y tarjetas clicables consistentes con la Guía Maestra.
 */
export function ApplicableAircraftsPicker({
  aircrafts,
  selectedIds,
  onChange,
  maxHeightClass = "max-h-56",
}: ApplicableAircraftsPickerProps) {
  const [search, setSearch] = useState("");

  const sorted = useMemo(
    () => [...aircrafts].sort((a, b) => a.acronym.localeCompare(b.acronym)),
    [aircrafts],
  );

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return sorted;
    return sorted.filter((a) => a.acronym.toLowerCase().includes(query));
  }, [sorted, search]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allSelected =
    sorted.length > 0 && sorted.every((a) => selectedSet.has(a.id));

  const toggle = (id: number) => {
    onChange(
      selectedSet.has(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id],
    );
  };

  if (sorted.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No hay aeronaves registradas en esta compañía.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {sorted.length > SEARCH_THRESHOLD ? (
          <div className="relative min-w-0 flex-1 sm:max-w-56">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-2.5 top-1/2 z-10 size-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar aeronave..."
              aria-label="Buscar aeronave aplicable"
              className={cn(
                "h-8 border-slate-200/60 bg-white/80 pl-8 text-xs focus-visible:ring-1 focus-visible:ring-primary/40 dark:border-slate-700/60 dark:bg-slate-900/60 max-sm:h-10 max-sm:text-base",
                search.length > 0 && "pr-8",
              )}
            />
            {search.length > 0 && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Limpiar búsqueda de aeronaves"
                className="absolute right-1 top-1/2 z-10 grid size-6 -translate-y-1/2 place-items-center rounded-sm text-muted-foreground hover:text-foreground max-sm:size-8"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        ) : (
          <TagBadge tone={selectedIds.length > 0 ? "blue" : "slate"}>
            {selectedIds.length} de {sorted.length}
          </TagBadge>
        )}

        <div className="flex items-center gap-3">
          {sorted.length > SEARCH_THRESHOLD && (
            <TagBadge tone={selectedIds.length > 0 ? "blue" : "slate"}>
              {selectedIds.length} de {sorted.length}
            </TagBadge>
          )}
          <button
            type="button"
            disabled={allSelected}
            onClick={() => onChange(sorted.map((a) => a.id))}
            className="text-xs font-medium text-primary transition-colors hover:underline disabled:pointer-events-none disabled:opacity-40"
          >
            Todas
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => onChange([])}
            className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground hover:underline disabled:pointer-events-none disabled:opacity-40"
          >
            Limpiar
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted-foreground">
          Ninguna aeronave coincide con «{search}».
        </p>
      ) : (
        <div
          className={cn(
            "grid grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4",
            maxHeightClass,
          )}
        >
          {visible.map((aircraft) => {
            const checked = selectedSet.has(aircraft.id);

            return (
              <button
                key={aircraft.id}
                type="button"
                aria-pressed={checked}
                onClick={() => toggle(aircraft.id)}
                className={cn(
                  "flex min-h-9 touch-manipulation items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition-colors active:scale-[0.98] max-sm:min-h-10",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                  checked
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border/60 bg-background text-foreground/80 hover:border-primary/40 hover:bg-muted/40",
                )}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <Plane
                    className={cn(
                      "size-3.5 shrink-0",
                      checked ? "text-primary" : "text-muted-foreground",
                    )}
                    aria-hidden
                  />
                  <span className="min-w-0 truncate">{aircraft.acronym}</span>
                </span>
                <span
                  className={cn(
                    "grid size-4 shrink-0 place-items-center rounded-sm border transition-colors",
                    checked
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/35 bg-transparent",
                  )}
                >
                  {checked && <Check className="size-3" aria-hidden />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
