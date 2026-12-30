"use client";

import type { Control, UseFormReturn } from "react-hook-form";
import { FormField } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { quoteInputClass } from "./quote-field";

interface QuoteProposalPmaControlsProps {
  form: UseFormReturn<any>;
  control: Control<any>;
  index: number;
  isPma: boolean;
  labelClassName: string;
}

/**
 * Selector de tipo de pieza (OEM / Estándar vs PMA) y campo de referencia
 * «Reemplaza a OEM» dentro del banner de propuestas en cotizaciones.
 */
export function QuoteProposalPmaControls({
  form,
  control,
  index,
  isPma,
  labelClassName,
}: QuoteProposalPmaControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border/40 pt-2">
      <div className="flex items-center gap-1.5">
        <span className={labelClassName}>Tipo de pieza:</span>
        <button
          type="button"
          onClick={() => {
            form.setValue(`articles.${index}.is_pma`, false);
            form.setValue(`articles.${index}.quoted_is_pma`, false);
          }}
          className={cn(
            "cursor-pointer rounded-md border px-2 py-0.5 text-xs font-medium transition-colors max-sm:min-h-8 max-sm:px-2.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40",
            !isPma
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border/60 bg-background text-muted-foreground hover:text-foreground",
          )}
        >
          OEM / Estándar
        </button>
        <button
          type="button"
          onClick={() => {
            form.setValue(`articles.${index}.is_pma`, true);
            form.setValue(`articles.${index}.quoted_is_pma`, true);
          }}
          className={cn(
            "cursor-pointer rounded-md border px-2 py-0.5 text-xs font-medium transition-colors max-sm:min-h-8 max-sm:px-2.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40",
            isPma
              ? "border-blue-500/40 bg-blue-500/12 text-blue-700 dark:border-blue-400/40 dark:bg-blue-400/15 dark:text-blue-300"
              : "border-border/60 bg-background text-muted-foreground hover:text-foreground",
          )}
        >
          PMA
        </button>
      </div>

      {isPma && (
        <div className="flex min-w-0 flex-1 items-center gap-2 max-sm:w-full max-sm:flex-none sm:max-w-xs">
          <span className={cn(labelClassName, "shrink-0")}>
            Reemplaza a OEM:
          </span>
          <FormField
            control={control}
            name={`articles.${index}.oem_part_number`}
            render={({ field }) => (
              <Input
                {...field}
                value={field.value ?? ""}
                placeholder="Ej: MS21042-3"
                onBlur={(e) =>
                  field.onChange(e.target.value.trim().toUpperCase())
                }
                className={cn(quoteInputClass, "min-w-0 flex-1")}
              />
            )}
          />
        </div>
      )}
    </div>
  );
}
