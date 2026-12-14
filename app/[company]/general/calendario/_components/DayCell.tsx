"use client";

import { useDroppable } from "@dnd-kit/core";
import { isSameDay } from "date-fns";
import { CalendarDays } from "lucide-react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { EventPill } from "./EventPill";
import { LocalCalendarEvent } from "./types";

const MAX_VISIBLE_PILLS = 3;
const MAX_MOBILE_DOTS = 3;
const DEFAULT_DOT_COLOR = "#8b5cf6";

interface DayCellProps {
  day: Date;
  dayKey: string;
  today: Date;
  events: LocalCalendarEvent[];
  monthStart: Date;
  shortLabels: Record<string, string>;
  isLastCol: boolean;
  isLastRow: boolean;
  isSelectedMobile: boolean;
  onSelectDayMobile: (dayKey: string) => void;
  onSelectEvent: (event: LocalCalendarEvent) => void;
}

export function DayCell({
  day,
  dayKey,
  today,
  events,
  monthStart,
  shortLabels,
  isLastCol,
  isLastRow,
  isSelectedMobile,
  onSelectDayMobile,
  onSelectEvent,
}: DayCellProps) {
  const { setNodeRef, isOver } = useDroppable({ id: dayKey });

  const isToday = isSameDay(day, today);
  const inCurrentMonth =
    day.getMonth() === monthStart.getMonth() &&
    day.getFullYear() === monthStart.getFullYear();

  const visible = events.slice(0, MAX_VISIBLE_PILLS);
  const overflow = events.slice(MAX_VISIBLE_PILLS);
  const mobileDots = events.slice(0, MAX_MOBILE_DOTS);

  const labelOf = (event: LocalCalendarEvent) =>
    (event.sourceKey && shortLabels[event.sourceKey]) ||
    (event.display === "marker" ? "Vencimiento" : event.title);

  return (
    <div
      ref={setNodeRef}
      className={cn(
        // Escritorio (lg+): solo divisores internos (sin duplicar el borde exterior de la tarjeta).
        "flex h-full min-h-0 flex-col gap-1 overflow-hidden border-slate-200/80 p-1.5 dark:border-slate-700/50",
        !isLastCol && "lg:border-r",
        !isLastRow && "lg:border-b",
        // Móvil y tablet (< lg): mini-celda interactiva compacta sin bordes pesados.
        "max-lg:h-11 max-lg:items-center max-lg:justify-center max-lg:rounded-lg max-lg:border-0 max-lg:p-0",
        !inCurrentMonth &&
          "bg-muted/20 text-muted-foreground/60 max-lg:bg-transparent max-lg:opacity-40",
        isOver && "bg-primary/10 ring-1 ring-inset ring-primary/40",
      )}
    >
      {/* ── MÓVIL / TABLET (< lg): mini-celda interactiva con puntos de color ── */}
      <button
        type="button"
        onClick={() => onSelectDayMobile(dayKey)}
        aria-pressed={isSelectedMobile}
        aria-label={`${day.getDate()}, ${events.length} ${events.length === 1 ? "evento" : "eventos"}`}
        className={cn(
          "hidden size-full flex-col items-center justify-center gap-1 rounded-lg transition-colors max-lg:flex",
          "touch-manipulation [-webkit-tap-highlight-color:transparent] active:scale-95",
          isSelectedMobile
            ? "bg-primary/12 text-primary ring-1 ring-primary/40 dark:bg-primary/20"
            : "hover:bg-muted/60",
        )}
      >
        <span
          className={cn(
            "grid size-6 place-items-center rounded-full text-xs font-medium tabular-nums",
            isToday && "bg-primary font-semibold text-primary-foreground",
            isSelectedMobile && !isToday && "font-semibold text-primary",
          )}
        >
          {day.getDate()}
        </span>
        <span className="flex h-1.5 items-center justify-center gap-0.5">
          {mobileDots.map((event) => (
            <span
              key={event.id}
              className="size-1.5 rounded-full"
              style={{ backgroundColor: event.color ?? DEFAULT_DOT_COLOR }}
            />
          ))}
        </span>
      </button>

      {/* ── ESCRITORIO (lg+): número de día + chips + popover "+N más" ── */}
      <span
        className={cn(
          "mb-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-medium tabular-nums max-lg:hidden",
          isToday
            ? "bg-primary font-semibold text-primary-foreground"
            : "text-slate-700 dark:text-slate-300",
        )}
      >
        {day.getDate()}
      </span>

      <div className="flex min-h-0 flex-1 flex-col gap-1 max-lg:hidden">
        {visible.map((event) => (
          <EventPill
            key={event.id}
            event={event}
            dayKey={dayKey}
            label={labelOf(event)}
            onClick={() => onSelectEvent(event)}
          />
        ))}

        {overflow.length > 0 && (
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="w-full truncate rounded-md px-1.5 py-0.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                +{overflow.length} más
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="center"
              sideOffset={6}
              collisionPadding={12}
              className="w-64 space-y-1.5 rounded-xl border border-slate-200 p-2.5 shadow-lg dark:border-slate-700/60"
            >
              <p className="flex items-center gap-1.5 border-b border-border/60 px-1 pb-1.5 text-xs font-semibold text-muted-foreground">
                <CalendarDays className="size-3.5" />
                Resto del día ({overflow.length})
              </p>
              <div className="space-y-1">
                {overflow.map((event) => (
                  <EventPill
                    key={event.id}
                    event={event}
                    dayKey={`${dayKey}:overflow`}
                    label={labelOf(event)}
                    onClick={() => onSelectEvent(event)}
                  />
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  );
}
