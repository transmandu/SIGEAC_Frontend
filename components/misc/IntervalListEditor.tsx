"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

import {
  fieldClass as defaultFieldClass,
  selectTriggerClass as defaultSelectTriggerClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { PanelStaticLabel } from "@/components/forms/PanelSection";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { COUNTING_METHOD_LABELS } from "@/lib/maintenanceCatalogLabels";
import { parseDecimalInput } from "@/lib/formatNumber";
import {
  CatalogCountingMethod,
  CatalogInterval,
} from "@/types/maintenanceCatalog";
import { cn } from "@/lib/utils";

const ALL_COUNTING_METHODS = Object.keys(
  COUNTING_METHOD_LABELS,
) as CatalogCountingMethod[];

interface IntervalListEditorProps {
  intervals: CatalogInterval[];
  onChange: (intervals: CatalogInterval[]) => void;
  fieldClass?: string;
  selectTriggerClass?: string;
  labelClass?: string;
}

/** Permite solo dígitos y a lo sumo un separador decimal (`.` o `,`). */
function sanitizeDecimalDraft(raw: string): string {
  const cleaned = raw.replace(/[^0-9.,]/g, "");
  let seenSeparator = false;
  let result = "";
  for (const ch of cleaned) {
    if (ch === "." || ch === ",") {
      if (seenSeparator) continue;
      seenSeparator = true;
    }
    result += ch;
  }
  return result;
}

function IntervalValueInput({
  value,
  onChange,
  className,
}: {
  value: number;
  onChange: (value: number) => void;
  className?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? (value > 0 ? String(value) : "");

  return (
    <Input
      type="text"
      inputMode="decimal"
      required
      className={cn(className, "tabular-nums")}
      value={display}
      onChange={(e) => {
        const sanitized = sanitizeDecimalDraft(e.target.value);
        setDraft(sanitized);
        if (!sanitized) {
          onChange(0);
          return;
        }
        const parsed = parseDecimalInput(sanitized);
        if (parsed !== null && parsed >= 0) {
          onChange(parsed);
        }
      }}
      onBlur={() => setDraft(null)}
      placeholder="Ej: 100"
      aria-invalid={value <= 0 && draft !== null ? true : undefined}
    />
  );
}

/**
 * N intervalos de vencimiento (unidad + valor) para un servicio/tarea del
 * catálogo — vacío es válido (certificado estático sin periodicidad, o
 * tarea que hereda la del servicio). Máximo uno por unidad, mismo criterio
 * que MaintenanceControlItem en el formulario de Control de Mantenimiento.
 */
export function IntervalListEditor({
  intervals,
  onChange,
  fieldClass = defaultFieldClass,
  selectTriggerClass = defaultSelectTriggerClass,
}: IntervalListEditorProps) {
  const usedMethods = intervals.map((i) => i.counting_method);
  const canAdd = intervals.length < ALL_COUNTING_METHODS.length;

  const updateInterval = (index: number, patch: Partial<CatalogInterval>) => {
    onChange(
      intervals.map((interval, i) =>
        i === index ? { ...interval, ...patch } : interval,
      ),
    );
  };

  const removeInterval = (index: number) => {
    onChange(intervals.filter((_, i) => i !== index));
  };

  const addInterval = () => {
    const nextMethod = ALL_COUNTING_METHODS.find(
      (m) => !usedMethods.includes(m),
    );
    if (!nextMethod) return;
    onChange([
      ...intervals,
      { counting_method: nextMethod, interval_value: 0 },
    ]);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <PanelStaticLabel className="flex-1 pb-0">
          Intervalos de vencimiento
        </PanelStaticLabel>
        <ActionTriggerButton
          type="button"
          size="sm"
          disabled={!canAdd}
          onClick={addInterval}
          className="h-8 shrink-0 px-2.5 text-xs max-sm:h-10 max-sm:text-sm"
        >
          <Plus className="mr-1.5 size-3.5" />
          Agregar intervalo
        </ActionTriggerButton>
      </div>

      {intervals.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Sin intervalos: certificado estático sin periodicidad recurrente.
        </p>
      )}

      {intervals.map((interval, index) => (
        <div key={index} className="flex items-center gap-2">
          {index > 0 && (
            <span className="shrink-0 text-xs font-medium text-muted-foreground">
              o
            </span>
          )}

          <Select
            value={interval.counting_method}
            onValueChange={(v) =>
              updateInterval(index, {
                counting_method: v as CatalogCountingMethod,
              })
            }
          >
            <SelectTrigger className={cn(selectTriggerClass, "w-32 shrink-0")}>
              <span className="min-w-0 truncate">
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent>
              {ALL_COUNTING_METHODS.filter(
                (unit) =>
                  unit === interval.counting_method ||
                  !usedMethods.includes(unit),
              ).map((unit) => (
                <SelectItem key={unit} value={unit}>
                  {COUNTING_METHOD_LABELS[unit]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <IntervalValueInput
            value={interval.interval_value}
            onChange={(val) => updateInterval(index, { interval_value: val })}
            className={fieldClass}
          />

          <TooltipProvider delayDuration={120}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeInterval(index)}
                  aria-label="Quitar intervalo"
                  className="size-8 shrink-0 text-muted-foreground hover:text-destructive max-sm:size-10"
                >
                  <X className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Quitar intervalo</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      ))}
    </div>
  );
}
