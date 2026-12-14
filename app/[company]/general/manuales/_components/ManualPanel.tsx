"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  Eye,
  FileText,
  History,
  Loader2,
  Pencil,
  Plane,
  Plus,
  RefreshCw,
  SearchX,
  Trash2,
  Wrench,
} from "lucide-react";

import { useDeleteCatalogManual } from "@/actions/mantenimiento/catalogo/manuales/actions";
import { useDeleteCatalogService } from "@/actions/mantenimiento/catalogo/servicios/actions";
import { useDeleteCatalogTask } from "@/actions/mantenimiento/catalogo/tareas/actions";
import { ManualDialog } from "@/components/dialogs/mantenimiento/catalogo/ManualDialog";
import { ManualRevisionDialog } from "@/components/dialogs/mantenimiento/catalogo/ManualRevisionDialog";
import { ServiceDialog } from "@/components/dialogs/mantenimiento/catalogo/ServiceDialog";
import { TaskDialog } from "@/components/dialogs/mantenimiento/catalogo/TaskDialog";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { useOnChange } from "@/hooks/useOnChange";
import { formatCalendarDate } from "@/lib/date";
import { STATUS_LABELS } from "@/lib/maintenanceCatalogLabels";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import type {
  CatalogManual,
  CatalogService,
  CatalogTask,
} from "@/types/maintenanceCatalog";
import {
  ManualDetailsDialog,
  ServiceDetailsDialog,
  TaskDetailsDialog,
} from "./DetailDialogs";
import { ItemActions } from "./ItemActions";
import type { ManualAction } from "./ManualList";
import { openManualFile } from "./open-manual-file";
import { ServiceCard } from "./ServiceCard";

/** Lo que está abierto sobre el panel: un único diálogo a la vez. */
type Overlay =
  | { kind: "manual-details" }
  | { kind: "manual-edit" }
  | { kind: "manual-revision" }
  | { kind: "manual-delete" }
  | { kind: "service-new" }
  | { kind: "service-details"; service: CatalogService }
  | { kind: "service-edit"; service: CatalogService }
  | { kind: "service-delete"; service: CatalogService }
  | { kind: "task-new"; service: CatalogService }
  | { kind: "task-details"; service: CatalogService; task: CatalogTask }
  | { kind: "task-edit"; service: CatalogService; task: CatalogTask }
  | { kind: "task-delete"; service: CatalogService; task: CatalogTask };

type OverlayKind = Overlay["kind"];

interface ManualPanelProps {
  manual: CatalogManual | undefined;
  unassignedServices: CatalogService[] | null;
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
  aircraftId: number | null;
  aircraftAcronym: string | null;
  matchedIds: Set<number> | null;
  toolbar: ReactNode;
  canManage: boolean;
  isSuperuser: boolean;
  onSelectManual: (id: number) => void;
  onManualDeleted: () => void;
  onClearFilters: () => void;
  onBackToList?: () => void;
  request: { id: number; kind: ManualAction } | null;
  onRequestHandled: () => void;
  className?: string;
}

const supportLabel = (manual: CatalogManual) =>
  manual.is_physical
    ? "Solo físico"
    : manual.file_url
      ? "Digital"
      : "Sin archivo";

const SURFACE_CLASS =
  "flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60 lg:h-full lg:min-h-0";

export function ManualPanel({
  manual,
  unassignedServices,
  isLoading,
  isError = false,
  onRetry,
  aircraftId,
  aircraftAcronym,
  matchedIds,
  toolbar,
  canManage,
  isSuperuser,
  onSelectManual,
  onManualDeleted,
  onClearFilters,
  onBackToList,
  request,
  onRequestHandled,
  className,
}: ManualPanelProps) {
  const { selectedCompany } = useCompanyStore();
  const { deleteCatalogManual } = useDeleteCatalogManual();
  const { deleteCatalogService } = useDeleteCatalogService();
  const { deleteCatalogTask } = useDeleteCatalogTask();

  const [openingFile, setOpeningFile] = useState(false);
  const [overlay, setOverlayState] = useState<Overlay | null>(null);
  const [visible, setVisible] = useState(false);
  const shown = overlay;

  const setOverlay = (next: Overlay) => {
    setOverlayState(next);
    setVisible(true);
  };
  const isOpen = (kind: OverlayKind) => visible && overlay?.kind === kind;
  const close = () => setVisible(false);
  const closeOn = (kind: OverlayKind) => (open: boolean) => {
    if (!open && overlay?.kind === kind) close();
  };

  const requestReady = !!request && manual?.id === request.id;

  useOnChange([request, requestReady], () => {
    if (!request || !requestReady) return;
    setOverlayState({ kind: `manual-${request.kind}` });
    setVisible(true);
  });

  useEffect(() => {
    if (requestReady) onRequestHandled();
  }, [requestReady, onRequestHandled]);

  const unassigned = unassignedServices !== null;
  const company = selectedCompany?.slug;

  const handleOpenFile = async () => {
    if (!company || !manual) return;
    setOpeningFile(true);
    try {
      await openManualFile(company, manual.id);
    } finally {
      setOpeningFile(false);
    }
  };

  if (isLoading || isError || (!manual && !unassigned)) {
    return (
      <section
        className={cn(
          SURFACE_CLASS,
          "min-h-72 justify-center p-6",
          className,
        )}
      >
        {onBackToList && (
          <div className="mb-4 lg:hidden">
            <ActionTriggerButton
              type="button"
              size="sm"
              onClick={onBackToList}
            >
              <ArrowLeft className="mr-1.5 size-4" />
              Volver a los manuales
            </ActionTriggerButton>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : isError ? (
          <EmptyState
            icon={AlertTriangle}
            tone="error"
            title="No se pudo cargar el detalle del manual"
            description="Ocurrió un problema al consultar los servicios y tareas."
            action={
              onRetry ? (
                <ActionTriggerButton type="button" onClick={onRetry}>
                  <RefreshCw className="mr-2 size-4" />
                  Reintentar
                </ActionTriggerButton>
              ) : undefined
            }
          />
        ) : matchedIds !== null ? (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {toolbar}
            </div>
            <EmptyState
              icon={SearchX}
              title="Sin coincidencias"
              description="Ningún servicio coincide con los filtros activos."
              action={
                <ActionTriggerButton type="button" onClick={onClearFilters}>
                  Limpiar filtros
                </ActionTriggerButton>
              }
            />
          </div>
        ) : (
          <EmptyState
            icon={BookOpen}
            title="Seleccione un manual"
            description="Sus servicios, certificados y tareas aparecerán aquí."
          />
        )}
      </section>
    );
  }

  const allServices = unassignedServices ?? manual?.services ?? [];
  const services = allServices.filter(
    (service) =>
      (aircraftId == null ||
        service.aircrafts?.some((aircraft) => aircraft.id === aircraftId)) &&
      (matchedIds === null || matchedIds.has(service.id)),
  );
  const filtering = aircraftId != null || matchedIds !== null;
  const filterNote = [
    aircraftId != null && `aplican a ${aircraftAcronym}`,
    matchedIds !== null && "coinciden con la búsqueda y los filtros",
  ]
    .filter(Boolean)
    .join(" y ");
  const canDeleteManual = canManage && (manual?.services_count ?? 0) === 0;

  const tasksTotal = allServices.reduce(
    (sum, s) => sum + (s.tasks?.length ?? s.tasks_count ?? 0),
    0,
  );
  const aircraftsTotal = new Set(
    allServices.flatMap((s) => (s.aircrafts ?? []).map((a) => a.id)),
  ).size;
  const plural = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;
  const summary = manual
    ? [
        ...(manual.effective_date
          ? [
              {
                icon: CalendarDays,
                text: `Vigente desde ${formatCalendarDate(manual.effective_date)}`,
              },
            ]
          : []),
        { icon: FileText, text: supportLabel(manual) },
        {
          icon: Wrench,
          text: plural(allServices.length, "servicio", "servicios"),
        },
        { icon: ClipboardList, text: plural(tasksTotal, "tarea", "tareas") },
        {
          icon: Plane,
          text: plural(aircraftsTotal, "aeronave", "aeronaves"),
        },
      ]
    : [];

  const withManual = (service: CatalogService): CatalogService => ({
    ...service,
    manual: manual ?? service.manual,
  });

  return (
    <section className={cn(SURFACE_CLASS, className)}>
      {/* Cabecera del panel */}
      <header className="border-b border-border/60 bg-muted/30 px-4 py-3.5 sm:px-5">
        {onBackToList && (
          <div className="mb-3 lg:hidden">
            <ActionTriggerButton
              type="button"
              size="sm"
              className="h-8 px-2.5 text-xs max-sm:h-10 max-sm:text-sm"
              onClick={onBackToList}
            >
              <ArrowLeft className="mr-1.5 size-3.5" />
              Volver a los manuales
            </ActionTriggerButton>
          </div>
        )}

        {!manual ? (
          <div className="space-y-1">
            <h2 className="text-base font-semibold leading-snug sm:text-lg">
              Sin manual asignado
            </h2>
            <p className="text-xs text-muted-foreground">
              Servicios y certificados que aún no declaran un manual de
              referencia. Asígnelos editando cada uno.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold leading-snug text-slate-800 wrap-anywhere sm:text-lg dark:text-slate-100">
                  {manual.name}
                </h2>
                <TagBadge
                  tone={manual.status === "ACTIVE" ? "emerald" : "slate"}
                >
                  {STATUS_LABELS[manual.status]}
                </TagBadge>
              </div>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                {summary.map(({ icon: Icon, text }) => (
                  <span key={text} className="inline-flex items-center gap-1.5">
                    <Icon className="size-3.5 shrink-0" />
                    {text}
                  </span>
                ))}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {manual.file_url && (
                <ActionTriggerButton
                  type="button"
                  size="sm"
                  disabled={openingFile}
                  onClick={handleOpenFile}
                  className="h-8 px-3 text-xs max-sm:h-10 max-sm:flex-1"
                >
                  {openingFile ? (
                    <Loader2 className="mr-1.5 size-3.5 motion-safe:animate-spin" />
                  ) : (
                    <ExternalLink className="mr-1.5 size-3.5" />
                  )}
                  Ver archivo
                </ActionTriggerButton>
              )}
              <ItemActions
                label={`Acciones de ${manual.name}`}
                actions={[
                  {
                    label: "Ver detalles",
                    icon: Eye,
                    onSelect: () => setOverlay({ kind: "manual-details" }),
                  },
                  {
                    label: "Editar manual",
                    icon: Pencil,
                    tone: "primary",
                    hidden: !canManage,
                    onSelect: () => setOverlay({ kind: "manual-edit" }),
                  },
                  {
                    label: "Nueva revisión",
                    icon: History,
                    hidden: !canManage || manual.status !== "ACTIVE",
                    onSelect: () => setOverlay({ kind: "manual-revision" }),
                  },
                  {
                    label: "Eliminar manual",
                    icon: Trash2,
                    tone: "danger",
                    hidden: !canDeleteManual,
                    onSelect: () => setOverlay({ kind: "manual-delete" }),
                  },
                ]}
              />
            </div>
          </div>
        )}
      </header>

      {/* Cuerpo: barra de servicios + lista desplazable */}
      <div className="flex flex-col gap-3 p-4 sm:p-5 lg:min-h-0 lg:flex-1">
        <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-sm font-semibold sm:text-base">
              <Wrench className="size-4 text-primary" />
              Servicios y certificados
              <span className="text-xs font-normal text-muted-foreground tabular-nums">
                {filtering
                  ? `${services.length} de ${allServices.length}`
                  : allServices.length}
              </span>
            </h3>
            {filtering && (
              <p className="mt-1 text-xs text-muted-foreground">
                Solo los que {filterNote}.{" "}
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="font-medium text-primary hover:underline"
                >
                  Ver todos
                </button>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {toolbar}
            {canManage && (!manual || manual.status === "ACTIVE") && (
              <ActionTriggerButton
                type="button"
                size="sm"
                className="h-8 px-3 text-xs max-sm:h-10 max-sm:w-full"
                onClick={() => setOverlay({ kind: "service-new" })}
              >
                <Plus className="mr-1.5 size-3.5" />
                Agregar servicio
              </ActionTriggerButton>
            )}
          </div>
        </div>

        {services.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-8 dark:border-slate-700/60">
            <EmptyState
              icon={filtering ? SearchX : Wrench}
              title={
                allServices.length === 0
                  ? "Sin servicios registrados"
                  : "Sin coincidencias"
              }
              description={
                allServices.length === 0
                  ? manual
                    ? "Ningún servicio o certificado referencia este manual."
                    : "Todos los servicios y certificados tienen manual asignado."
                  : `Ningún servicio de ${manual ? "este manual" : "este grupo"} cumple con los filtros activos.`
              }
            />
          </div>
        ) : (
          <div className="flex flex-col gap-3 lg:-m-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:p-1">
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                canManage={canManage}
                canDelete={isSuperuser}
                onDetails={() =>
                  setOverlay({ kind: "service-details", service })
                }
                onEdit={() => setOverlay({ kind: "service-edit", service })}
                onDelete={() => setOverlay({ kind: "service-delete", service })}
                onNewTask={() => setOverlay({ kind: "task-new", service })}
                onTaskDetails={(task) =>
                  setOverlay({ kind: "task-details", service, task })
                }
                onTaskEdit={(task) =>
                  setOverlay({ kind: "task-edit", service, task })
                }
                onTaskDelete={(task) =>
                  setOverlay({ kind: "task-delete", service, task })
                }
              />
            ))}
          </div>
        )}
      </div>

      {manual && (
        <>
          <ManualDetailsDialog
            open={isOpen("manual-details")}
            onOpenChange={closeOn("manual-details")}
            manual={manual}
            onSelectManual={onSelectManual}
            onEdit={
              canManage ? () => setOverlay({ kind: "manual-edit" }) : undefined
            }
          />
          <ManualDialog
            open={isOpen("manual-edit")}
            onOpenChange={closeOn("manual-edit")}
            manual={manual}
          />
          <ManualRevisionDialog
            open={isOpen("manual-revision")}
            onOpenChange={closeOn("manual-revision")}
            manual={manual}
          />
        </>
      )}
      <ServiceDialog
        open={isOpen("service-new")}
        onOpenChange={closeOn("service-new")}
        lockedManual={manual}
      />

      {shown?.kind === "service-details" && (
        <ServiceDetailsDialog
          open={isOpen("service-details")}
          onOpenChange={closeOn("service-details")}
          service={shown.service}
          manual={manual}
          onEdit={
            canManage
              ? () =>
                  setOverlay({ kind: "service-edit", service: shown.service })
              : undefined
          }
        />
      )}
      {shown?.kind === "service-edit" && (
        <ServiceDialog
          open={isOpen("service-edit")}
          onOpenChange={closeOn("service-edit")}
          service={withManual(shown.service)}
        />
      )}
      {shown?.kind === "task-details" && (
        <TaskDetailsDialog
          open={isOpen("task-details")}
          onOpenChange={closeOn("task-details")}
          task={shown.task}
          onEdit={
            canManage
              ? () =>
                  setOverlay({
                    kind: "task-edit",
                    service: shown.service,
                    task: shown.task,
                  })
              : undefined
          }
        />
      )}
      {(shown?.kind === "task-new" || shown?.kind === "task-edit") && (
        <TaskDialog
          open={isOpen("task-new") || isOpen("task-edit")}
          onOpenChange={(open) => !open && close()}
          serviceId={shown.service.id}
          task={shown.kind === "task-edit" ? shown.task : undefined}
        />
      )}

      <ConfirmDeleteDialog
        open={isOpen("manual-delete")}
        onOpenChange={closeOn("manual-delete")}
        title="Eliminar manual"
        entityName={manual?.name}
        warning="Se eliminará junto con su archivo adjunto, si tiene. Esta acción no se puede deshacer."
        isPending={deleteCatalogManual.isPending}
        onConfirm={async () => {
          if (!company || !manual) return;
          await deleteCatalogManual.mutateAsync({ id: manual.id, company });
          onManualDeleted();
        }}
      />

      <ConfirmDeleteDialog
        open={isOpen("service-delete")}
        onOpenChange={closeOn("service-delete")}
        title="Eliminar servicio"
        entityName={
          shown?.kind === "service-delete" ? shown.service.name : undefined
        }
        warning="Se eliminará con sus tareas y requisitos. Si ya se usó en un control de mantenimiento o una orden de trabajo, el sistema lo rechazará: en ese caso márquelo como superado."
        isPending={deleteCatalogService.isPending}
        onConfirm={async () => {
          if (shown?.kind !== "service-delete" || !company) return;
          await deleteCatalogService.mutateAsync({
            id: shown.service.id,
            company,
          });
        }}
      />

      <ConfirmDeleteDialog
        open={isOpen("task-delete")}
        onOpenChange={closeOn("task-delete")}
        title="Eliminar tarea"
        entityName={
          shown?.kind === "task-delete" ? shown.task.description : undefined
        }
        warning="Se eliminará junto con sus requisitos e intervalos. Esta acción no se puede deshacer."
        isPending={deleteCatalogTask.isPending}
        onConfirm={async () => {
          if (shown?.kind !== "task-delete" || !company) return;
          await deleteCatalogTask.mutateAsync({
            serviceId: shown.service.id,
            taskId: shown.task.id,
            company,
          });
        }}
      />
    </section>
  );
}
