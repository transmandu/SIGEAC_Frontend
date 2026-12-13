"use client";

import { useMemo } from "react";
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  max,
  min,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import { cn } from "@/lib/utils";
import { DayCell } from "./DayCell";
import { LocalCalendarEvent } from "./types";

const WEEKDAY_HEADERS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

interface MonthGridProps {
  month: Date;
  today: Date;
  events: LocalCalendarEvent[];
  shortLabels: Record<string, string>;
  selectedDayKey: string | null;
  onSelectDayMobile: (dayKey: string) => void;
  onSelectEvent: (event: LocalCalendarEvent) => void;
}

/** "yyyy-MM-dd" propio (no toISOString): un Date de medianoche local no se corre de día al armar la clave. */
export function dayKeyOf(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function MonthGrid({
  month,
  today,
  events,
  shortLabels,
  selectedDayKey,
  onSelectDayMobile,
  onSelectEvent,
}: MonthGridProps) {
  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = useMemo(
    () => eachDayOfInterval({ start: gridStart, end: gridEnd }),
    [gridStart, gridEnd],
  );

  const weekCount = days.length / 7;

  const eventsByDay = useMemo(() => {
    const map = new Map<string, LocalCalendarEvent[]>();

    for (const event of events) {
      const clampedStart = max([event.start, gridStart]);
      const clampedEnd = min([event.end, gridEnd]);
      if (clampedStart > clampedEnd) continue;

      for (const day of eachDayOfInterval({
        start: clampedStart,
        end: clampedEnd,
      })) {
        const key = dayKeyOf(day);
        const list = map.get(key);
        if (list) list.push(event);
        else map.set(key, [event]);
      }
    }

    return map;
  }, [events, gridStart, gridEnd]);

  return (
    <div
      className="grid min-h-0 flex-1 grid-cols-7 max-lg:h-auto max-lg:flex-none max-lg:gap-1 max-lg:p-2.5"
      style={{ gridTemplateRows: `auto repeat(${weekCount}, minmax(0, 1fr))` }}
    >
      {WEEKDAY_HEADERS.map((label, idx) => (
        <div
          key={label}
          className={cn(
            "border-b border-slate-200/80 bg-muted/30 py-2 text-center text-xs font-semibold text-muted-foreground dark:border-slate-700/50 max-lg:border-0 max-lg:bg-transparent max-lg:py-1",
            idx < 6 && "border-r",
          )}
        >
          {label}
        </div>
      ))}

      {days.map((day, idx) => {
        const key = dayKeyOf(day);
        const isLastCol = idx % 7 === 6;
        const isLastRow = idx >= days.length - 7;

        return (
          <DayCell
            key={key}
            day={day}
            dayKey={key}
            today={today}
            events={eventsByDay.get(key) ?? []}
            monthStart={monthStart}
            shortLabels={shortLabels}
            isLastCol={isLastCol}
            isLastRow={isLastRow}
            isSelectedMobile={selectedDayKey === key}
            onSelectDayMobile={onSelectDayMobile}
            onSelectEvent={onSelectEvent}
          />
        );
      })}
    </div>
  );
}
