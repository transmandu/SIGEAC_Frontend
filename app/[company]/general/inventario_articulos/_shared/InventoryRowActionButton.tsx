"use client";

import type { LucideIcon } from "lucide-react";

import PreviewPanelIcon from "@/components/misc/PreviewPanelIcon";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface InventoryRowActionButtonProps {
  mode: "preview" | "ficha" | "units";
  active?: boolean;
  count?: number | string;
  icon?: LucideIcon;
  tooltip: string;
  onClick: () => void;
}

/**
 * Botón de acción en fila del bloque `general/inventario_articulos`.
 * Sigue la misma geometría y armonía visual de `PreviewRowButton` de Compras
 * (`inline-grid h-9`, borde sutil, acento azul al apuntar/activo y `Tooltip`),
 * aislado dentro del módulo de inventario.
 */
export function InventoryRowActionButton({
  mode,
  active = false,
  count,
  icon: Icon,
  tooltip,
  onClick,
}: InventoryRowActionButtonProps) {
  const label =
    active && mode === "preview" ? "Cerrar trazabilidad de compras" : tooltip;

  return (
    <div
      className="inline-flex justify-center"
      onClick={(e) => e.stopPropagation()}
    >
      <TooltipProvider delayDuration={150}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onClick}
              aria-label={label}
              aria-pressed={mode === "preview" ? active : undefined}
              className={cn(
                "inline-grid h-9 min-w-22 shrink-0 grid-cols-[auto_auto] place-content-center place-items-center gap-1.5 rounded-lg border px-2.5 text-left transition-all duration-150 active:scale-[0.98]",
                active
                  ? "border-primary/45 bg-primary/10 text-primary shadow-xs dark:border-primary/50 dark:bg-primary/15"
                  : "border-slate-200/90 bg-muted/35 text-slate-700 hover:border-primary/40 hover:bg-primary/5 hover:text-primary dark:border-slate-700/70 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-primary/45 dark:hover:bg-primary/10 dark:hover:text-primary",
              )}
            >
              {mode === "preview" ? (
                <PreviewPanelIcon active={active} className="size-4 shrink-0" />
              ) : Icon ? (
                <Icon className="size-4 shrink-0" />
              ) : null}

              {mode === "preview" ? (
                <span className="flex flex-col text-xs font-medium leading-[1.1] select-none">
                  <span>Hilo de</span>
                  <span>compra</span>
                </span>
              ) : mode === "units" ? (
                <span className="flex flex-col items-center text-center text-xs font-medium leading-[1.1] select-none">
                  <span>Unidades</span>
                  <span className="text-xs font-normal text-muted-foreground tabular-nums">
                    {count ?? 0}
                  </span>
                </span>
              ) : (
                <span className="flex flex-col text-xs font-medium leading-[1.1] select-none">
                  <span>Ver</span>
                  <span>ficha</span>
                </span>
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">
            {label}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
