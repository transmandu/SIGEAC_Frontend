"use client";

import PreviewPanelIcon from "@/components/misc/PreviewPanelIcon";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface PreviewRowButtonProps {
  active: boolean;
  onClick: () => void;
  tooltip: string;
}

/**
 * Botón de acción rápida para abrir/cerrar el panel lateral de vista previa en
 * las tablas de compras (requisiciones, cotizaciones y órdenes de compra).
 *
 * Usa `inline-grid` en vez de `flex justify-center` para que la regla móvil
 * `max-md:[&_.justify-center]:justify-start` no descentre el contenido.
 */
export function PreviewRowButton({
  active,
  onClick,
  tooltip,
}: PreviewRowButtonProps) {
  const label = active ? "Cerrar vista previa" : tooltip;

  return (
    <div
      className="flex w-full justify-center"
      onClick={(e) => e.stopPropagation()}
    >
      <TooltipProvider delayDuration={150}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onClick}
              aria-label={label}
              aria-pressed={active}
              className={cn(
                "inline-grid h-9 w-22 shrink-0 grid-cols-[auto_auto] place-content-center place-items-center gap-1.5 rounded-lg border px-2 text-left transition-all duration-150 active:scale-[0.98]",
                active
                  ? "border-primary/45 bg-primary/10 text-primary shadow-xs dark:border-primary/50 dark:bg-primary/15"
                  : "border-slate-200/90 bg-muted/35 text-slate-700 hover:border-primary/40 hover:bg-primary/5 hover:text-primary dark:border-slate-700/70 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-primary/45 dark:hover:bg-primary/10 dark:hover:text-primary",
              )}
            >
              <PreviewPanelIcon active={active} className="size-4 shrink-0" />
              <span className="flex flex-col text-xs font-medium leading-[1.1] select-none">
                <span>Vista</span>
                <span>previa</span>
              </span>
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
