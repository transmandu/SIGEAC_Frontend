"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Fecha estimada de vencimiento de un ítem en horas o ciclos, con lo que dice de
 * cuándo hay que actuar: si ya alerta (cercano) va en negrita y con el "en N
 * días" a la vista; si está en alerta por remanente pero aún lejos (`far`) va
 * atenuada. Sin alerta se ve como siempre.
 *
 * El "en N días" va en una segunda línea fuera del flujo (la columna mide
 * ~110 px y solo cabe la fecha), igual que la fecha de la columna "Aplicada":
 * no cambia el alto de la fila. Con intervalos extra apilados esa línea
 * estorbaría, así que solo queda en el tooltip.
 */
export function EstimateValue({
  estimate,
  estimateIn,
  far,
  alerting,
  hasExtras,
}: {
  estimate: string;
  estimateIn: string | null;
  far: boolean;
  /** Alerta ahora: en alerta o vencido, y no lejano. */
  alerting: boolean;
  hasExtras: boolean;
}) {
  return (
    <div className="relative">
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className={cn(
              "block truncate",
              far && "text-muted-foreground",
              alerting && "font-semibold",
            )}
          >
            {estimate}
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs wrap-break-word">
          {estimateIn ? `${estimate} · ${estimateIn}` : estimate}
          {far && " · aún lejos de su anticipación de alerta"}
        </TooltipContent>
      </Tooltip>
      {estimateIn && !hasExtras && (
        <span
          className={cn(
            "absolute left-0 top-full block w-full truncate text-xs",
            far
              ? "text-muted-foreground/70"
              : alerting
                ? "font-medium text-foreground"
                : "text-muted-foreground",
          )}
        >
          {estimateIn}
        </span>
      )}
    </div>
  );
}
