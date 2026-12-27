"use client";

import Image from "next/image";
import {
  AlertTriangle,
  Boxes,
  Layers,
  MapPin,
  Package,
  RefreshCw,
} from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { PanelSection } from "@/components/forms/PanelSection";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useCompanyStore } from "@/stores/CompanyStore";
import { cn, formatQuantity } from "@/lib/utils";
import { useGeneralArticleFicha } from "@/hooks/mantenimiento/almacen/inventario/useInventoryQueries";

interface GeneralArticleFichaDialogProps {
  articleId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onViewIndividuals?: (articleId: number) => void;
}

const INDIVIDUAL_STATUS_LABEL: Record<string, string> = {
  STORED: "En almacén",
  INTOOLBOX: "En caja de herramientas",
  DISPATCHED: "Despachado",
  MAINTENANCE: "En mantenimiento",
  IN_TRANSFER: "En traslado",
  DISPOSED: "Dado de baja",
};

function FichaCell({
  label,
  value,
  subValue,
  muted = false,
}: {
  label: string;
  value: React.ReactNode;
  subValue?: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2.5 dark:bg-slate-900/50">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div
        className={cn(
          "mt-1 text-sm font-medium wrap-anywhere",
          muted ? "text-muted-foreground" : "text-foreground",
        )}
      >
        {value}
      </div>
      {subValue && (
        <p className="mt-0.5 text-xs text-muted-foreground wrap-anywhere">
          {subValue}
        </p>
      )}
    </div>
  );
}

export function GeneralArticleFichaDialog({
  articleId,
  open,
  onOpenChange,
  onViewIndividuals,
}: GeneralArticleFichaDialogProps) {
  const { selectedCompany } = useCompanyStore();
  const { data, isLoading, isError, refetch } = useGeneralArticleFicha(
    articleId,
    selectedCompany?.slug,
    open,
  );

  const unitLabel = data?.unit?.label ?? data?.unit?.value ?? "Unidades";
  const isAvailable = (data?.quantity ?? 0) > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        lockOutside={false}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="sm:max-w-2xl"
        icon={Package}
        title={data?.description ?? "Ficha del artículo general"}
        description={
          data
            ? [data.brand_model, data.variant_type]
                .filter(Boolean)
                .join(" · ") || "Artículo general / ferretería"
            : "Consulte la información y existencia del artículo."
        }
      >
        <div className="space-y-4">
          {isLoading || (!data && !isError) ? (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-28 w-full rounded-xl" />
            </div>
          ) : isError || !data ? (
            <EmptyState
              icon={AlertTriangle}
              tone="error"
              title="No se pudo cargar la ficha del artículo"
              description="Ocurrió un problema al consultar los datos de este artículo."
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2 h-8 gap-1.5 text-xs"
                  onClick={() => void refetch()}
                >
                  <RefreshCw className="size-3.5" />
                  Reintentar
                </Button>
              }
            />
          ) : (
            <>
              {/* Encabezado de identidad */}
              <div className="rounded-xl border border-slate-200 bg-linear-to-br from-slate-50/90 via-white to-white p-4 dark:border-slate-700/60 dark:from-slate-900/90 dark:via-slate-900/65 dark:to-slate-900/50">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="mx-auto shrink-0 sm:mx-0">
                    {data.image ? (
                      <div className="relative size-24 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs dark:border-slate-700/70">
                        <Image
                          src={data.image}
                          alt={data.description}
                          fill
                          unoptimized
                          className="object-contain p-1"
                        />
                      </div>
                    ) : (
                      <div className="grid size-24 place-items-center rounded-xl border border-primary/15 bg-primary/5 text-primary dark:border-primary/25 dark:bg-primary/10">
                        <Package className="size-9 opacity-80" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isAvailable ? (
                        <TagBadge tone="emerald">Disponible</TagBadge>
                      ) : (
                        <TagBadge tone="rose">No disponible</TagBadge>
                      )}
                      <TagBadge tone="sky">Artículo general</TagBadge>
                    </div>

                    <p className="text-sm font-medium leading-snug text-slate-700 dark:text-slate-200">
                      {data.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bloque fijo de consulta */}
              <PanelSection
                icon={Package}
                title="Existencia y datos del artículo"
                compact
              >
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <FichaCell
                    label="Cantidad disponible"
                    value={
                      <span
                        className={cn(
                          "font-semibold tabular-nums",
                          isAvailable
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-700 dark:text-rose-400",
                        )}
                      >
                        {formatQuantity(data.quantity)}
                      </span>
                    }
                    subValue={unitLabel}
                  />
                  <FichaCell
                    label="Almacén"
                    value={
                      data.warehouse?.name ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
                          <span>{data.warehouse.name}</span>
                        </span>
                      ) : (
                        "—"
                      )
                    }
                    muted={!data.warehouse?.name}
                  />
                  <FichaCell
                    label="Marca / Modelo"
                    value={data.brand_model || "—"}
                    muted={!data.brand_model}
                  />
                  <FichaCell
                    label="Presentación"
                    value={data.variant_type || "—"}
                    muted={!data.variant_type}
                  />
                </div>
              </PanelSection>

              {/* Bloque dinámico: solo si tiene unidades identificadas */}
              {data.individuals_summary.total > 0 && (
                <PanelSection
                  icon={Boxes}
                  title="Artículos individuales"
                  compact
                  action={
                    onViewIndividuals ? (
                      <ActionTriggerButton
                        type="button"
                        size="sm"
                        className="h-7 px-2.5 text-xs"
                        onClick={() => onViewIndividuals(data.id)}
                      >
                        <Layers className="size-3.5" />
                        <span>
                          Ver listado ({data.individuals_summary.total})
                        </span>
                      </ActionTriggerButton>
                    ) : undefined
                  }
                >
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <FichaCell
                      label="En almacén"
                      value={
                        <span className="tabular-nums text-emerald-700 dark:text-emerald-400">
                          {data.individuals_summary.stocked}
                        </span>
                      }
                    />
                    {data.individuals_summary.anonymous > 0 && (
                      <FichaCell
                        label="Sin identificar"
                        value={
                          <span className="tabular-nums text-amber-700 dark:text-amber-400">
                            {formatQuantity(data.individuals_summary.anonymous)}
                          </span>
                        }
                      />
                    )}
                    {Object.entries(data.individuals_summary.by_status)
                      .filter(([st]) => st !== "STORED" && st !== "DISPOSED")
                      .map(([status, count]) => (
                        <FichaCell
                          key={status}
                          label={INDIVIDUAL_STATUS_LABEL[status] ?? status}
                          value={<span className="tabular-nums">{count}</span>}
                        />
                      ))}
                  </div>
                </PanelSection>
              )}
            </>
          )}
        </div>
      </FormDialogContent>
    </Dialog>
  );
}
