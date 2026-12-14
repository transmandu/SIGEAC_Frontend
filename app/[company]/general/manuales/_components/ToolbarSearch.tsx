"use client";

import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Buscador con el lenguaje de las barras de herramientas del sistema (compras,
 * biblioteca): 32 px de alto (40 en móvil), icono a la izquierda, texto `xs`,
 * fondo translúcido y anillo fino al enfocar.
 */
export function ToolbarSearch({
  value,
  onChange,
  placeholder = "Buscar...",
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute left-2.5 top-1/2 z-10 size-3.5 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className={cn(
          "h-8 border-slate-200/60 bg-white/80 pl-8 text-xs focus-visible:ring-1 focus-visible:ring-primary/40 dark:border-slate-700/60 dark:bg-slate-900/60 max-sm:h-10 max-sm:text-base",
          value.length > 0 && "pr-8",
        )}
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Limpiar búsqueda"
          className="absolute right-1 top-1/2 z-10 grid size-6 -translate-y-1/2 place-items-center rounded-sm text-muted-foreground transition-colors hover:text-foreground max-sm:size-8"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
