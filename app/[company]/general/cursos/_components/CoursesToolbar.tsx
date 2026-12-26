"use client";

import type { ReactNode } from "react";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface CoursesToolbarProps {
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
  };
  filters?: ReactNode;
  count?: {
    value?: number;
    singular: string;
    plural: string;
  };
  actions?: ReactNode;
  className?: string;
  tourId?: string;
}

/**
 * Barra de herramientas dedicada al bloque `general/cursos`.
 */
export function CoursesToolbar({
  search,
  filters,
  count,
  actions,
  className,
  tourId,
}: CoursesToolbarProps) {
  const countLabel =
    count === undefined
      ? null
      : count.value === undefined
        ? "—"
        : `${count.value} ${count.value === 1 ? count.singular : count.plural}`;

  return (
    <div
      data-tour={tourId}
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/40 bg-slate-200/40 p-2.5 backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/70",
        className,
      )}
    >
      {search ? (
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
            placeholder={search.placeholder ?? "Buscar…"}
            className="h-8 border-slate-200/60 bg-white/80 pl-8 pr-7 text-xs shadow-none focus-visible:ring-1 dark:border-slate-700/60 dark:bg-slate-900/60 max-sm:h-10 max-sm:text-base"
          />
          {search.value ? (
            <button
              type="button"
              onClick={() => search.onChange("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}

      {filters ? (
        <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
          {filters}
        </div>
      ) : null}

      <div className="ml-auto flex flex-wrap items-center gap-2 max-sm:w-full max-sm:justify-between">
        {countLabel !== null ? (
          <span className="px-1.5 text-xs font-medium tabular-nums text-muted-foreground">
            {countLabel}
          </span>
        ) : null}
        {actions}
      </div>
    </div>
  );
}
