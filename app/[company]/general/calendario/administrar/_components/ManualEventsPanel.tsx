"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarPlus,
  CalendarX2,
  Pencil,
  Trash2,
} from "lucide-react";

import { useDeleteCalendarEvent } from "@/actions/general/calendario/actions";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useGetAllCalendarVisibilityRules } from "@/hooks/general/calendario/useGetAllCalendarVisibilityRules";
import { useGetManualCalendarEvents } from "@/hooks/general/calendario/useGetManualCalendarEvents";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";
import { formatCalendarDate, formatInstant } from "@/lib/date";
import { ManualCalendarEvent } from "@/types";
import { ManualEventDialog } from "./ManualEventDialog";
import { VisibilityRulesEditor } from "./VisibilityRulesEditor";

const ACCORDION_ITEM_CLASS =
  "rounded-xl border! border-slate-200! bg-white dark:border-slate-700/60! dark:bg-slate-900/60";

interface ManualEventsPanelProps {
  company: string;
}

export function ManualEventsPanel({ company }: ManualEventsPanelProps) {
  const timeZone = useCompanyTimezone();
  const {
    data: events = [],
    isLoading,
    isError,
    refetch,
  } = useGetManualCalendarEvents(company);
  const { data: allRules = [], isLoading: isLoadingRules } =
    useGetAllCalendarVisibilityRules(company);
  const { deleteCalendarEvent } = useDeleteCalendarEvent();
  const [dialogOpen, setDialogOpen] = useActionDialog("crear-evento");
  const [editing, setEditing] = useState<ManualCalendarEvent | undefined>();
  const [deleting, setDeleting] = useState<ManualCalendarEvent | undefined>();

  const rulesByEvent = useMemo(() => {
    const map: Record<number, typeof allRules> = {};
    for (const rule of allRules) {
      if (rule.scope_type !== "EVENT" || !rule.calendar_event_id) continue;
      (map[rule.calendar_event_id] ??= []).push(rule);
    }
    return map;
  }, [allRules]);

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    await deleteCalendarEvent.mutateAsync({ id: deleting.id, company });
    setDeleting(undefined);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <ActionTriggerButton
          type="button"
          className="max-sm:w-full"
          onClick={() => {
            setEditing(undefined);
            setDialogOpen(true);
          }}
        >
          <CalendarPlus className="mr-2 size-4" />
          Nuevo evento
        </ActionTriggerButton>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : isError ? (
        <EmptyState
          icon={AlertTriangle}
          tone="error"
          title="No se pudieron cargar los eventos manuales"
          description="Ocurrió un problema al consultar los eventos registrados."
          action={
            <ActionTriggerButton type="button" onClick={() => refetch()}>
              Reintentar
            </ActionTriggerButton>
          }
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title="Sin eventos manuales todavía"
          description="Cree un evento puntual para compartirlo en el calendario de la empresa."
        />
      ) : (
        <Accordion type="multiple" className="flex flex-col gap-2.5">
          {events.map((event) => {
            const eventRules = rulesByEvent[event.id] ?? [];

            return (
              <AccordionItem
                key={event.id}
                value={String(event.id)}
                className={ACCORDION_ITEM_CLASS}
              >
                <div className="flex items-center gap-2 px-4">
                  <AccordionTrigger className="flex-1 py-3.5 text-sm font-semibold hover:no-underline data-[state=open]:pb-2">
                    <div className="flex flex-col items-start gap-1 text-left">
                      <span className="flex flex-wrap items-center gap-2">
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              event.calendar_event_type?.color ??
                              "hsl(var(--muted-foreground))",
                          }}
                        />
                        <span>{event.title}</span>
                        {event.calendar_event_type && (
                          <TagBadge tone="slate">
                            {event.calendar_event_type.label}
                          </TagBadge>
                        )}
                      </span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {event.all_day
                          ? formatCalendarDate(
                              event.start_at,
                              "d 'de' MMMM, yyyy",
                            )
                          : formatInstant(
                              event.start_at,
                              timeZone,
                              "d 'de' MMMM, yyyy · HH:mm",
                            )}
                      </span>
                    </div>
                  </AccordionTrigger>

                  <TooltipProvider disableHoverableContent>
                    <div className="flex shrink-0 items-center gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={`Editar ${event.title}`}
                            className="size-8"
                            onClick={() => {
                              setEditing(event);
                              setDialogOpen(true);
                            }}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Editar</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={`Eliminar ${event.title}`}
                            className="size-8 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleting(event)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Eliminar</TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </div>

                <AccordionContent className="px-4 pb-4 pt-2!">
                  <p className="mb-2 text-xs font-semibold text-muted-foreground">
                    Quién puede verlo
                  </p>
                  <VisibilityRulesEditor
                    company={company}
                    subject={{ calendarEventId: event.id }}
                    rules={eventRules}
                    isLoading={isLoadingRules}
                    visibilityDefault="allow"
                  />
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}

      <ManualEventDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditing(undefined);
        }}
        company={company}
        event={editing}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(undefined)}
        title="Eliminar evento manual"
        entityName={deleting?.title}
        warning="Se eliminará junto con sus reglas de visibilidad. Esta acción no se puede deshacer."
        onConfirm={handleConfirmDelete}
        isPending={deleteCalendarEvent.isPending}
      />
    </div>
  );
}
