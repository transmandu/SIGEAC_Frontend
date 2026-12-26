"use client";

import {
  BookOpen,
  ClipboardList,
  Cpu,
  Droplets,
  Package,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { PanelSection } from "@/components/forms/PanelSection";
import { TagBadge } from "@/components/misc/TagBadge";
import {
  MSG3_TYPE_LABELS,
  REQUIREMENT_TYPE_LABELS,
} from "@/lib/maintenanceCatalogLabels";
import type {
  CatalogRequirementType,
  CatalogTask,
} from "@/types/maintenanceCatalog";
import { formatIntervals } from "./catalog-format";
import { DetailRow, DetailsShell, type DialogProps } from "./DetailPrimitives";

const REQUIREMENT_ICONS: Record<CatalogRequirementType, LucideIcon> = {
  PART: Package,
  TOOL: Wrench,
  CONSUMABLE: Droplets,
  COMPONENT: Cpu,
  GENERAL: ClipboardList,
};

export function TaskDetailsDialog({
  open,
  onOpenChange,
  task,
  onEdit,
}: DialogProps & { task: CatalogTask; onEdit?: () => void }) {
  return (
    <DetailsShell
      open={open}
      onOpenChange={onOpenChange}
      icon={ClipboardList}
      description={MSG3_TYPE_LABELS[task.msg3_type]}
      title={
        task.task_number ? `Tarea ${task.task_number}` : "Detalle de la tarea"
      }
      editLabel="Editar tarea"
      onEdit={onEdit}
    >
      <PanelSection compact icon={ClipboardList} title="Descripción">
        <p className="wrap-anywhere text-sm font-medium leading-relaxed max-sm:text-base">
          {task.description}
        </p>
      </PanelSection>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <PanelSection compact icon={Wrench} title="Datos técnicos">
          <dl className="divide-y divide-border/60">
            <DetailRow label="ATA" value={task.ata || null} tabular />
            <DetailRow
              label="Horas-hombre"
              value={
                task.estimated_man_hours != null
                  ? `${task.estimated_man_hours} H-H`
                  : null
              }
              tabular
            />
            <DetailRow
              label="Especialidad"
              value={task.required_skill || null}
            />
          </dl>
        </PanelSection>

        <PanelSection compact icon={BookOpen} title="Referencia y periodicidad">
          <dl className="divide-y divide-border/60">
            <DetailRow label="Referencia" value={task.reference || null} />
            <DetailRow
              label="Intervalo"
              value={
                task.intervals.length > 0
                  ? `Cada ${formatIntervals(task.intervals)}`
                  : "Hereda el del servicio"
              }
            />
          </dl>
        </PanelSection>
      </div>

      <PanelSection
        compact
        icon={Package}
        title="Requisitos"
        action={
          <TagBadge tone="slate" className="tabular-nums">
            {task.requirements.length}
          </TagBadge>
        }
      >
        {task.requirements.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            La tarea no declara requisitos.
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {task.requirements.map((req) => {
              const Icon = REQUIREMENT_ICONS[req.requirement_type];

              return (
                <li
                  key={req.id}
                  className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <span className="mt-0.5 flex shrink-0 items-center justify-center text-muted-foreground">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="wrap-anywhere text-sm font-medium leading-snug">
                      {req.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <TagBadge tone="slate">
                        {REQUIREMENT_TYPE_LABELS[req.requirement_type]}
                      </TagBadge>
                      {req.is_mandatory && (
                        <TagBadge tone="amber">Obligatorio</TagBadge>
                      )}
                      {req.part_number && (
                        <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs">
                          P/N {req.part_number}
                        </span>
                      )}
                    </div>
                    {req.notes && (
                      <p className="wrap-anywhere text-xs text-muted-foreground">
                        {req.notes}
                      </p>
                    )}
                  </div>
                  {req.quantity != null && (
                    <div className="shrink-0 text-right">
                      <p className="text-base font-semibold leading-none tabular-nums">
                        {req.quantity}
                      </p>
                      {req.unit && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {req.unit.label}
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </PanelSection>
    </DetailsShell>
  );
}
