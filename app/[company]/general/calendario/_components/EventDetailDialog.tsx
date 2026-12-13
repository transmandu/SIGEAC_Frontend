"use client";

import { format, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import {
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  NotebookText,
  PencilLine,
  Trash2,
} from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { DialogButton } from "@/components/misc/DialogButton";
import { TagBadge } from "@/components/misc/TagBadge";
import { Dialog } from "@/components/ui/dialog";
import { LocalCalendarEvent } from "./types";

function formatModalDateRange(
  start: Date,
  end: Date,
  allDay: boolean,
): string {
  if (allDay) {
    return isSameDay(start, end)
      ? `${format(start, "d 'de' MMMM, yyyy", { locale: es })} · Todo el día`
      : `${format(start, "d MMM", { locale: es })} – ${format(end, "d 'de' MMMM, yyyy", { locale: es })} · Todo el día`;
  }

  if (isSameDay(start, end)) {
    return `${format(start, "d 'de' MMMM, yyyy · HH:mm", { locale: es })} – ${format(end, "HH:mm", { locale: es })}`;
  }

  return `${format(start, "d MMM yyyy, HH:mm", { locale: es })} – ${format(end, "d MMM yyyy, HH:mm", { locale: es })}`;
}

interface EventDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: LocalCalendarEvent | undefined;
  sourceLabel: string;
  onEdit: (event: LocalCalendarEvent) => void;
  onDelete?: (event: LocalCalendarEvent) => void;
  onNavigate: (url: string) => void;
}

export function EventDetailDialog({
  open,
  onOpenChange,
  event,
  sourceLabel,
  onEdit,
  onDelete,
  onNavigate,
}: EventDetailDialogProps) {
  if (!event) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        lockOutside={false}
        className="sm:max-w-lg"
        icon={CalendarDays}
        title={<span className="wrap-anywhere">{event.title}</span>}
        description={
          <TagBadge tone="slate" className="mt-1">
            {event.color && (
              <span
                className="mr-1.5 inline-block size-2 rounded-full"
                style={{ backgroundColor: event.color }}
              />
            )}
            {sourceLabel}
          </TagBadge>
        }
        footer={
          <>
            {event.editable && onDelete && (
              <DialogButton
                tone="danger"
                icon={<Trash2 className="size-4" />}
                className="sm:mr-auto"
                onClick={() => {
                  onOpenChange(false);
                  onDelete(event);
                }}
              >
                Eliminar
              </DialogButton>
            )}

            <DialogButton tone="secondary" onClick={() => onOpenChange(false)}>
              Cerrar
            </DialogButton>

            {event.url && (
              <DialogButton
                tone="primary"
                icon={<ArrowUpRight className="size-4" />}
                onClick={() => {
                  onOpenChange(false);
                  onNavigate(event.url as string);
                }}
              >
                Ver detalle
              </DialogButton>
            )}

            {event.editable && (
              <DialogButton
                tone="primary"
                icon={<PencilLine className="size-4" />}
                onClick={() => {
                  onOpenChange(false);
                  onEdit(event);
                }}
              >
                Editar
              </DialogButton>
            )}
          </>
        }
      >
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-900/60">
          <dl className="divide-y divide-border/60">
            <div className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <dt className="flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
                <CalendarClock className="size-3.5" />
                Fecha
              </dt>
              <dd className="text-sm font-medium text-slate-700 wrap-anywhere sm:text-right dark:text-slate-200 max-sm:text-base">
                {formatModalDateRange(
                  event.start,
                  event.end,
                  event.allDay ?? false,
                )}
              </dd>
            </div>

            {event.description && (
              <div className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0">
                <dt className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
                  <NotebookText className="size-3.5" />
                  Descripción
                </dt>
                <dd className="text-sm whitespace-pre-line text-slate-600 wrap-anywhere dark:text-slate-300 max-sm:text-base">
                  {event.description}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </FormDialogContent>
    </Dialog>
  );
}
