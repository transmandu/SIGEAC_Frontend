"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookDashed,
  BookOpen,
  Eye,
  History,
  Inbox,
  Pencil,
  RefreshCw,
  SearchX,
  Trash2,
  Wrench,
} from "lucide-react";

import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { STATUS_LABELS } from "@/lib/maintenanceCatalogLabels";
import { cn } from "@/lib/utils";
import type { CatalogManual } from "@/types/maintenanceCatalog";
import type { ManualFilters } from "./catalog-filters";
import { FilterMenu } from "./FilterMenu";
import { ItemActions } from "./ItemActions";
import { ToolbarSearch } from "./ToolbarSearch";

/** Id del grupo virtual de servicios sin manual: ningún manual real es negativo. */
export const NO_MANUAL_ID = -1;

const NO_MANUAL_LABEL = "Sin manual asignado";

/** Lo que el menú de un manual puede pedir; el panel lo resuelve al cargar el detalle. */
export type ManualAction = "details" | "edit" | "revision" | "delete";

interface ManualListProps {
  manuals: CatalogManual[];
  unassignedCount: number;
  loading: boolean;
  isError?: boolean;
  onRetry?: () => void;
  selectedId: number | null;
  onSelect: (id: number) => void;
  onAction: (id: number, action: ManualAction) => void;
  canManage: boolean;
  filters: ManualFilters;
  onFiltersChange: (filters: ManualFilters) => void;
  matchCounts: Map<number, number> | null;
  filtered: boolean;
  className?: string;
}

const matches = (manual: CatalogManual, term: string) =>
  [
    manual.name,
    manual.manual_code,
    manual.revision,
    manual.description,
    STATUS_LABELS[manual.status],
  ].some((value) => value?.toLowerCase().includes(term));

const cardClass = (selected: boolean) =>
  cn(
    "group relative rounded-xl border transition-all duration-150",
    selected
      ? "border-primary/40 bg-primary/5 ring-1 ring-primary/15"
      : "border-slate-200 bg-white hover:border-primary/30 hover:bg-muted/30 dark:border-slate-700/60 dark:bg-slate-900/60",
  );

const IconTile = ({
  icon: Icon,
  selected,
}: {
  icon: typeof BookOpen;
  selected: boolean;
}) => (
  <span
    className={cn(
      "grid size-9 shrink-0 place-items-center rounded-lg transition-colors",
      selected
        ? "bg-primary text-primary-foreground"
        : "bg-primary/10 text-primary",
    )}
  >
    <Icon className="size-4" />
  </span>
);

const MiniField = ({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) => (
  <div className="min-w-0">
    <p className="text-xs font-medium text-muted-foreground">{label}</p>
    {value ? (
      <Tooltip>
        <TooltipTrigger asChild>
          <p className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
            {value}
          </p>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          {value}
        </TooltipContent>
      </Tooltip>
    ) : (
      <p className="text-xs text-muted-foreground/60">—</p>
    )}
  </div>
);

const ServicesCount = ({
  count,
  matched,
}: {
  count: number;
  matched?: boolean;
}) => (
  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
    <Wrench className="size-3.5" />
    <span className="font-semibold text-foreground tabular-nums">{count}</span>
    {matched
      ? count === 1
        ? "coincide"
        : "coinciden"
      : count === 1
        ? "servicio"
        : "servicios"}
  </span>
);

export function ManualList({
  manuals,
  unassignedCount,
  loading,
  isError = false,
  onRetry,
  selectedId,
  onSelect,
  onAction,
  canManage,
  filters,
  onFiltersChange,
  matchCounts,
  filtered,
  className,
}: ManualListProps) {
  const [search, setSearch] = useState("");

  const term = search.trim().toLowerCase();
  const visible = useMemo(
    () => manuals.filter((manual) => !term || matches(manual, term)),
    [manuals, term],
  );
  const showUnassigned =
    unassignedCount > 0 &&
    (!term || NO_MANUAL_LABEL.toLowerCase().includes(term));

  return (
    <TooltipProvider delayDuration={300}>
      <aside
        className={cn(
          "flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60 lg:h-full lg:min-h-0",
          className,
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-2">
          <h2 className="flex items-center gap-2 text-[13px] font-semibold text-foreground/80">
            <BookOpen className="size-4 text-muted-foreground" />
            Manuales
          </h2>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {manuals.length}
          </span>
        </div>

        <div className="flex items-center gap-2 border-b border-border/60 px-3 py-2.5">
          <ToolbarSearch
            value={search}
            onChange={setSearch}
            placeholder="Buscar manual..."
            ariaLabel="Buscar manuales"
            className="min-w-0 flex-1"
          />
          <FilterMenu
            iconOnly
            onReset={() => onFiltersChange({ status: [], support: [] })}
            groups={[
              {
                title: "Estado",
                options: Object.entries(STATUS_LABELS).map(
                  ([value, label]) => ({
                    value,
                    label,
                  }),
                ),
                selected: filters.status,
                onChange: (status) => onFiltersChange({ ...filters, status }),
              },
              {
                title: "Soporte",
                options: [
                  { value: "DIGITAL", label: "Digital" },
                  { value: "PHYSICAL", label: "Solo físico" },
                ],
                selected: filters.support,
                onChange: (support) => onFiltersChange({ ...filters, support }),
              },
            ]}
          />
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2 p-3 lg:overflow-y-auto lg:overscroll-contain">
          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-28 w-full rounded-xl" />
              ))}
            </div>
          ) : isError ? (
            <div className="py-6">
              <EmptyState
                icon={AlertTriangle}
                tone="error"
                title="No se pudieron cargar los manuales"
                description="Ocurrió un problema al consultar el catálogo."
                action={
                  onRetry ? (
                    <ActionTriggerButton type="button" onClick={onRetry}>
                      <RefreshCw className="mr-2 size-4" />
                      Reintentar
                    </ActionTriggerButton>
                  ) : undefined
                }
              />
            </div>
          ) : visible.length === 0 && !showUnassigned ? (
            <div className="py-6">
              <EmptyState
                icon={manuals.length === 0 && !filtered ? Inbox : SearchX}
                title={
                  manuals.length === 0 && !filtered
                    ? "Sin manuales registrados"
                    : "Sin resultados"
                }
                description={
                  filtered && manuals.length === 0
                    ? "Ningún manual coincide con los filtros activos."
                    : "Intente con otro término de búsqueda."
                }
              />
            </div>
          ) : (
            <>
              {visible.map((manual) => {
                const selected = manual.id === selectedId;
                const superseded = manual.status === "SUPERSEDED";
                const servicesCount = manual.services_count ?? 0;
                const shownCount = matchCounts
                  ? (matchCounts.get(manual.id) ?? 0)
                  : servicesCount;

                return (
                  <div
                    key={manual.id}
                    className={cn(
                      cardClass(selected),
                      superseded && !selected && "opacity-75",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelect(manual.id)}
                      aria-pressed={selected}
                      className="flex w-full min-w-0 flex-col gap-2.5 rounded-xl p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                      <span className="flex items-start gap-2.5 pr-8">
                        <IconTile icon={BookOpen} selected={selected} />
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 text-sm font-semibold leading-snug text-slate-800 wrap-anywhere dark:text-slate-100">
                            {manual.name}
                          </span>
                          {superseded && (
                            <span className="mt-1 inline-flex">
                              <TagBadge tone="slate">
                                {STATUS_LABELS.SUPERSEDED}
                              </TagBadge>
                            </span>
                          )}
                        </span>
                      </span>

                      <span className="grid grid-cols-2 gap-x-3">
                        <MiniField label="Código" value={manual.manual_code} />
                        <MiniField label="Revisión" value={manual.revision} />
                      </span>

                      <span className="flex justify-center border-t border-border/60 pt-2">
                        <ServicesCount
                          count={shownCount}
                          matched={matchCounts !== null}
                        />
                      </span>
                    </button>

                    <div className="absolute top-1.5 right-1.5">
                      <ItemActions
                        label={`Acciones de ${manual.name}`}
                        actions={[
                          {
                            label: "Ver detalles",
                            icon: Eye,
                            onSelect: () => onAction(manual.id, "details"),
                          },
                          {
                            label: "Editar manual",
                            icon: Pencil,
                            tone: "primary",
                            hidden: !canManage,
                            onSelect: () => onAction(manual.id, "edit"),
                          },
                          {
                            label: "Nueva revisión",
                            icon: History,
                            hidden: !canManage || manual.status !== "ACTIVE",
                            onSelect: () => onAction(manual.id, "revision"),
                          },
                          {
                            label: "Eliminar manual",
                            icon: Trash2,
                            tone: "danger",
                            hidden: !canManage || servicesCount > 0,
                            onSelect: () => onAction(manual.id, "delete"),
                          },
                        ]}
                      />
                    </div>
                  </div>
                );
              })}

              {showUnassigned && (
                <button
                  type="button"
                  onClick={() => onSelect(NO_MANUAL_ID)}
                  aria-pressed={selectedId === NO_MANUAL_ID}
                  className={cn(
                    cardClass(selectedId === NO_MANUAL_ID),
                    "flex w-full min-w-0 flex-col gap-2.5 border-dashed p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                  )}
                >
                  <span className="flex items-start gap-2.5">
                    <IconTile
                      icon={BookDashed}
                      selected={selectedId === NO_MANUAL_ID}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-snug text-slate-800 dark:text-slate-100">
                        {NO_MANUAL_LABEL}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        Servicios pendientes de asignar manual
                      </span>
                    </span>
                  </span>

                  <span className="flex justify-center border-t border-border/60 pt-2">
                    <ServicesCount
                      count={
                        matchCounts
                          ? (matchCounts.get(NO_MANUAL_ID) ?? unassignedCount)
                          : unassignedCount
                      }
                      matched={matchCounts !== null}
                    />
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </aside>
    </TooltipProvider>
  );
}
