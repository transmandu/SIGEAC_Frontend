"use client";

import { useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CalendarDays,
  CalendarX,
} from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { MyRequisitionSortDir } from "@/hooks/general/requisiciones/useGetMyRequisitions";
import { companyNow, parseCalendarDate, toCalendarPayload } from "@/lib/date";
import { cn } from "@/lib/utils";

interface Props {
  title?: string;
  dateFrom?: string;
  dateTo?: string;
  onDateRangeChange: (from?: string, to?: string) => void;
  sortDir: MyRequisitionSortDir;
  onSortDirChange: (dir: MyRequisitionSortDir) => void;
  /** `header`: dentro de cabecera de tabla; `toolbar`: botón de barra móvil. */
  variant?: "header" | "toolbar";
}

export default function RequisitionDateFilter({
  title = "Fecha de creación",
  dateFrom,
  dateTo,
  onDateRangeChange,
  sortDir,
  onSortDirChange,
  variant = "header",
}: Props) {
  const from = parseCalendarDate(dateFrom);
  const to = parseCalendarDate(dateTo);

  const [calendarMonth, setCalendarMonth] = useState<Date>(
    () => from ?? companyNow(),
  );

  const hasFilter = !!from || !!to;

  const applyRange = (range: DateRange | undefined) => {
    if (!range?.from) {
      onDateRangeChange(undefined, undefined);
      return;
    }

    const end = range.to ?? range.from;
    onDateRangeChange(toCalendarPayload(range.from), toCalendarPayload(end));
    setCalendarMonth(range.from);
  };

  const applyPreset = (start: Date, end: Date) => {
    onDateRangeChange(toCalendarPayload(start), toCalendarPayload(end));
    setCalendarMonth(start);
  };

  const rangeLabel = () => {
    if (!from) return "Filtrar por fecha";
    if (!to || from.getTime() === to.getTime()) {
      return format(from, "dd MMM yyyy", { locale: es });
    }
    return `${format(from, "dd MMM", { locale: es })} — ${format(to, "dd MMM yyyy", { locale: es })}`;
  };

  return (
    <div
      className={cn(
        variant === "header" ? "flex items-center justify-center" : "w-full",
      )}
    >
      <Popover>
        <PopoverTrigger asChild>
          {variant === "toolbar" ? (
            <Button
              type="button"
              variant="outline"
              className={cn(
                "h-8 w-full justify-between gap-2 rounded-lg border-slate-200/60 bg-white/80 px-3 text-xs font-medium text-foreground shadow-xs hover:bg-white max-sm:h-10 max-sm:text-sm dark:border-slate-700/60 dark:bg-slate-900/60 dark:hover:bg-slate-800",
                hasFilter && "border-primary/40 text-primary",
              )}
            >
              <span className="flex min-w-0 items-center gap-2 truncate">
                <CalendarDays className="size-4 shrink-0 opacity-70" />
                <span className="truncate">
                  {hasFilter ? rangeLabel() : "Fecha y orden"}
                </span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {sortDir === "desc" ? "Recientes" : "Antiguas"}
              </span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className={cn(
                "h-8 gap-1.5 px-2 text-[13px] font-medium data-[state=open]:bg-accent",
                hasFilter && "text-primary",
              )}
            >
              <span className="truncate">{title}</span>
              <CalendarDays
                className={cn(
                  "size-3.5",
                  hasFilter ? "text-primary" : "opacity-70",
                )}
              />
            </Button>
          )}
        </PopoverTrigger>

        <PopoverContent
          align="center"
          side="bottom"
          sideOffset={8}
          collisionPadding={12}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="w-auto max-w-[calc(100vw-2rem)] rounded-xl p-3"
        >
          <div className="mb-2 flex items-center justify-center gap-1">
            {[
              {
                label: "7D",
                tooltip: "Últimos 7 días",
                fn: () => {
                  const end = companyNow();
                  const start = companyNow();
                  start.setDate(end.getDate() - 6);
                  applyPreset(start, end);
                },
              },
              {
                label: "30D",
                tooltip: "Últimos 30 días",
                fn: () => {
                  const end = companyNow();
                  const start = companyNow();
                  start.setDate(end.getDate() - 29);
                  applyPreset(start, end);
                },
              },
              {
                label: "Mes",
                tooltip: "Mes actual",
                fn: () => {
                  const today = companyNow();
                  applyPreset(
                    new Date(today.getFullYear(), today.getMonth(), 1),
                    today,
                  );
                },
              },
            ].map((preset) => (
              <TooltipProvider key={preset.label} delayDuration={100}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                      onClick={preset.fn}
                    >
                      {preset.label}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="text-xs" sideOffset={6}>
                    {preset.tooltip}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ))}

            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-7 text-muted-foreground hover:text-foreground"
                    disabled={!hasFilter}
                    aria-label="Limpiar filtro de fecha"
                    onClick={() => onDateRangeChange(undefined, undefined)}
                  >
                    <CalendarX className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="text-xs" sideOffset={6}>
                  Limpiar fecha
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          <Calendar
            mode="range"
            locale={es}
            selected={{ from, to }}
            month={calendarMonth}
            onMonthChange={setCalendarMonth}
            onSelect={applyRange}
          />

          <p className="mt-1.5 text-center text-xs text-muted-foreground">
            {hasFilter
              ? rangeLabel()
              : "Seleccione un día o un rango de fechas."}
          </p>

          <div className="my-2 h-px bg-border/60" />

          <div className="flex items-center justify-center gap-1">
            <Button
              type="button"
              size="sm"
              variant={sortDir === "desc" ? "secondary" : "ghost"}
              className="h-7 px-2.5 text-xs"
              onClick={() => onSortDirChange("desc")}
            >
              <ArrowDownIcon className="mr-1 size-3.5 text-muted-foreground" />
              Más recientes
            </Button>
            <Button
              type="button"
              size="sm"
              variant={sortDir === "asc" ? "secondary" : "ghost"}
              className="h-7 px-2.5 text-xs"
              onClick={() => onSortDirChange("asc")}
            >
              <ArrowUpIcon className="mr-1 size-3.5 text-muted-foreground" />
              Más antiguas
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
