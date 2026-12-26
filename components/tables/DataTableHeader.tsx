"use client";

import * as React from "react";
import { type RowData } from "@tanstack/react-table";
import type { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { LucideIcon } from "lucide-react";
import {
  ArrowDownIcon,
  ArrowDownNarrowWide,
  ArrowUpIcon,
  CalendarDays,
  CalendarX,
  Check,
  Clock,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

import { TimeField } from "@/components/misc/TimeField";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
import { companyNow, parseCalendarDate, toCalendarPayload } from "@/lib/date";
import { type AppColumn } from "@/lib/table";
import { cn } from "@/lib/utils";

/** Valor del filtro cuando `dateRangeFilter` está activo — ambos límites opcionales, inclusive. */
export interface DateRangeFilterValue {
  from?: string;
  to?: string;
}

/**
 * filterFn para columnas de fecha con `dateRangeFilter`: compara el prefijo
 * ISO (`yyyy-MM-dd`) de la celda contra el rango — orden lexicográfico basta
 * porque ISO ya ordena igual que la fecha real.
 */
export function dateRangeFilterFn<TData>(
  row: { getValue: (columnId: string) => unknown },
  columnId: string,
  filterValue: DateRangeFilterValue,
): boolean {
  if (!filterValue?.from && !filterValue?.to) return true;
  const raw = row.getValue(columnId);
  if (!raw) return false;
  const cellDate =
    raw instanceof Date
      ? (toCalendarPayload(raw) ?? "")
      : String(raw).slice(0, 10);
  if (!cellDate) return false;
  if (filterValue.from && cellDate < filterValue.from) return false;
  if (filterValue.to && cellDate > filterValue.to) return false;
  return true;
}

/** Valor del filtro cuando `timeRangeFilter` está activo — ambos límites `HH:mm` opcionales, inclusive. */
export interface TimeRangeFilterValue {
  from?: string;
  to?: string;
}

const normalizeHhMm = (raw: unknown): string => {
  if (raw === null || raw === undefined) return "";
  const match = String(raw).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return "";
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return "";
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

/**
 * filterFn para columnas de hora con `timeRangeFilter`: compara `HH:mm`
 * normalizado contra el rango `[from, to]` (inclusive).
 */
export function timeRangeFilterFn<TData>(
  row: { getValue: (columnId: string) => unknown },
  columnId: string,
  filterValue: TimeRangeFilterValue,
): boolean {
  if (!filterValue?.from && !filterValue?.to) return true;
  const cellTime = normalizeHhMm(row.getValue(columnId));
  if (!cellTime) return false;
  if (filterValue.from && cellTime < filterValue.from) return false;
  if (filterValue.to && cellTime > filterValue.to) return false;
  return true;
}

/**
 * filterFn de coincidencia exacta para columnas con `filterOptions` (Select).
 * Evita que "PENDIENTE" coincida con subcadenas inesperadas o falle con booleanos.
 */
export function exactOptionFilterFn<TData>(
  row: { getValue: (columnId: string) => unknown },
  columnId: string,
  filterValue: string,
): boolean {
  if (!filterValue) return true;
  const raw = row.getValue(columnId);
  if (raw === null || raw === undefined) return false;
  return String(raw) === String(filterValue);
}

type Align = "left" | "center" | "right";

export interface FilterOption {
  value: string;
  label: string;
}

interface DataTableColumnHeaderProps<
  TData extends RowData,
  TValue,
> extends React.HTMLAttributes<HTMLDivElement> {
  column: AppColumn<TData, TValue>;
  title: string;
  filter?: boolean;
  /**
   * Opciones fijas (Select). Con `filter` también activo, el mismo input filtra
   * tanto la lista de opciones (atajos exactos) como la tabla en vivo por
   * coincidencia parcial.
   */
  filterOptions?: FilterOption[];
  /** Añade un buscador sobre la lista; se activa automáticamente a partir de 7 opciones. */
  searchableOptions?: boolean;
  /** Texto de ayuda bajo el input de texto libre. */
  filterHint?: string;
  /**
   * Filtro por rango de fechas (desde/hasta) con calendario inline y presets
   * (`7D`, `30D`, `Mes`). En modo cliente la columna debe usar `filterFn: dateRangeFilterFn`.
   */
  dateRangeFilter?: boolean;
  /**
   * Filtro por rango horario (`HH:mm` desde/hasta) con presets de jornada
   * (`Mañana`, `Tarde`, `Noche`). En modo cliente la columna debe usar `filterFn: timeRangeFilterFn`.
   */
  timeRangeFilter?: boolean;
  icon?: LucideIcon;
  align?: Align;
}

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function DataTableColumnHeader<TData extends RowData, TValue>({
  column,
  filter = false,
  filterOptions,
  searchableOptions = false,
  filterHint,
  dateRangeFilter = false,
  timeRangeFilter = false,
  title,
  icon: Icon,
  align = "center",
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  const rawFilterValue = column.getFilterValue();
  const filterValue = typeof rawFilterValue === "string" ? rawFilterValue : "";
  const dateRangeValue: DateRangeFilterValue =
    dateRangeFilter && rawFilterValue && typeof rawFilterValue === "object"
      ? (rawFilterValue as DateRangeFilterValue)
      : {};
  const timeRangeValue: TimeRangeFilterValue =
    timeRangeFilter && rawFilterValue && typeof rawFilterValue === "object"
      ? (rawFilterValue as TimeRangeFilterValue)
      : {};

  const fromDate = parseCalendarDate(dateRangeValue.from);
  const toDate = parseCalendarDate(dateRangeValue.to);

  const [open, setOpen] = React.useState(false);
  const [calendarMonth, setCalendarMonth] = React.useState<Date>(
    () => fromDate ?? companyNow(),
  );
  const [optionSearchState, setOptionSearchState] = React.useState("");

  const hasOptions = !!filterOptions?.length;
  const isHybrid = filter && hasOptions;
  const sorted = column.getIsSorted();
  const hasDateFilter = !!fromDate || !!toDate;
  const hasTimeFilter = !!timeRangeValue.from || !!timeRangeValue.to;
  const hasFilter = dateRangeFilter
    ? hasDateFilter
    : timeRangeFilter
      ? hasTimeFilter
      : filterValue.length > 0;
  const hasActiveState = !!sorted || hasFilter;

  const optionSearch = isHybrid ? filterValue : optionSearchState;
  const setOptionSearch = isHybrid
    ? (value: string) => column.setFilterValue(value || undefined)
    : setOptionSearchState;

  const visibleOptions = !filterOptions
    ? []
    : normalize(optionSearch)
      ? filterOptions.filter((option) =>
          normalize(option.label).includes(normalize(optionSearch)),
        )
      : filterOptions;

  const canSort = column.getCanSort();

  const justify =
    align === "left"
      ? "justify-start"
      : align === "right"
        ? "justify-end"
        : "justify-center";

  // Sin orden ni filtro: solo título plano con la misma métrica.
  if (
    !canSort &&
    !filter &&
    !hasOptions &&
    !dateRangeFilter &&
    !timeRangeFilter
  ) {
    return (
      <div className={cn("flex items-center", justify, className)}>
        <span className="flex h-8 items-center gap-1.5 px-2 text-[13px] font-medium normal-case">
          {Icon ? <Icon className="size-4 opacity-70" /> : null}
          <span className="truncate">{title}</span>
        </span>
      </div>
    );
  }

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next && dateRangeFilter) {
      setCalendarMonth(fromDate ?? companyNow());
    }
    if (!next && !isHybrid) {
      setOptionSearchState("");
    }
  };

  const handleReset = () => {
    column.clearSorting();
    column.setFilterValue(undefined);
    setOptionSearchState("");
  };

  const applyRange = (range: DateRange | undefined) => {
    if (!range?.from) {
      column.setFilterValue(undefined);
      return;
    }
    const end = range.to ?? range.from;
    column.setFilterValue({
      from: toCalendarPayload(range.from),
      to: toCalendarPayload(end),
    } satisfies DateRangeFilterValue);
    setCalendarMonth(range.from);
  };

  const applyPreset = (start: Date, end: Date) => {
    column.setFilterValue({
      from: toCalendarPayload(start),
      to: toCalendarPayload(end),
    } satisfies DateRangeFilterValue);
    setCalendarMonth(start);
  };

  const applyTimeRange = (next: TimeRangeFilterValue) => {
    const cleaned: TimeRangeFilterValue = {
      ...(next.from ? { from: next.from } : {}),
      ...(next.to ? { to: next.to } : {}),
    };
    column.setFilterValue(
      cleaned.from || cleaned.to ? cleaned : undefined,
    );
  };

  const rangeLabel = () => {
    if (!fromDate) return "Seleccione un día o un rango de fechas.";
    if (!toDate || fromDate.getTime() === toDate.getTime()) {
      return format(fromDate, "dd MMM yyyy", { locale: es });
    }
    return `${format(fromDate, "dd MMM", { locale: es })} — ${format(toDate, "dd MMM yyyy", { locale: es })}`;
  };

  const toggleSort = (desc: boolean) => {
    if ((desc && sorted === "desc") || (!desc && sorted === "asc")) {
      column.clearSorting();
    } else {
      column.toggleSorting(desc);
    }
  };

  const SortIcon =
    sorted === "desc"
      ? ArrowDownIcon
      : sorted === "asc"
        ? ArrowUpIcon
        : ArrowDownNarrowWide;

  const showSearchableList =
    hasOptions &&
    (isHybrid || searchableOptions || (filterOptions?.length ?? 0) >= 8);
  const showCompactSelect = hasOptions && !showSearchableList;
  const ALL_OPTION_VALUE = "__all__";

  return (
    <div className={cn("flex items-center", justify, className)}>
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              "relative h-8 gap-1.5 px-2 text-[13px] font-medium normal-case transition-colors data-[state=open]:bg-accent",
              hasActiveState && "text-primary hover:text-primary",
            )}
          >
            {Icon ? <Icon className="size-4 opacity-70" /> : null}
            <span className="truncate">{title}</span>
            {dateRangeFilter ? (
              <span className="inline-flex shrink-0 items-center gap-0.5">
                <CalendarDays
                  className={cn(
                    "size-3.5 shrink-0",
                    hasActiveState ? "text-primary" : "opacity-70",
                  )}
                />
                {sorted ? (
                  <SortIcon className="size-3 shrink-0 text-primary" />
                ) : null}
              </span>
            ) : timeRangeFilter ? (
              <span className="inline-flex shrink-0 items-center gap-0.5">
                <Clock
                  className={cn(
                    "size-3.5 shrink-0",
                    hasActiveState ? "text-primary" : "opacity-70",
                  )}
                />
                {sorted ? (
                  <SortIcon className="size-3 shrink-0 text-primary" />
                ) : null}
              </span>
            ) : canSort ? (
              <SortIcon
                className={cn(
                  "size-3.5 shrink-0",
                  hasActiveState ? "text-primary" : "opacity-70",
                )}
              />
            ) : null}
            {hasFilter && !dateRangeFilter && !timeRangeFilter ? (
              <span
                aria-hidden
                className="size-1.5 shrink-0 rounded-full bg-primary"
              />
            ) : null}
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="center"
          side="bottom"
          sideOffset={8}
          collisionPadding={12}
          onOpenAutoFocus={(e) => {
            // Evita enfocar el primer botón (dispararía tooltips como el de 7D).
            if (
              dateRangeFilter ||
              timeRangeFilter ||
              (!filter && !showSearchableList)
            ) {
              e.preventDefault();
            }
          }}
          onInteractOutside={(event) => {
            const target = event.target as HTMLElement | null;
            if (
              target?.closest(
                "[data-radix-select-viewport], [role='listbox'], [data-radix-popper-content-wrapper]",
              )
            ) {
              event.preventDefault();
            }
          }}
          className={cn(
            "max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 p-3 shadow-lg dark:border-slate-700/60",
            dateRangeFilter ? "w-auto" : timeRangeFilter ? "w-80" : "w-68",
          )}
        >
          {/* ── MODO FECHA (referencia RequisitionDateFilter) ── */}
          {dateRangeFilter ? (
            <>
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
                        disabled={!hasDateFilter}
                        aria-label="Limpiar filtro de fecha"
                        onClick={() => column.setFilterValue(undefined)}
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
                selected={{ from: fromDate, to: toDate }}
                month={calendarMonth}
                onMonthChange={setCalendarMonth}
                onSelect={applyRange}
              />

              <p className="mt-1.5 text-center text-xs text-muted-foreground">
                {rangeLabel()}
              </p>

              {canSort ? (
                <>
                  <div className="my-2.5 h-px bg-border/60" />
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={sorted === "desc" ? "secondary" : "ghost"}
                      className={cn(
                        "h-7 px-2 text-xs",
                        sorted === "desc" &&
                          "bg-primary/10 font-semibold text-primary hover:bg-primary/15",
                      )}
                      onClick={() => toggleSort(true)}
                    >
                      <ArrowDownIcon className="mr-1 size-3.5 shrink-0" />
                      Más recientes
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={sorted === "asc" ? "secondary" : "ghost"}
                      className={cn(
                        "h-7 px-2 text-xs",
                        sorted === "asc" &&
                          "bg-primary/10 font-semibold text-primary hover:bg-primary/15",
                      )}
                      onClick={() => toggleSort(false)}
                    >
                      <ArrowUpIcon className="mr-1 size-3.5 shrink-0" />
                      Más antiguas
                    </Button>
                  </div>
                </>
              ) : null}
            </>
          ) : timeRangeFilter ? (
            <div className="space-y-3">
              {/* Atajos por jornada */}
              <div className="flex items-center gap-1">
                {[
                  { label: "Mañana", from: "06:00", to: "11:59" },
                  { label: "Tarde", from: "12:00", to: "17:59" },
                  { label: "Noche", from: "18:00", to: "23:59" },
                ].map((preset) => {
                  const active =
                    timeRangeValue.from === preset.from &&
                    timeRangeValue.to === preset.to;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        applyTimeRange(
                          active
                            ? {}
                            : { from: preset.from, to: preset.to },
                        )
                      }
                      className={cn(
                        "flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                        active
                          ? "bg-primary/15 text-primary ring-1 ring-primary/30"
                          : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Rango horario manual */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <span className="block text-xs font-medium text-muted-foreground select-none">
                    Desde
                  </span>
                  <TimeField
                    value={timeRangeValue.from ?? ""}
                    onChange={(from) =>
                      applyTimeRange({ ...timeRangeValue, from })
                    }
                    minuteStep={15}
                  />
                </div>
                <div className="space-y-1">
                  <span className="block text-xs font-medium text-muted-foreground select-none">
                    Hasta
                  </span>
                  <TimeField
                    value={timeRangeValue.to ?? ""}
                    onChange={(to) =>
                      applyTimeRange({ ...timeRangeValue, to })
                    }
                    minuteStep={15}
                  />
                </div>
              </div>

              {canSort ? (
                <>
                  <div className="h-px bg-border/60" />
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={sorted === "asc" ? "secondary" : "ghost"}
                      className={cn(
                        "h-7 px-2 text-xs",
                        sorted === "asc" &&
                          "bg-primary/10 font-semibold text-primary hover:bg-primary/15",
                      )}
                      onClick={() => toggleSort(false)}
                    >
                      <ArrowUpIcon className="mr-1 size-3.5 shrink-0" />
                      Más temprano
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={sorted === "desc" ? "secondary" : "ghost"}
                      className={cn(
                        "h-7 px-2 text-xs",
                        sorted === "desc" &&
                          "bg-primary/10 font-semibold text-primary hover:bg-primary/15",
                      )}
                      onClick={() => toggleSort(true)}
                    >
                      <ArrowDownIcon className="mr-1 size-3.5 shrink-0" />
                      Más tarde
                    </Button>
                  </div>
                </>
              ) : null}
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* ── SELECT COMPACTO (Estados, Tipos, Categorías) ── */}
              {showCompactSelect ? (
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-muted-foreground select-none">
                    Filtrar por {title.toLowerCase()}
                  </span>
                  <Select
                    value={filterValue || ALL_OPTION_VALUE}
                    onValueChange={(value) => {
                      column.setFilterValue(
                        value === ALL_OPTION_VALUE ? undefined : value,
                      );
                      setOpen(false);
                    }}
                  >
                    <SelectTrigger className="h-8 w-full rounded-lg border-slate-200/80 bg-white/80 text-xs shadow-xs dark:border-slate-700/70 dark:bg-slate-900/60">
                      <SelectValue placeholder="Todas" />
                    </SelectTrigger>
                    <SelectContent position="popper" sideOffset={4}>
                      <SelectItem value={ALL_OPTION_VALUE} className="text-xs">
                        Todas
                      </SelectItem>
                      {filterOptions!.map((option) => (
                        <SelectItem
                          key={option.value}
                          value={option.value}
                          className="text-xs"
                        >
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {/* ── BUSCADOR (texto libre o listas largas con búsqueda) ── */}
              {filter || showSearchableList ? (
                <div className="space-y-1.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={
                        isHybrid
                          ? optionSearch
                          : filter
                            ? filterValue
                            : optionSearch
                      }
                      onChange={(e) => {
                        if (isHybrid) {
                          setOptionSearch(e.target.value);
                        } else if (filter) {
                          column.setFilterValue(e.target.value || undefined);
                        } else {
                          setOptionSearchState(e.target.value);
                        }
                      }}
                      placeholder={`Buscar ${title.toLowerCase()}...`}
                      className="h-8 rounded-lg border-slate-200/80 bg-white/80 pr-8 pl-8 text-xs shadow-xs dark:border-slate-700/70 dark:bg-slate-900/60"
                    />
                    {(filter ? filterValue : optionSearch).length > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (filter) {
                            column.setFilterValue(undefined);
                          } else {
                            setOptionSearchState("");
                          }
                        }}
                        aria-label="Limpiar búsqueda"
                        className="absolute top-1/2 right-1.5 grid size-5 -translate-y-1/2 place-items-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <X className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                  {filterHint && !hasOptions ? (
                    <p className="text-xs text-muted-foreground">
                      {filterHint}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* ── LISTA CON BÚSQUEDA (listas largas ≥ 8 opciones o híbridas) ── */}
              {showSearchableList ? (
                <div className="max-h-52 space-y-0.5 overflow-y-auto rounded-lg border border-border/60 bg-muted/20 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      column.setFilterValue(undefined);
                      if (!isHybrid) setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors",
                      !filterValue
                        ? "bg-primary/10 font-semibold text-primary"
                        : "text-foreground/80 hover:bg-muted/70",
                    )}
                  >
                    <span className="truncate">Todas</span>
                    {!filterValue ? (
                      <Check className="size-3.5 shrink-0" />
                    ) : null}
                  </button>

                  {visibleOptions.length > 0 ? (
                    visibleOptions.map((option) => {
                      const active = filterValue === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            column.setFilterValue(
                              active ? undefined : option.value,
                            );
                            if (!isHybrid) setOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors",
                            active
                              ? "bg-primary/10 font-semibold text-primary"
                              : "text-foreground/80 hover:bg-muted/70",
                          )}
                        >
                          <span className="truncate">{option.label}</span>
                          {active ? (
                            <Check className="size-3.5 shrink-0" />
                          ) : null}
                        </button>
                      );
                    })
                  ) : (
                    <p className="px-2 py-3 text-center text-xs text-muted-foreground">
                      Sin coincidencias.
                    </p>
                  )}
                </div>
              ) : null}

              {/* ── ORDEN ASCENDENTE / DESCENDENTE ── */}
              {canSort ? (
                <div className="space-y-1.5">
                  {filter || hasOptions ? (
                    <div className="h-px bg-border/60" />
                  ) : null}
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={sorted === "asc" ? "secondary" : "ghost"}
                      className={cn(
                        "h-7 px-2 text-xs",
                        sorted === "asc" &&
                          "bg-primary/10 font-semibold text-primary hover:bg-primary/15",
                      )}
                      onClick={() => toggleSort(false)}
                    >
                      <ArrowUpIcon className="mr-1 size-3.5 shrink-0" />
                      Ascendente
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={sorted === "desc" ? "secondary" : "ghost"}
                      className={cn(
                        "h-7 px-2 text-xs",
                        sorted === "desc" &&
                          "bg-primary/10 font-semibold text-primary hover:bg-primary/15",
                      )}
                      onClick={() => toggleSort(true)}
                    >
                      <ArrowDownIcon className="mr-1 size-3.5 shrink-0" />
                      Descendente
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* ── PIE: LIMPIAR FILTRO / ORDEN ── */}
          {hasActiveState ? (
            <>
              <div className="my-2.5 h-px bg-border/60" />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 w-full justify-center px-2 text-xs text-muted-foreground hover:text-foreground"
                onClick={handleReset}
              >
                <RotateCcw className="mr-1.5 size-3.5 shrink-0" />
                {hasFilter ? "Limpiar filtros" : "Limpiar orden"}
              </Button>
            </>
          ) : null}
        </PopoverContent>
      </Popover>
    </div>
  );
}
