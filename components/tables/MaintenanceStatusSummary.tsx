"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { FAR_LABEL, STATUS_META } from "@/lib/maintenanceControlCalc";
import type { MaintenanceItemStatus } from "@/types";
import { MinusCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Resumen de vencimientos de un control para el listado: un solo chip, el de la
 * franja más urgente que tenga ítems. El desglose completo va en el tooltip.
 *
 * Los ítems en alerta por remanente cuyo vencimiento aún queda lejos (`far`) se
 * cuentan aparte: pesan menos que los cercanos y se dibujan con el punto hueco.
 */

type FarStatus = "WARNING" | "CRITICAL";

export type StatusCounts = Record<MaintenanceItemStatus, number> & {
  /** De los contados en WARNING/CRITICAL, cuántos son «lejanos» (ya incluidos arriba). */
  far: Record<FarStatus, number>;
};

export const emptyStatusCounts = (): StatusCounts => ({
  OK: 0,
  WARNING: 0,
  CRITICAL: 0,
  OVERDUE: 0,
  far: { WARNING: 0, CRITICAL: 0 },
});

/** Suma un ítem a los conteos según su `computed` (color y, aparte, si es lejano). */
export function countStatus(
  counts: StatusCounts,
  computed:
    | {
        status?: MaintenanceItemStatus | null;
        alert_status?: MaintenanceItemStatus | null;
      }
    | null
    | undefined,
) {
  const status = computed?.status;
  if (!status) return;

  counts[status] += 1;

  if (
    (status === "WARNING" || status === "CRITICAL") &&
    computed?.alert_status === "OK"
  ) {
    counts.far[status] += 1;
  }
}

type Entry = { status: MaintenanceItemStatus; far: boolean; count: number };

/**
 * De más urgente a menos: lo cercano primero, luego lo que está en alerta pero
 * lejano, y al final lo vigente. La primera franja con ítems manda el chip.
 */
function entriesOf(counts: StatusCounts): Entry[] {
  const near = (status: FarStatus) => counts[status] - counts.far[status];

  return (
    [
      { status: "OVERDUE", far: false, count: counts.OVERDUE },
      { status: "CRITICAL", far: false, count: near("CRITICAL") },
      { status: "WARNING", far: false, count: near("WARNING") },
      { status: "CRITICAL", far: true, count: counts.far.CRITICAL },
      { status: "WARNING", far: true, count: counts.far.WARNING },
      { status: "OK", far: false, count: counts.OK },
    ] satisfies Entry[]
  ).filter((entry) => entry.count > 0);
}

const itemsLabel = (count: number) =>
  count === 1 ? "1 ítem" : `${count} ítems`;

const entryLabel = ({ status, far }: Entry) =>
  `${STATUS_META[status].label}${far ? ` · ${FAR_LABEL}` : ""}`;

function EntryDot({ entry }: { entry: Entry }) {
  const meta = STATUS_META[entry.status];

  return (
    <span
      aria-hidden
      className={cn(
        "size-1.5 rounded-full",
        entry.far ? cn("border-[1.5px] bg-transparent", meta.ring) : meta.dot,
      )}
    />
  );
}

export function MaintenanceStatusSummary({ counts }: { counts: StatusCounts }) {
  const breakdown = entriesOf(counts);
  const worst = breakdown[0];

  // Sin ítems con plazo (todos por condición, o sin lectura inicial) no hay
  // estado que afirmar: no es lo mismo que estar vigente.
  if (!worst) {
    return (
      <div className="flex justify-center">
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground/60">
              <MinusCircle className="h-3.5 w-3.5" />
              Sin plazos
            </span>
          </TooltipTrigger>
          <TooltipContent>
            No hay ítems con vencimiento calculado
          </TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className="flex justify-center">
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md bg-muted/60 px-2 py-1 text-xs font-medium tabular-nums",
              STATUS_META[worst.status].text,
            )}
          >
            <EntryDot entry={worst} />
            {worst.count} {entryLabel(worst)}
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <div className="flex flex-col gap-1">
            {breakdown.map((entry) => (
              <div
                key={`${entry.status}-${entry.far}`}
                className="flex items-center gap-1.5"
              >
                <EntryDot entry={entry} />
                <span>
                  {itemsLabel(entry.count)} · {entryLabel(entry)}
                </span>
              </div>
            ))}
          </div>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
