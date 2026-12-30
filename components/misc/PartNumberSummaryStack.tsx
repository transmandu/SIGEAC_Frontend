"use client";

import CopyPartNumberButton from "@/components/misc/CopyPartNumberButton";
import { ExpandablePartNumberBox } from "@/components/misc/ExpandablePartNumberBox";
import { TagBadge } from "@/components/misc/TagBadge";
import { cn, toAltPartNumbers } from "@/lib/utils";

interface PartNumberSummaryStackProps {
  partNumber?: string | null;
  altPartNumber?: string | string[] | null;
  pmaPartNumber?: string | string[] | null;
  isPma?: boolean;
  oemPartNumber?: string | null;
  /** Etiqueta del campo P/N (por defecto "Part Number"). */
  partNumberLabel?: string;
  /** Etiqueta del campo ALT (por defecto "Alt. Part Number"). */
  altLabel?: string;
  /** Etiqueta cuando no hay P/N alternos (por defecto "N/A"). */
  emptyAltLabel?: string;
  /** Clases de ancho para las cajas de P/N, ALT y PMA (garantiza alineación exacta). */
  boxClassName?: string;
  className?: string;
}

/**
 * Bloque unificado P/N (+ badge PMA / OEM) · ALT · PMA para tarjetas de detalle
 * en bloques de la Guía Maestra (requisiciones y cotizaciones).
 *
 * Los tres prefijos comparten ancho fijo (`w-10 text-center`) y las cajas
 * comparten `boxClassName` para mantener alineación vertical exacta.
 */
export function PartNumberSummaryStack({
  partNumber,
  altPartNumber,
  pmaPartNumber,
  isPma = false,
  oemPartNumber,
  partNumberLabel = "Part Number",
  altLabel = "Alt. Part Number",
  emptyAltLabel = "N/A",
  boxClassName = "w-full max-w-75",
  className,
}: PartNumberSummaryStackProps) {
  const altList = toAltPartNumbers(altPartNumber);
  const altDisplay = altList.join(" / ");
  const pmaList = toAltPartNumbers(pmaPartNumber);
  const pmaDisplay = pmaList.join(" / ");

  return (
    <div className={cn("min-w-0 space-y-2.5", className)}>
      {/* PART NUMBER */}
      <div className="space-y-1">
        <span className="text-xs leading-none text-muted-foreground select-none">
          {partNumberLabel}
        </span>
        <div className="flex min-w-0 items-center gap-2">
          <span className="w-10 shrink-0 rounded border border-primary/20 bg-primary/10 py-0.5 text-center text-xs font-medium text-primary select-none">
            P/N
          </span>
          <div
            className={cn(
              "flex min-w-0 items-center gap-1.5 rounded border border-border/40 bg-muted/40 px-2 py-1 text-sm",
              boxClassName,
            )}
          >
            <span className="truncate">{partNumber || "N/A"}</span>
            {isPma && (
              <TagBadge tone="blue" className="h-4 shrink-0 px-1.5 text-[10px]">
                PMA
              </TagBadge>
            )}
          </div>
          <CopyPartNumberButton value={partNumber} />
        </div>
        {isPma && oemPartNumber && (
          <span className="block text-xs text-muted-foreground">
            OEM:{" "}
            <span className="font-medium text-foreground">{oemPartNumber}</span>
          </span>
        )}
      </div>

      {/* ALT PART NUMBER */}
      <div className="space-y-1">
        <span className="text-xs leading-none text-muted-foreground select-none">
          {altLabel}
        </span>
        <div className="flex min-w-0 items-start gap-2">
          <span className="mt-0.5 w-10 shrink-0 rounded border border-slate-500/20 bg-slate-500/10 py-0.5 text-center text-xs font-medium text-slate-600 select-none dark:text-slate-300">
            ALT
          </span>
          <ExpandablePartNumberBox
            items={altList}
            emptyLabel={emptyAltLabel}
            tone="slate"
            className={boxClassName}
          />
          <CopyPartNumberButton
            value={altDisplay || null}
            label="P/N alterno"
          />
        </div>
      </div>

      {/* PMA PART NUMBERS (solo cuando el artículo es OEM con PMAs autorizados) */}
      {!isPma && pmaList.length > 0 && (
        <div className="space-y-1">
          <span className="text-xs leading-none text-muted-foreground select-none">
            P/N PMA
          </span>
          <div className="flex min-w-0 items-start gap-2">
            <span className="mt-0.5 w-10 shrink-0 rounded border border-blue-500/25 bg-blue-500/10 py-0.5 text-center text-xs font-medium text-blue-700 select-none dark:text-blue-300">
              PMA
            </span>
            <ExpandablePartNumberBox
              items={pmaList}
              tone="blue"
              className={boxClassName}
            />
            <CopyPartNumberButton value={pmaDisplay} label="P/N PMA" />
          </div>
        </div>
      )}
    </div>
  );
}
