import type { ReactNode } from "react";
import { Repeat } from "lucide-react";

import CopyPartNumberButton from "@/components/misc/CopyPartNumberButton";
import { Badge } from "@/components/ui/badge";
import { cn, toAltPartNumbers } from "@/lib/utils";

const PRIORITY_LABELS: Record<string, string> = {
  HIGH: "Alta",
  MEDIUM: "Media",
  LOW: "Baja",
};

interface SubstitutionFlowItemProps {
  badgeLabel?: string;
  title: string;
  category?: string | null;
  partNumber?: string | null;
  altPartNumber?: string[] | string | null;
  pmaPartNumber?: string[] | string | null;
  variant?: string | null;
  quantity: string | number;
  unitLabel?: string | null;
  priority?: string | null;
  className?: string;
  children: ReactNode;
}

/**
 * Representa visualmente una sustitución en dos piezas conectadas:
 * arriba un mini-card compacto con todos los datos originales solicitados
 * (sin tachar), y debajo —enlazado con un codo de árbol— el card completo
 * del artículo sustituto que lo reemplaza.
 */
export function SubstitutionFlowItem({
  badgeLabel = "Sustituido",
  title,
  category,
  partNumber,
  altPartNumber,
  pmaPartNumber,
  variant,
  quantity,
  unitLabel,
  priority,
  className,
  children,
}: SubstitutionFlowItemProps) {
  const priorityLabel = priority
    ? (PRIORITY_LABELS[priority.toUpperCase()] ?? priority)
    : null;

  return (
    <div className={cn("mx-3", className)}>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 bg-muted/25 px-3 py-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="truncate text-sm font-medium text-foreground">
              {title}
            </span>
            {category && (
              <Badge
                variant="secondary"
                className="h-5 px-1.5 text-xs text-muted-foreground select-none"
              >
                {category}
              </Badge>
            )}
            <Badge
              variant="outline"
              className="h-5 px-1.5 text-xs font-medium select-none border-amber-500/30 bg-amber-500/10 text-amber-700 dark:border-amber-400/35 dark:bg-amber-400/12 dark:text-amber-300"
            >
              <Repeat className="mr-1 size-3" />
              {badgeLabel}
            </Badge>
          </div>

          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
            Solicitado:{" "}
            <span className="font-semibold text-foreground">{quantity}</span>
            {unitLabel ? ` ${unitLabel}` : ""}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-3 py-2 text-xs">
          {partNumber !== undefined && (
            <div className="flex items-center gap-1.5">
              <span className="shrink-0 rounded border border-primary/20 bg-primary/10 px-1.5 py-0.5 font-medium text-primary select-none">
                P/N
              </span>
              <span className="font-medium text-foreground">
                {partNumber || "N/A"}
              </span>
              {partNumber && <CopyPartNumberButton value={partNumber} />}
            </div>
          )}

          {altPartNumber !== undefined &&
            (() => {
              const altDisplay = toAltPartNumbers(altPartNumber).join(" / ");
              return (
                <div className="flex items-center gap-1.5">
                  <span className="shrink-0 rounded border border-slate-500/20 bg-slate-500/10 px-1.5 py-0.5 font-medium text-slate-600 select-none dark:text-slate-300">
                    ALT
                  </span>
                  <span className="text-muted-foreground">
                    {altDisplay || "N/A"}
                  </span>
                  {altDisplay && (
                    <CopyPartNumberButton
                      value={altDisplay}
                      label="P/N alterno"
                    />
                  )}
                </div>
              );
            })()}

          {pmaPartNumber !== undefined &&
            (() => {
              const pmaDisplay = toAltPartNumbers(pmaPartNumber).join(" / ");
              if (!pmaDisplay) return null;
              return (
                <div className="flex items-center gap-1.5">
                  <span className="shrink-0 rounded border border-blue-500/25 bg-blue-500/10 px-1.5 py-0.5 font-medium text-blue-700 select-none dark:text-blue-300">
                    PMA
                  </span>
                  <span className="text-blue-700 dark:text-blue-300">
                    {pmaDisplay}
                  </span>
                  <CopyPartNumberButton value={pmaDisplay} label="P/N PMA" />
                </div>
              );
            })()}

          {variant !== undefined && (
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground select-none">
                Present. / Especif.:
              </span>
              <span className="font-medium text-foreground">
                {variant || "N/A"}
              </span>
            </div>
          )}

          {priorityLabel && (
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground select-none">
                Prioridad:
              </span>
              <span className="font-medium text-foreground">
                {priorityLabel}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="relative pl-5 pt-2.5 sm:pl-7">
        <span
          aria-hidden
          className="pointer-events-none absolute left-2.5 top-0 h-8 w-2.5 rounded-bl-lg border-b-2 border-l-2 border-sky-500/45 sm:left-3.5 sm:w-3.5 dark:border-sky-400/45"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -top-1 left-1.75 size-2 rounded-full bg-sky-500/75 ring-2 ring-background sm:left-2.75 dark:bg-sky-400/75"
        />
        {children}
      </div>
    </div>
  );
}
