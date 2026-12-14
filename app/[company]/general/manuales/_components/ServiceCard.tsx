"use client";

import { useState, type ReactNode } from "react";
import {
  ChevronDown,
  ClipboardList,
  Eye,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Wrench,
} from "lucide-react";

import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  CATEGORY_LABELS,
  MSG3_TYPE_LABELS,
  STATUS_LABELS,
} from "@/lib/maintenanceCatalogLabels";
import { cn } from "@/lib/utils";
import type { CatalogService, CatalogTask } from "@/types/maintenanceCatalog";
import { formatIntervals } from "./catalog-format";
import { IncompleteBadge } from "./IncompleteBadge";
import { ItemActions } from "./ItemActions";

const MAX_AIRCRAFT_BADGES = 4;

const CardField = ({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) => (
  <span className={cn("flex min-w-0 flex-col gap-0.5", className)}>
    <span className="text-xs font-medium text-muted-foreground">{label}</span>
    <span className="text-xs font-semibold text-slate-700 wrap-anywhere dark:text-slate-200">
      {children}
    </span>
  </span>
);

const cardClass =
  "rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60";

interface ServiceCardProps {
  service: CatalogService;
  canManage: boolean;
  /** Eliminar un servicio es saneamiento de datos: solo el SUPERUSER. */
  canDelete: boolean;
  onDetails: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onNewTask: () => void;
  onTaskDetails: (task: CatalogTask) => void;
  onTaskEdit: (task: CatalogTask) => void;
  onTaskDelete: (task: CatalogTask) => void;
}

export function ServiceCard({
  service,
  canManage,
  canDelete,
  onDetails,
  onEdit,
  onDelete,
  onNewTask,
  onTaskDetails,
  onTaskEdit,
  onTaskDelete,
}: ServiceCardProps) {
  const [open, setOpen] = useState(false);
  const tasks = service.tasks ?? [];
  const aircrafts = service.aircrafts ?? [];
  const shownAircrafts = aircrafts.slice(0, MAX_AIRCRAFT_BADGES);
  const CategoryIcon =
    service.category === "CERTIFICATE" ? ShieldCheck : Wrench;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className={cardClass}>
      <div className="flex items-start gap-1 p-3.5">
        <CollapsibleTrigger asChild>
          <button
            type="button"
            aria-label={open ? "Contraer tareas" : "Ver tareas"}
            className="flex min-w-0 flex-1 items-start gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <CategoryIcon className="size-4" />
            </span>

            <span className="flex min-w-0 flex-1 flex-col gap-2.5">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="min-w-0 text-sm font-semibold leading-snug text-slate-800 wrap-anywhere dark:text-slate-100">
                  {service.name}
                </span>
                <TagBadge
                  tone={service.category === "CERTIFICATE" ? "violet" : "blue"}
                >
                  {CATEGORY_LABELS[service.category]}
                </TagBadge>
                {service.status === "SUPERSEDED" && (
                  <TagBadge tone="slate">{STATUS_LABELS.SUPERSEDED}</TagBadge>
                )}
                <IncompleteBadge service={service} />
              </span>

              <span className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,2fr)_auto_minmax(0,2fr)]">
                <CardField label="Intervalo">
                  {service.intervals.length > 0 ? (
                    formatIntervals(service.intervals)
                  ) : (
                    <span className="font-normal text-muted-foreground">
                      Sin intervalo
                    </span>
                  )}
                </CardField>
                <CardField label="Tareas">
                  <span className="tabular-nums">{tasks.length}</span>
                </CardField>
                <CardField
                  label="Aplica a"
                  className="col-span-2 sm:col-span-1"
                >
                  {aircrafts.length > 0 ? (
                    <span className="flex flex-wrap gap-1">
                      {shownAircrafts.map((aircraft) => (
                        <span
                          key={aircraft.id}
                          className="rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold tabular-nums"
                        >
                          {aircraft.acronym}
                        </span>
                      ))}
                      {aircrafts.length > shownAircrafts.length && (
                        <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
                          +{aircrafts.length - shownAircrafts.length}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="font-normal text-muted-foreground">
                      Sin aeronaves
                    </span>
                  )}
                </CardField>
              </span>
            </span>

            <ChevronDown
              className={cn(
                "mt-2.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                open && "rotate-180",
              )}
            />
          </button>
        </CollapsibleTrigger>

        <ItemActions
          label={`Acciones de ${service.name}`}
          actions={[
            { label: "Ver detalles", icon: Eye, onSelect: onDetails },
            {
              label: "Editar servicio",
              icon: Pencil,
              onSelect: onEdit,
              tone: "primary",
              hidden: !canManage,
            },
            {
              label: "Eliminar servicio",
              icon: Trash2,
              onSelect: onDelete,
              tone: "danger",
              hidden: !canDelete,
            },
          ]}
        />
      </div>

      <CollapsibleContent>
        <div className="flex flex-col gap-2.5 border-t border-border/60 bg-muted/20 p-3.5">
          {tasks.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="Sin tareas registradas"
              description="Agregue las tareas que componen este servicio."
            />
          ) : (
            <ul className="divide-y divide-border/60 rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-start gap-2.5 px-3 py-2.5"
                >
                  <ClipboardList className="mt-0.5 size-4 shrink-0 text-muted-foreground/70" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-medium text-slate-800 wrap-anywhere dark:text-slate-100">
                      {task.description}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      <span>{MSG3_TYPE_LABELS[task.msg3_type]}</span>
                      {task.ata && (
                        <span className="tabular-nums">· ATA {task.ata}</span>
                      )}
                      {task.estimated_man_hours != null && (
                        <span className="tabular-nums">
                          · {task.estimated_man_hours} H-H
                        </span>
                      )}
                      {task.required_skill && (
                        <span>· {task.required_skill}</span>
                      )}
                      {task.requirements.length > 0 && (
                        <span className="tabular-nums">
                          · {task.requirements.length}{" "}
                          {task.requirements.length === 1
                            ? "requisito"
                            : "requisitos"}
                        </span>
                      )}
                    </p>
                  </div>
                  <ItemActions
                    label={`Acciones de ${task.description}`}
                    actions={[
                      {
                        label: "Ver detalles",
                        icon: Eye,
                        onSelect: () => onTaskDetails(task),
                      },
                      {
                        label: "Editar tarea",
                        icon: Pencil,
                        onSelect: () => onTaskEdit(task),
                        tone: "primary",
                        hidden: !canManage,
                      },
                      {
                        label: "Eliminar tarea",
                        icon: Trash2,
                        onSelect: () => onTaskDelete(task),
                        tone: "danger",
                        hidden: !canManage,
                      },
                    ]}
                  />
                </li>
              ))}
            </ul>
          )}

          {canManage && (
            <div className="flex justify-end">
              <ActionTriggerButton
                type="button"
                size="sm"
                className="h-8 px-3 text-xs max-sm:h-10 max-sm:w-full max-sm:text-sm"
                onClick={onNewTask}
              >
                <Plus className="mr-1.5 size-3.5" />
                Nueva tarea
              </ActionTriggerButton>
            </div>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
