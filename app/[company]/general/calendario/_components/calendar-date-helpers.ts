import { format, isSameDay } from "date-fns";
import { es } from "date-fns/locale";

import { zonedWallClockToUtcIso } from "@/lib/date";
import type { LocalCalendarEvent } from "./types";

export function parseIsoDateLocal(iso: string): Date {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function parseDayKey(dayKey: string): Date {
  const [year, month, day] = dayKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function toBackendDate(
  date: Date,
  allDay: boolean,
  timeZone: string,
): string {
  if (!allDay) return zonedWallClockToUtcIso(date, timeZone);

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} 00:00:00`;
}

export function formatSidebarTime(event: LocalCalendarEvent): string {
  if (event.allDay) {
    return isSameDay(event.start, event.end)
      ? `${format(event.start, "d MMM", { locale: es })} · Todo el día`
      : `${format(event.start, "d MMM", { locale: es })} – ${format(event.end, "d MMM", { locale: es })} · Todo el día`;
  }

  return isSameDay(event.start, event.end)
    ? format(event.start, "d MMM, HH:mm", { locale: es })
    : `${format(event.start, "d MMM, HH:mm", { locale: es })} – ${format(event.end, "d MMM", { locale: es })}`;
}
