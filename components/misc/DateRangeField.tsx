"use client";

import { useEffect, useMemo, useState } from "react";
import {
  endOfYear,
  format,
  startOfQuarter,
  startOfYear,
  subDays,
  subYears,
} from "date-fns";
import { es } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { CalendarDays, Check, ChevronDown, RotateCcw } from "lucide-react";

import { triggerButtonClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { companyNow, parseCalendarDate, toCalendarPayload } from "@/lib/date";
import { cn } from "@/lib/utils";

export interface DateRangeValue {
  /** Fecha inicial `yyyy-MM-dd`. */
  from: string;
  /** Fecha final `yyyy-MM-dd`. */
  to: string;
}

interface DateRangeFieldProps {
  value: DateRangeValue;
  onChange: (range: DateRangeValue) => void;
  onReset?: () => void;
  align?: "start" | "center" | "end";
  disabled?: boolean;
  className?: string;
  buttonDataTour?: string;
}

const formatShortRange = (from?: Date, to?: Date): string => {
  if (!from) return "Seleccionar periodo";
  if (!to || from.getTime() === to.getTime()) {
    return format(from, "dd MMM yyyy", { locale: es });
  }
  const sameYear = from.getFullYear() === to.getFullYear();
  return `${format(from, sameYear ? "dd MMM" : "dd MMM yyyy", { locale: es })} — ${format(to, "dd MMM yyyy", { locale: es })}`;
};

/**
 * Selector de rango de fechas alineado a `DateField` y la Guía Maestra:
 * disparador neutro con icono de calendario, presets de periodo, calendario
 * responsive (1 mes en móvil, 2 en escritorio) y pie con Reiniciar / Aplicar.
 */
export function DateRangeField({
  value,
  onChange,
  onReset,
  align = "center",
  disabled,
  className,
  buttonDataTour,
}: DateRangeFieldProps) {
  const [open, setOpen] = useState(false);
  const [isWide, setIsWide] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const committedRange = useMemo<DateRange | undefined>(() => {
    const from = parseCalendarDate(value.from);
    const to = parseCalendarDate(value.to);
    if (!from) return undefined;
    return { from, to: to ?? from };
  }, [value.from, value.to]);

  const [draft, setDraft] = useState<DateRange | undefined>(committedRange);

  const handleOpenChange = (next: boolean) => {
    if (next) setDraft(committedRange);
    setOpen(next);
  };

  const today = companyNow();

  const presets = useMemo(() => {
    const prevYear = subYears(today, 1);
    return [
      {
        label: "30 días",
        from: toCalendarPayload(subDays(today, 29)) ?? "",
        to: toCalendarPayload(today) ?? "",
      },
      {
        label: "Trimestre",
        from: toCalendarPayload(startOfQuarter(today)) ?? "",
        to: toCalendarPayload(today) ?? "",
      },
      {
        label: "Este año",
        from: toCalendarPayload(startOfYear(today)) ?? "",
        to: toCalendarPayload(today) ?? "",
      },
      {
        label: "Año anterior",
        from: toCalendarPayload(startOfYear(prevYear)) ?? "",
        to: toCalendarPayload(endOfYear(prevYear)) ?? "",
      },
    ];
  }, [today]);

  const applyPreset = (from: string, to: string) => {
    if (!from || !to) return;
    onChange({ from, to });
    setOpen(false);
  };

  const handleApply = () => {
    if (!draft?.from) return;
    const from = toCalendarPayload(draft.from);
    const to = toCalendarPayload(draft.to ?? draft.from);
    if (!from || !to) return;
    onChange({ from, to });
    setOpen(false);
  };

  const handleReset = () => {
    onReset?.();
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          data-tour={buttonDataTour}
          aria-expanded={open}
          className={cn(
            triggerButtonClass,
            "inline-flex h-9 w-full items-center justify-between gap-2.5 px-3 text-sm font-medium max-sm:h-10 max-sm:text-base sm:w-auto",
            className,
          )}
        >
          <span className="inline-flex min-w-0 items-center gap-2">
            <CalendarDays className="size-4 shrink-0 text-primary" />
            <span className="truncate tabular-nums">
              {formatShortRange(committedRange?.from, committedRange?.to)}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
              open && "rotate-180 text-primary",
            )}
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align={align}
        sideOffset={6}
        collisionPadding={12}
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="w-auto max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-slate-200 p-0 shadow-lg dark:border-slate-700/60"
      >
        {/* Atajos rápidos de periodo */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 bg-muted/30 px-3 py-2">
          {presets.map((preset) => {
            const active =
              value.from === preset.from && value.to === preset.to;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset.from, preset.to)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "bg-primary/15 text-primary ring-1 ring-primary/30"
                    : "bg-background/80 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Calendario responsive (1 mes en móvil, 2 en escritorio) */}
        <div className="p-1">
          <Calendar
            mode="range"
            locale={es}
            selected={draft}
            defaultMonth={draft?.from ?? committedRange?.from ?? today}
            onSelect={setDraft}
            numberOfMonths={isWide ? 2 : 1}
            captionLayout="dropdown"
            startMonth={new Date(2000, 0)}
            endMonth={new Date(today.getFullYear() + 1, 11)}
          />
        </div>

        {/* Pie con resumen y acciones */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/30 px-3 py-2.5">
          <span className="text-xs text-muted-foreground tabular-nums">
            {draft?.from
              ? formatShortRange(draft.from, draft.to ?? draft.from)
              : "Seleccione un rango"}
          </span>

          <div className="flex items-center gap-1.5">
            {onReset && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="h-8 gap-1 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" />
                Reiniciar
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!draft?.from}
              onClick={handleApply}
              className="h-8 gap-1 px-2.5 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
            >
              <Check className="size-3.5" />
              Aplicar
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
