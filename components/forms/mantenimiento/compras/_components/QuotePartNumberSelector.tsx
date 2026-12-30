"use client";

import type { UseFormReturn } from "react-hook-form";
import { cn, toAltPartNumbers } from "@/lib/utils";

interface QuotePartNumberSelectorProps {
  form: UseFormReturn<any>;
  index: number;
  partNumber: string;
  altPartNumber?: string | string[] | null;
  pmaPartNumber?: string | string[] | null;
  quotedPartNumber?: string | null;
  quotedIsPma?: boolean;
  articleIsPma?: boolean;
}

/**
 * Franja «Cotizar como:» para elegir en un clic si una línea de requisición
 * con alternos o PMAs preautorizados se cotiza por su P/N base, un ALT o un PMA.
 */
export function QuotePartNumberSelector({
  form,
  index,
  partNumber,
  altPartNumber,
  pmaPartNumber,
  quotedPartNumber,
  quotedIsPma,
  articleIsPma,
}: QuotePartNumberSelectorProps) {
  const altOpts = toAltPartNumbers(altPartNumber);
  const pmaOpts = toAltPartNumbers(pmaPartNumber);

  if (altOpts.length === 0 && pmaOpts.length === 0) return null;

  const isBaseActive = !quotedPartNumber;

  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-border/40 bg-muted/20 px-3 py-1.5">
      <span className="mr-1 text-xs font-medium text-muted-foreground select-none">
        Cotizar como:
      </span>

      <button
        type="button"
        onClick={() => {
          form.setValue(`articles.${index}.quoted_part_number`, "");
          form.setValue(
            `articles.${index}.quoted_is_pma`,
            Boolean(articleIsPma),
          );
        }}
        className={cn(
          "inline-flex max-w-full cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors select-none max-sm:min-h-8 focus-visible:outline-hidden focus-visible:ring-2",
          articleIsPma
            ? "focus-visible:ring-blue-500/40"
            : "focus-visible:ring-primary/40",
          isBaseActive
            ? articleIsPma
              ? "border-blue-500/40 bg-blue-500/12 text-blue-700 shadow-2xs dark:border-blue-400/40 dark:bg-blue-400/15 dark:text-blue-300"
              : "border-primary/40 bg-primary/12 text-primary shadow-2xs"
            : "border-border/60 bg-background/80 text-muted-foreground hover:border-border hover:text-foreground",
        )}
      >
        <span className="shrink-0 text-[10px] font-semibold uppercase opacity-75">
          {articleIsPma ? "PMA" : "OEM"}
        </span>
        <span className="truncate">{partNumber}</span>
      </button>

      {altOpts.map((alt) => {
        const active = !quotedIsPma && quotedPartNumber === alt;
        return (
          <button
            key={`ALT-${alt}`}
            type="button"
            onClick={() => {
              form.setValue(`articles.${index}.quoted_part_number`, alt);
              form.setValue(`articles.${index}.quoted_is_pma`, false);
            }}
            className={cn(
              "inline-flex max-w-full cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors select-none max-sm:min-h-8 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40",
              active
                ? "border-primary/40 bg-primary/12 text-primary shadow-2xs"
                : "border-border/60 bg-background/80 text-muted-foreground hover:border-border hover:text-foreground",
            )}
          >
            <span className="shrink-0 text-[10px] font-semibold uppercase opacity-75">
              ALT
            </span>
            <span className="truncate">{alt}</span>
          </button>
        );
      })}

      {pmaOpts.map((pma) => {
        const active = Boolean(quotedIsPma) && quotedPartNumber === pma;
        return (
          <button
            key={`PMA-${pma}`}
            type="button"
            onClick={() => {
              form.setValue(`articles.${index}.quoted_part_number`, pma);
              form.setValue(`articles.${index}.quoted_is_pma`, true);
            }}
            className={cn(
              "inline-flex max-w-full cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors select-none max-sm:min-h-8 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40",
              active
                ? "border-blue-500/40 bg-blue-500/12 text-blue-700 shadow-2xs dark:border-blue-400/40 dark:bg-blue-400/15 dark:text-blue-300"
                : "border-border/60 bg-background/80 text-muted-foreground hover:border-border hover:text-foreground",
            )}
          >
            <span className="shrink-0 text-[10px] font-semibold uppercase opacity-75">
              PMA
            </span>
            <span className="truncate">{pma}</span>
          </button>
        );
      })}
    </div>
  );
}
