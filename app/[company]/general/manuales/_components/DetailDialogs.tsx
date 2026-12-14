"use client";

import { useState, type ReactNode } from "react";
import {
  BookOpen,
  ClipboardList,
  Cpu,
  Droplets,
  ExternalLink,
  History,
  Package,
  Pencil,
  Plane,
  User,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { PanelSection } from "@/components/forms/PanelSection";
import { DialogButton } from "@/components/misc/DialogButton";
import { TagBadge } from "@/components/misc/TagBadge";
import { Dialog } from "@/components/ui/dialog";
import { formatCalendarDate } from "@/lib/date";
import {
  CATEGORY_LABELS,
  MSG3_TYPE_LABELS,
  REQUIREMENT_TYPE_LABELS,
  STATUS_LABELS,
} from "@/lib/maintenanceCatalogLabels";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import type {
  CatalogManual,
  CatalogRequirementType,
  CatalogService,
  CatalogTask,
} from "@/types/maintenanceCatalog";
import { formatIntervals } from "./catalog-format";
import { IncompleteBadge } from "./IncompleteBadge";
import { openManualFile } from "./open-manual-file";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Fila etiqueta/valor del molde de detalle de solo lectura (§6):
 * etiqueta 13 px gris a la izquierda, valor 14 px medium a la derecha
 * (`wrap-anywhere`); en móvil apiladas y valor a 16 px.
 */
function DetailRow({
  label,
  value,
  tabular,
}: {
  label: string;
  value: ReactNode;
  tabular?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <dt className="shrink-0 text-[13px] text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "wrap-anywhere text-sm font-medium sm:text-right max-sm:text-base",
          tabular && "tabular-nums",
        )}
      >
        {value ?? <span className="font-normal text-muted-foreground">—</span>}
      </dd>
    </div>
  );
}

/**
 * Marco común de los diálogos de detalle de solo lectura del catálogo (§6).
 * Los badges de estado/tipo se integran en el título, el cuerpo usa
 * `PanelSection compact` y el pie ofrece «Cerrar» + acciones primarias.
 */
function DetailsShell({
  open,
  onOpenChange,
  icon,
  description,
  title,
  badges,
  audit,
  secondaryAction,
  editLabel,
  onEdit,
  children,
}: DialogProps & {
  icon: LucideIcon;
  description: string;
  title: string;
  badges?: ReactNode;
  audit?: ReactNode;
  secondaryAction?: ReactNode;
  editLabel?: string;
  onEdit?: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={icon}
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span className="wrap-anywhere">{title}</span>
            {badges}
          </span>
        }
        description={description}
        lockOutside={false}
        className="sm:max-w-2xl"
        footer={
          <>
            <DialogButton
              tone="secondary"
              icon={<X className="size-4" />}
              onClick={() => onOpenChange(false)}
            >
              Cerrar
            </DialogButton>
            {secondaryAction}
            {onEdit && editLabel && (
              <DialogButton
                tone="primary"
                icon={<Pencil className="size-4" />}
                className="min-w-35"
                onClick={() => {
                  onOpenChange(false);
                  onEdit();
                }}
              >
                {editLabel}
              </DialogButton>
            )}
          </>
        }
      >
        <div className="space-y-4">
          {children}

          {audit && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border/60 pt-3.5 text-xs text-muted-foreground">
              {audit}
            </div>
          )}
        </div>
      </FormDialogContent>
    </Dialog>
  );
}

const Meta = ({ label, value }: { label: string; value?: string | null }) =>
  value ? (
    <span className="inline-flex items-center gap-1.5">
      <User className="size-3.5 shrink-0" />
      <span>
        {label}{" "}
        <span className="font-medium text-foreground">{value}</span>
      </span>
    </span>
  ) : null;

const supportLabel = (manual: CatalogManual) =>
  manual.is_physical
    ? "Solo físico"
    : manual.file_url
      ? "Digital"
      : "Sin archivo";

export function ManualDetailsDialog({
  open,
  onOpenChange,
  manual,
  onSelectManual,
  onEdit,
}: DialogProps & {
  manual: CatalogManual;
  /** Salta a otra revisión del mismo manual y cierra el detalle. */
  onSelectManual: (id: number) => void;
  onEdit?: () => void;
}) {
  const company = useCompanyStore((s) => s.selectedCompany?.slug);
  const [openingFile, setOpeningFile] = useState(false);
  const previous = manual.previous_revisions ?? [];

  const jump = (id: number) => {
    onOpenChange(false);
    onSelectManual(id);
  };

  const handleOpenFile = async () => {
    if (!company || !manual.file_url || openingFile) return;
    setOpeningFile(true);
    try {
      await openManualFile(company, manual.id);
    } finally {
      setOpeningFile(false);
    }
  };

  const hasAudit = Boolean(manual.registered_by || manual.updated_by);

  return (
    <DetailsShell
      open={open}
      onOpenChange={onOpenChange}
      icon={BookOpen}
      description="Manual de mantenimiento"
      title={manual.name}
      badges={
        <>
          <TagBadge tone={manual.status === "ACTIVE" ? "emerald" : "slate"}>
            {STATUS_LABELS[manual.status]}
          </TagBadge>
          <TagBadge
            tone={
              manual.is_physical ? "amber" : manual.file_url ? "sky" : "slate"
            }
          >
            {supportLabel(manual)}
          </TagBadge>
        </>
      }
      audit={
        hasAudit ? (
          <>
            <Meta label="Registrado por" value={manual.registered_by} />
            <Meta label="Actualizado por" value={manual.updated_by} />
          </>
        ) : undefined
      }
      secondaryAction={
        manual.file_url && company ? (
          <DialogButton
            tone={onEdit ? "secondary" : "primary"}
            icon={<ExternalLink className="size-4" />}
            className={onEdit ? undefined : "min-w-35"}
            busy={openingFile}
            onClick={handleOpenFile}
          >
            Ver archivo
          </DialogButton>
        ) : undefined
      }
      editLabel="Editar manual"
      onEdit={onEdit}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <PanelSection compact icon={BookOpen} title="Identificación">
          <dl className="divide-y divide-border/60">
            <DetailRow label="Código" value={manual.manual_code || null} />
            <DetailRow label="Revisión" value={manual.revision || null} />
          </dl>
        </PanelSection>

        <PanelSection compact icon={Wrench} title="Vigencia y contenido">
          <dl className="divide-y divide-border/60">
            <DetailRow
              label="Vigente desde"
              value={
                manual.effective_date
                  ? formatCalendarDate(manual.effective_date)
                  : null
              }
            />
            <DetailRow
              label="Servicios"
              value={manual.services?.length ?? manual.services_count ?? 0}
              tabular
            />
          </dl>
        </PanelSection>
      </div>

      {manual.description && (
        <PanelSection compact icon={BookOpen} title="Descripción">
          <p className="wrap-anywhere text-sm leading-relaxed">
            {manual.description}
          </p>
        </PanelSection>
      )}

      {manual.superseded_by && (
        <button
          type="button"
          onClick={() => jump(manual.superseded_by!.id)}
          className="flex w-full items-center gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-left text-sm transition-colors hover:bg-amber-500/15"
        >
          <History className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="min-w-0 flex-1">
            Este manual fue superado por{" "}
            <span className="font-semibold">
              {manual.superseded_by.revision || manual.superseded_by.name}
            </span>
          </span>
          <span className="shrink-0 text-xs font-medium text-primary">
            Abrir
          </span>
        </button>
      )}

      {previous.length > 0 && (
        <PanelSection
          compact
          icon={History}
          title="Historial de revisiones"
          action={
            <TagBadge tone="slate" className="tabular-nums">
              {previous.length}
            </TagBadge>
          }
        >
          <ol className="ml-1.5 space-y-2 border-l border-border/70 pl-5">
            {previous.map((prev) => (
              <li key={prev.id} className="relative">
                <span className="absolute -left-[1.6rem] top-4 size-2.5 rounded-full border-2 border-primary bg-background" />
                <button
                  type="button"
                  onClick={() => jump(prev.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left text-sm transition-colors hover:border-primary/40 hover:bg-muted/30 dark:border-slate-700/60 dark:bg-slate-900/60"
                >
                  <span className="min-w-0 truncate font-medium">
                    {prev.revision || prev.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {prev.effective_date
                      ? formatCalendarDate(prev.effective_date)
                      : "Sin fecha de vigencia"}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </PanelSection>
      )}
    </DetailsShell>
  );
}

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
