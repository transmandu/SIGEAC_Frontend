"use client";

import { format } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowUpRight, CalendarX2, ListFilter, X } from "lucide-react";

import { EmptyState } from "@/components/misc/EmptyState";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { formatSidebarTime } from "./calendar-date-helpers";
import type { LocalCalendarEvent } from "./types";

interface CalendarAgendaSidebarProps {
  currentMonth: Date;
  selectedDayDate: Date | null;
  onClearSelectedDay: () => void;
  availableFilterKeys: string[];
  hiddenSourceKeys: Set<string>;
  sourceLabels: Record<string, string>;
  onToggleFilter: (key: string) => void;
  isLoading: boolean;
  eventsInView: LocalCalendarEvent[];
  onSelectEvent: (event: LocalCalendarEvent) => void;
  onOpenEventUrl: (url: string) => void;
}

export function CalendarAgendaSidebar({
  currentMonth,
  selectedDayDate,
  onClearSelectedDay,
  availableFilterKeys,
  hiddenSourceKeys,
  sourceLabels,
  onToggleFilter,
  isLoading,
  eventsInView,
  onSelectEvent,
  onOpenEventUrl,
}: CalendarAgendaSidebarProps) {
  const activeFilterCount = hiddenSourceKeys.size;

  return (
    <aside className="flex w-full shrink-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60 lg:h-full lg:w-80">
      <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-sm font-semibold capitalize">
            {selectedDayDate
              ? format(selectedDayDate, "EEEE d 'de' MMMM", { locale: es })
              : format(currentMonth, "MMMM yyyy", { locale: es })}
          </h2>
          {selectedDayDate && (
            <button
              type="button"
              onClick={onClearSelectedDay}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border/60 bg-background px-1.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="size-3" />
              Mes
            </button>
          )}
        </div>

        {availableFilterKeys.length > 1 && (
          <DropdownMenu>
            <TooltipProvider disableHoverableContent>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Filtrar por tipo"
                      className="relative size-7"
                    >
                      <ListFilter className="size-4" />
                      {activeFilterCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-primary" />
                      )}
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  Filtrar por tipo
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <DropdownMenuContent align="end">
              {availableFilterKeys.map((key) => (
                <DropdownMenuCheckboxItem
                  key={key}
                  checked={!hiddenSourceKeys.has(key)}
                  onCheckedChange={() => onToggleFilter(key)}
                  onSelect={(e) => e.preventDefault()}
                >
                  {sourceLabels[key] ?? key}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-2 p-3 lg:overflow-y-auto">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : eventsInView.length === 0 ? (
          <div className="flex h-full min-h-40 items-center justify-center py-6">
            <EmptyState
              icon={CalendarX2}
              title={
                selectedDayDate
                  ? "Sin eventos para este día"
                  : "Sin eventos este mes"
              }
              description={
                selectedDayDate
                  ? "Seleccione otro día o vuelva a la vista del mes completo."
                  : "No hay actividades programadas en el periodo visible."
              }
            />
          </div>
        ) : (
          <TooltipProvider disableHoverableContent delayDuration={200}>
            {eventsInView.map((event) => {
              if (event.editable) {
                return (
                  <Tooltip key={event.id}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => onSelectEvent(event)}
                        className="w-full rounded-lg border border-slate-200 bg-background/60 p-2.5 text-left text-sm transition-colors hover:border-primary/40 hover:bg-muted/40 dark:border-slate-700/60"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor: event.color ?? "#8b5cf6",
                            }}
                          />
                          <p className="truncate font-medium leading-tight">
                            {event.title}
                          </p>
                        </div>
                        <p className="mt-1 pl-4 text-xs text-muted-foreground">
                          {formatSidebarTime(event)}
                        </p>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>{event.title}</TooltipContent>
                  </Tooltip>
                );
              }

              if (event.url) {
                return (
                  <Tooltip key={event.id}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => onOpenEventUrl(event.url as string)}
                        className={cn(
                          "group w-full rounded-lg border border-transparent p-2.5 text-left text-sm transition-colors",
                          "hover:border-primary/30 hover:bg-muted/40",
                          event.display === "marker"
                            ? "opacity-80"
                            : "bg-muted/25",
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                event.color ?? "hsl(var(--muted-foreground))",
                            }}
                          />
                          <p className="truncate leading-tight">
                            {event.title}
                          </p>
                          <ArrowUpRight className="ml-auto size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                        </div>
                        <p className="mt-1 pl-4 text-xs text-muted-foreground">
                          {formatSidebarTime(event)}
                        </p>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Ver detalle: {event.title}</TooltipContent>
                  </Tooltip>
                );
              }

              return (
                <Tooltip key={event.id}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => onSelectEvent(event)}
                      className={cn(
                        "w-full rounded-lg border border-transparent p-2.5 text-left text-sm transition-colors hover:bg-muted/40",
                        event.display === "marker"
                          ? "opacity-80"
                          : "bg-muted/25",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              event.color ?? "hsl(var(--muted-foreground))",
                          }}
                        />
                        <p className="truncate leading-tight">{event.title}</p>
                      </div>
                      <p className="mt-1 pl-4 text-xs text-muted-foreground">
                        {formatSidebarTime(event)}
                      </p>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{event.title}</TooltipContent>
                </Tooltip>
              );
            })}
          </TooltipProvider>
        )}
      </div>
    </aside>
  );
}
