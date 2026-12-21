"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Search, Tag, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { tagStyle, type InventoryTag } from "@/types/inventory/tags";

interface FilterPopoverProps {
  tags: InventoryTag[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  className?: string;
}

/**
 * Selector multiselección (lógica OR) para filtrar el inventario por una o
 * varias etiquetas de la sede.
 */
export function InventoryTagFilterPopover({
  tags,
  selectedIds,
  onChange,
  className,
}: FilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tags;
    return tags.filter((t) => t.name.toLowerCase().includes(q));
  }, [tags, query]);

  const toggle = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant={selectedIds.length > 0 ? "secondary" : "outline"}
          className={cn("h-11 shrink-0 gap-2", className)}
        >
          <Tag className="size-4" />
          <span>Etiquetas</span>
          {selectedIds.length > 0 && (
            <span className="rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold leading-none text-primary-foreground tabular-nums">
              {selectedIds.length}
            </span>
          )}
          <ChevronDown className="size-3.5 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-2">
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar etiqueta..."
            className="h-8 pl-8 text-xs"
          />
        </div>

        <div className="max-h-56 overflow-y-auto space-y-0.5">
          {filtered.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              {tags.length === 0
                ? "No hay etiquetas en esta sede."
                : "Sin coincidencias."}
            </p>
          ) : (
            filtered.map((tag) => {
              const checked = selectedIds.includes(tag.id);
              const style = tagStyle(tag.color);

              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggle(tag.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-muted",
                    checked && "bg-muted/70 font-medium",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn("size-2 shrink-0 rounded-full", style.dot)}
                    />
                    <span className="truncate">{tag.name}</span>
                  </span>
                  {checked && (
                    <Check className="size-3.5 shrink-0 text-primary" />
                  )}
                </button>
              );
            })
          )}
        </div>

        {selectedIds.length > 0 && (
          <div className="mt-2 border-t pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 w-full text-xs"
              onClick={() => onChange([])}
            >
              Limpiar selección
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Chips removibles que muestran las etiquetas activas debajo del buscador. */
export function InventoryActiveTagChips({
  tags,
  selectedIds,
  onChange,
}: {
  tags: InventoryTag[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
}) {
  if (selectedIds.length === 0) return null;

  const selectedTags = selectedIds
    .map((id) => tags.find((t) => t.id === id))
    .filter((t): t is InventoryTag => !!t);

  if (selectedTags.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      <span className="text-xs text-muted-foreground">Etiquetas:</span>
      {selectedTags.map((tag) => {
        const style = tagStyle(tag.color);
        return (
          <span
            key={tag.id}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
              style.badge,
            )}
          >
            <span className={cn("size-1.5 rounded-full", style.dot)} />
            {tag.name}
            <button
              type="button"
              onClick={() =>
                onChange(selectedIds.filter((id) => id !== tag.id))
              }
              aria-label={`Quitar filtro ${tag.name}`}
              className="ml-0.5 rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
            >
              <X className="size-3" />
            </button>
          </span>
        );
      })}
      <button
        type="button"
        onClick={() => onChange([])}
        className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
      >
        Limpiar
      </button>
    </div>
  );
}
