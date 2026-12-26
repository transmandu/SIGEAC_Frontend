"use client";

import { BookOpen, ClipboardList, Plane, Wrench } from "lucide-react";

import { PanelSection } from "@/components/forms/PanelSection";
import { TagBadge } from "@/components/misc/TagBadge";
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
} from "@/lib/maintenanceCatalogLabels";
import type { CatalogManual, CatalogService } from "@/types/maintenanceCatalog";
import { formatIntervals } from "./catalog-format";
import {
  DetailRow,
  DetailsShell,
  Meta,
  type DialogProps,
} from "./DetailPrimitives";
import { IncompleteBadge } from "./IncompleteBadge";

export function ServiceDetailsDialog({
  open,
  onOpenChange,
  service,
  manual,
  onEdit,
}: DialogProps & {
  service: CatalogService;
  manual?: CatalogManual;
  onEdit?: () => void;
}) {
  const aircrafts = service.aircrafts ?? [];
  const tasksCount = service.tasks?.length ?? service.tasks_count ?? 0;
  const hasAudit = Boolean(service.registered_by || service.updated_by);

  return (
    <DetailsShell
      open={open}
      onOpenChange={onOpenChange}
      icon={Wrench}
      description={[CATEGORY_LABELS[service.category], service.code]
        .filter(Boolean)
        .join(" · ")}
      title={service.name}
      badges={
        <>
          <TagBadge tone={service.status === "ACTIVE" ? "emerald" : "slate"}>
            {STATUS_LABELS[service.status]}
          </TagBadge>
          <IncompleteBadge service={service} />
        </>
      }
      audit={
        hasAudit ? (
          <>
            <Meta label="Registrado por" value={service.registered_by} />
            <Meta label="Actualizado por" value={service.updated_by} />
          </>
        ) : undefined
      }
      editLabel="Editar servicio"
      onEdit={onEdit}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <PanelSection compact icon={BookOpen} title="Referencia y periodicidad">
          <dl className="divide-y divide-border/60">
            <DetailRow
              label="Manual"
              value={
                manual
                  ? `${manual.name}${manual.revision ? ` · Rev. ${manual.revision}` : ""}`
                  : "Sin manual asignado"
              }
            />
            <DetailRow
              label="Intervalo"
              value={
                service.intervals.length > 0
                  ? `Cada ${formatIntervals(service.intervals)}`
                  : "Sin intervalo recurrente"
              }
            />
          </dl>
        </PanelSection>

        <PanelSection compact icon={ClipboardList} title="Alcance">
          <dl className="divide-y divide-border/60">
            <DetailRow label="Tareas" value={tasksCount} tabular />
            <DetailRow label="Aeronaves" value={aircrafts.length} tabular />
          </dl>
        </PanelSection>
      </div>

      {service.description && (
        <PanelSection compact icon={BookOpen} title="Descripción">
          <p className="wrap-anywhere text-sm leading-relaxed">
            {service.description}
          </p>
        </PanelSection>
      )}

      <PanelSection
        compact
        icon={Plane}
        title="Aeronaves aplicables"
        action={
          <TagBadge tone="slate" className="tabular-nums">
            {aircrafts.length}
          </TagBadge>
        }
      >
        {aircrafts.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {aircrafts.map((aircraft) => (
              <span
                key={aircraft.id}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-muted/30 px-2.5 py-1 text-xs font-semibold dark:border-slate-700/60"
              >
                <Plane className="size-3 text-primary" />
                {aircraft.acronym}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No aplica a ninguna aeronave todavía.
          </p>
        )}
      </PanelSection>
    </DetailsShell>
  );
}
