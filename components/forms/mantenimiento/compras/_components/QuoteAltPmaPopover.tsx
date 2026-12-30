"use client";

import { useState } from "react";
import type { Control, UseFormReturn } from "react-hook-form";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { PartNumberTagsInput } from "@/components/misc/PartNumberTagsInput";
import { TagBadge } from "@/components/misc/TagBadge";
import { cn, toAltPartNumbers } from "@/lib/utils";
import { quoteTriggerClass } from "./quote-field";

interface QuoteAltPmaPopoverProps {
  form: UseFormReturn<any>;
  control: Control<any>;
  index: number;
  altPartNumber?: string | string[] | null;
  pmaPartNumber?: string | string[] | null;
  quotedPartNumber?: string | null;
  quotedIsPma?: boolean;
  articleIsPma?: boolean;
  isProposal: boolean;
  disabled: boolean;
  labelClassName: string;
}

/**
 * Celda ALT compacta dentro de la rejilla de cotización: abre un popover
 * controlado para editar múltiples P/N alternos y (opt-in) P/N PMA sin
 * romper la altura de las filas de la tarjeta.
 */
export function QuoteAltPmaPopover({
  form,
  control,
  index,
  altPartNumber,
  pmaPartNumber,
  quotedPartNumber,
  quotedIsPma,
  articleIsPma,
  isProposal,
  disabled,
  labelClassName,
}: QuoteAltPmaPopoverProps) {
  const altOpts = toAltPartNumbers(altPartNumber);
  const pmaOpts = toAltPartNumbers(pmaPartNumber);
  const [pmaOpen, setPmaOpen] = useState<boolean | null>(null);
  const showPma = !isProposal && (pmaOpen ?? pmaOpts.length > 0);
  const altSummary = altOpts.join(" / ");

  const togglePma = (nextOpen: boolean) => {
    setPmaOpen(nextOpen);
    if (!nextOpen) {
      form.setValue(`articles.${index}.pma_part_number`, []);
      if (quotedPartNumber && quotedIsPma) {
        form.setValue(`articles.${index}.quoted_part_number`, "");
        form.setValue(`articles.${index}.quoted_is_pma`, Boolean(articleIsPma));
      }
    }
  };

  return (
    <>
      <span className={labelClassName}>Número de parte alterno</span>
      <div className="flex items-center gap-1.5">
        <span className="w-10 shrink-0 rounded-md border border-slate-500/20 bg-slate-500/10 py-0.5 text-center text-xs font-medium text-slate-600 select-none dark:text-slate-300">
          ALT
        </span>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              className={cn(
                quoteTriggerClass,
                "min-w-0 flex-1 border-dashed gap-1.5",
                !altSummary && pmaOpts.length === 0 && "text-muted-foreground",
              )}
            >
              <span className="min-w-0 truncate text-left">
                {altSummary || "N/A"}
              </span>
              {pmaOpts.length > 0 && (
                <TagBadge
                  tone="blue"
                  className="h-4 shrink-0 px-1.5 text-[10px]"
                >
                  PMA ({pmaOpts.length})
                </TagBadge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="center"
            sideOffset={8}
            collisionPadding={12}
            className="w-80 max-w-[calc(100vw-2rem)] space-y-3 p-3"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-foreground">
                  P/N alternos
                </span>
                {!isProposal && !showPma && (
                  <button
                    type="button"
                    onClick={() => togglePma(true)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-xs font-medium leading-none text-blue-700 transition-colors hover:bg-blue-500/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 max-sm:min-h-7 max-sm:px-2.5 dark:border-blue-400/35 dark:bg-blue-400/12 dark:text-blue-300 dark:hover:bg-blue-400/20"
                  >
                    <Plus className="size-3 shrink-0" />
                    <span>Agregar PMA</span>
                  </button>
                )}
              </div>
              <FormField
                control={control}
                name={`articles.${index}.alt_part_number`}
                render={({ field }) => (
                  <PartNumberTagsInput
                    variant="quote"
                    tone="slate"
                    placeholder="Ej: ABC-123-X"
                    values={toAltPartNumbers(field.value)}
                    onChange={(next) => {
                      field.onChange(next);
                      if (
                        quotedPartNumber &&
                        !quotedIsPma &&
                        !next.includes(quotedPartNumber)
                      ) {
                        form.setValue(
                          `articles.${index}.quoted_part_number`,
                          "",
                        );
                        form.setValue(
                          `articles.${index}.quoted_is_pma`,
                          Boolean(articleIsPma),
                        );
                      }
                    }}
                    aria-label="Números de parte alternos"
                  />
                )}
              />
            </div>

            {showPma && (
              <div className="space-y-1 border-t border-border/60 pt-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">
                    P/N PMA
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePma(false)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-medium leading-none text-muted-foreground transition-colors hover:bg-muted hover:text-destructive focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40 max-sm:min-h-7 max-sm:px-2"
                  >
                    <X className="size-3 shrink-0" />
                    <span>Quitar</span>
                  </button>
                </div>
                <FormField
                  control={control}
                  name={`articles.${index}.pma_part_number`}
                  render={({ field }) => (
                    <PartNumberTagsInput
                      variant="quote"
                      tone="blue"
                      placeholder="Ej: PMA-12345"
                      values={toAltPartNumbers(field.value)}
                      onChange={(next) => {
                        field.onChange(next);
                        if (
                          quotedPartNumber &&
                          quotedIsPma &&
                          !next.includes(quotedPartNumber)
                        ) {
                          form.setValue(
                            `articles.${index}.quoted_part_number`,
                            "",
                          );
                          form.setValue(
                            `articles.${index}.quoted_is_pma`,
                            Boolean(articleIsPma),
                          );
                        }
                      }}
                      aria-label="Números de parte PMA"
                    />
                  )}
                />
              </div>
            )}
          </PopoverContent>
        </Popover>
      </div>
    </>
  );
}
