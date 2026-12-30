"use client";

import { Plus, X } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PartNumberTagsInput } from "@/components/misc/PartNumberTagsInput";
import { cn } from "@/lib/utils";

interface ArticleAltPmaFieldsProps {
  altPartNumbers: string[];
  pmaPartNumbers: string[];
  showPma: boolean;
  labelClassName: string;
  onTogglePma: (nextOpen: boolean) => void;
  onChangeAlt: (next: string[]) => void;
  onChangePma: (next: string[]) => void;
}

/**
 * Fila de P/N alternos + campo opt-in de P/N PMA dentro de cada artículo
 * de una solicitud de compra aeronáutica.
 *
 * Al activar PMA, divide limpiamente la columna en 2 (`sm:grid-cols-2`)
 * sin alterar la alineación vertical de Prioridad ni Aeronave.
 */
export function ArticleAltPmaFields({
  altPartNumbers,
  pmaPartNumbers,
  showPma,
  labelClassName,
  onTogglePma,
  onChangeAlt,
  onChangePma,
}: ArticleAltPmaFieldsProps) {
  return (
    <div
      className={cn(
        "min-w-0 max-sm:order-4 max-sm:col-span-2 sm:col-start-1 sm:row-start-2",
        showPma
          ? "grid grid-cols-1 gap-2 sm:grid-cols-2"
          : "flex flex-col gap-1",
      )}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <label
            className={cn(
              "flex items-center gap-1 font-medium select-none",
              labelClassName,
            )}
          >
            P/N alternos
          </label>
          {!showPma && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => onTogglePma(true)}
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-xs font-medium leading-none text-blue-700 transition-colors hover:bg-blue-500/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 select-none dark:border-blue-400/35 dark:bg-blue-400/12 dark:text-blue-300 dark:hover:bg-blue-400/20 max-sm:min-h-7 max-sm:px-2.5"
                >
                  <Plus className="size-3 shrink-0" />
                  <span>Agregar PMA</span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="px-2 py-1 text-xs">
                Agregar números de parte PMA equivalentes
              </TooltipContent>
            </Tooltip>
          )}
        </div>
        <PartNumberTagsInput
          variant="row"
          tone="slate"
          placeholder="Ej: ABC-123-X"
          values={altPartNumbers}
          onChange={onChangeAlt}
          aria-label="Números de parte alternos"
        />
      </div>

      {showPma && (
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <label
              className={cn(
                "flex items-center gap-1 font-medium select-none",
                labelClassName,
              )}
            >
              P/N PMA
            </label>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => onTogglePma(false)}
                  aria-label="Quitar P/N PMA"
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium leading-none text-muted-foreground transition-colors hover:bg-muted hover:text-destructive focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40 select-none max-sm:min-h-7 max-sm:px-2"
                >
                  <X className="size-3 shrink-0" />
                  <span>Quitar</span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="px-2 py-1 text-xs">
                Ocultar y limpiar P/N PMA
              </TooltipContent>
            </Tooltip>
          </div>
          <PartNumberTagsInput
            variant="row"
            tone="blue"
            placeholder="Ej: PMA-12345"
            values={pmaPartNumbers}
            onChange={onChangePma}
            aria-label="Números de parte PMA"
          />
        </div>
      )}
    </div>
  );
}
