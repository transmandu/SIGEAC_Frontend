"use client";

import type { ReactNode } from "react";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface InventoryToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  count?: number;
  countLabel?: string;
  isLoadingCount?: boolean;
  filters?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/**
 * Barra de herramientas estándar (§1 Guía Maestra) del bloque de Inventario.
 */
export function InventoryToolbar({
  search,
  onSearchChange,
  searchPlaceholder,
  count,
  countLabel = "artículos",
  isLoadingCount = false,
  filters,
  actions,
  className,
}: InventoryToolbarProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-slate-200/40 bg-slate-200/40 p-3 backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/70 md:flex-row md:flex-wrap md:items-center md:justify-between",
        className,
      )}
    >
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-8 rounded-lg border-slate-200/60 bg-white/80 pr-8 pl-8 text-xs shadow-none placeholder:text-muted-foreground/70 max-sm:h-10 max-sm:text-base dark:border-slate-700/60 dark:bg-slate-900/60"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2 z-10 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {filters}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {isLoadingCount || count === undefined
            ? "—"
            : `${count.toLocaleString("es-VE")} ${countLabel}`}
        </span>
        {actions}
      </div>
    </div>
  );
}
