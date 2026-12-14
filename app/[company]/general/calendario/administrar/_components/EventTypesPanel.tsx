"use client";

import { useState } from "react";
import { AlertTriangle, Palette, Pencil, Plus, Trash2 } from "lucide-react";

import { useDeleteCalendarEventType } from "@/actions/general/calendario/actions";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useGetCalendarEventTypes } from "@/hooks/general/calendario/useGetCalendarEventTypes";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";
import { CalendarEventType } from "@/types";
import { EventTypeDialog } from "./EventTypeDialog";

interface EventTypesPanelProps {
  company: string;
}

export function EventTypesPanel({ company }: EventTypesPanelProps) {
  const {
    data: eventTypes = [],
    isLoading,
    isError,
    refetch,
  } = useGetCalendarEventTypes(company);
  const { deleteCalendarEventType } = useDeleteCalendarEventType();
  const [dialogOpen, setDialogOpen] = useActionDialog("crear-tipo");
  const [editing, setEditing] = useState<CalendarEventType | undefined>();
  const [deleting, setDeleting] = useState<CalendarEventType | undefined>();

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    await deleteCalendarEventType.mutateAsync({ id: deleting.id, company });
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
          <Plus className="mr-2 size-4" />
          Nuevo tipo
        </ActionTriggerButton>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : isError ? (
        <EmptyState
          icon={AlertTriangle}
          tone="error"
          title="No se pudieron cargar los tipos de evento"
          description="Ocurrió un problema al consultar las categorías."
          action={
            <ActionTriggerButton type="button" onClick={() => refetch()}>
              Reintentar
            </ActionTriggerButton>
          }
        />
      ) : eventTypes.length === 0 ? (
        <EmptyState
          icon={Palette}
          title="Sin tipos de evento todavía"
          description="Cree un tipo para categorizar y distinguir por color los eventos manuales."
        />
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {eventTypes.map((type) => (
            <div
              key={type.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700/60 dark:bg-slate-900/60"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="size-4 shrink-0 rounded-full ring-2 ring-background"
                  style={{ backgroundColor: type.color }}
                />
                <span className="truncate text-sm font-medium">
                  {type.label}
                </span>
                {type.is_system && <TagBadge tone="slate">Sistema</TagBadge>}
              </div>

              <TooltipProvider disableHoverableContent>
                <div className="flex shrink-0 items-center gap-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Editar ${type.label}`}
                        className="size-8"
                        onClick={() => {
                          setEditing(type);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Editar</TooltipContent>
                  </Tooltip>

                  {!type.is_system && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Eliminar ${type.label}`}
                          className="size-8 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleting(type)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Eliminar</TooltipContent>
                    </Tooltip>
                  )}
                </div>
              </TooltipProvider>
            </div>
          ))}
        </div>
      )}

      <EventTypeDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditing(undefined);
        }}
        company={company}
        eventType={editing}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(undefined)}
        title="Eliminar tipo de evento"
        entityName={deleting?.label}
        warning="Los eventos que usen este tipo quedarán sin categoría ni color. Esta acción no se puede deshacer."
        onConfirm={handleConfirmDelete}
        isPending={deleteCalendarEventType.isPending}
      />
    </div>
  );
}
