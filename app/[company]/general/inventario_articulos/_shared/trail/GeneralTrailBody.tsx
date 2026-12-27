"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ClipboardList,
  Copy,
  Eye,
  FileSpreadsheet,
  MapPin,
  PackageCheck,
  Receipt,
  RefreshCw,
  Store,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { useResettingState } from "@/hooks/useResettingState";
import { formatCalendarDate, formatInstant } from "@/lib/date";
import { isImageDocument } from "@/lib/warehouse/documents";
import { intakeStatusLabelEs } from "@/lib/warehouse/statuses";
import { cn, formatQuantity } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useGeneralArticlePurchaseTrail } from "@/hooks/mantenimiento/almacen/inventario/useInventoryQueries";
import {
  formatMoney,
  TrailNavLink,
  type InvoicePreviewTarget,
} from "./trail-shared";

type GeneralStageKey = "requisition" | "quote" | "purchase_order" | "intake";

const ENTRY_TYPE_LABEL: Record<
  string,
  { label: string; tone: "blue" | "slate" | "amber" }
> = {
  PURCHASE: { label: "Compra", tone: "blue" },
  ADMINISTRATIVE: { label: "Recepción administrativa", tone: "slate" },
  RECLASSIFIED: { label: "Reclasificado", tone: "amber" },
};

const PRIORITY_META: Record<
  string,
  { label: string; tone: "rose" | "amber" | "emerald" }
> = {
  HIGH: { label: "Prioridad alta", tone: "rose" },
  MEDIUM: { label: "Prioridad media", tone: "amber" },
  LOW: { label: "Prioridad baja", tone: "emerald" },
};

function CopyChip({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-background px-2 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
    >
      <span className="text-muted-foreground">{label}:</span>
      <span className="tabular-nums">{value}</span>
      {copied ? (
        <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <Copy className="size-3 text-muted-foreground" />
      )}
    </button>
  );
}

function DetailPair({
  label,
  value,
  className,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 space-y-0.5", className)}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="text-sm font-medium text-foreground wrap-anywhere">
        {value || "—"}
      </div>
    </div>
  );
}

export function GeneralTrailBody({
  articleId,
  onOpenInvoice,
}: {
  articleId: number;
  onOpenInvoice: (target: InvoicePreviewTarget) => void;
}) {
  const { selectedCompany } = useCompanyStore();
  const companySlug = selectedCompany?.slug;
  const timezone = useCompanyTimezone();

  const [selectedIntakeId, setSelectedIntakeId] = useResettingState<
    number | null
  >(null, [articleId]);
  const [selectedStage, setSelectedStage] =
    useResettingState<GeneralStageKey | null>(null, [
      articleId,
      selectedIntakeId,
    ]);
  const [showCostHistory, setShowCostHistory] = useResettingState(false, [
    articleId,
  ]);

  const { data, isLoading, isError, refetch } = useGeneralArticlePurchaseTrail(
    articleId,
    companySlug,
    true,
  );

  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-4">
        <EmptyState
          icon={AlertTriangle}
          tone="error"
          title="No se pudo cargar el hilo de compras"
          description="Ocurrió un error al consultar el historial de compras de este artículo."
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
      </div>
    );
  }

  const { general_article, intakes, cost_changes } = data;
  const pricedIntakes = intakes.filter(
    (i) => i.cost !== null && i.cost !== undefined,
  );
  const latestCost =
    pricedIntakes[0]?.cost ?? cost_changes[0]?.new_cost ?? null;
  const previousCost =
    pricedIntakes[1]?.cost ?? cost_changes[0]?.old_cost ?? null;
  const costDelta =
    latestCost !== null && previousCost !== null && latestCost !== previousCost
      ? latestCost - previousCost
      : null;

  const suppliers = Array.from(
    new Set(
      intakes
        .map((i) => i.purchase_order?.retailer || i.purchase_order?.vendor)
        .filter((s): s is string => Boolean(s)),
    ),
  );

  const activeIntake =
    intakes.find((i) => i.id === selectedIntakeId) ?? intakes[0] ?? null;

  const defaultStage: GeneralStageKey = activeIntake?.purchase_order
    ? "purchase_order"
    : activeIntake?.quote
      ? "quote"
      : activeIntake?.requisition
        ? "requisition"
        : "intake";

  const activeStage = selectedStage ?? defaultStage;

  const entryMeta = activeIntake
    ? (ENTRY_TYPE_LABEL[activeIntake.entry_type] ?? {
        label: activeIntake.entry_type,
        tone: "slate" as const,
      })
    : null;

  const priorityMeta = activeIntake?.requisition?.priority
    ? PRIORITY_META[activeIntake.requisition.priority.toUpperCase()]
    : null;

  const intakeStatusUpper = activeIntake?.status?.toUpperCase() ?? "";
  const intakeState: "done" | "active" | "error" =
    intakeStatusUpper === "CONFIRMED" || intakeStatusUpper === "DELIVERED"
      ? "done"
      : intakeStatusUpper === "REJECTED"
        ? "error"
        : "active";

  const stages: {
    key: GeneralStageKey;
    label: string;
    code: string;
    icon: typeof ClipboardList;
    state: "done" | "active" | "error" | "none";
  }[] = activeIntake
    ? [
        {
          key: "requisition",
          label: "Solicitud",
          code: activeIntake.requisition?.order_number ?? "Sin req.",
          icon: ClipboardList,
          state: activeIntake.requisition ? "done" : "none",
        },
        {
          key: "quote",
          label: "Cotización",
          code: activeIntake.quote?.quote_number ?? "Sin cot.",
          icon: FileSpreadsheet,
          state: activeIntake.quote ? "done" : "none",
        },
        {
          key: "purchase_order",
          label: "Orden",
          code: activeIntake.purchase_order?.order_number ?? "Sin orden",
          icon: Receipt,
          state: activeIntake.purchase_order ? "done" : "none",
        },
        {
          key: "intake",
          label: "Ingreso",
          code: intakeStatusLabelEs(activeIntake.status),
          icon: PackageCheck,
          state: intakeState,
        },
      ]
    : [];

  return (
    <div className="space-y-4 p-4">
      {/* Tarjeta superior: Último costo + tendencia + existencia + comercios */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-linear-to-br from-slate-50/90 via-white to-white p-3.5 dark:border-slate-700/60 dark:from-slate-900/90 dark:via-slate-900/65 dark:to-slate-900/50">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Último costo</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <p className="text-xl font-semibold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatMoney(latestCost)}
              </p>
              {costDelta !== null && (
                <TagBadge
                  tone={costDelta > 0 ? "amber" : "emerald"}
                  icon={costDelta > 0 ? TrendingUp : TrendingDown}
                  className="tabular-nums"
                >
                  {costDelta > 0 ? "+" : "-"}
                  {formatMoney(Math.abs(costDelta))}
                </TagBadge>
              )}
            </div>
            {general_article.warehouse && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="size-3.5 shrink-0" />
                <span>{general_article.warehouse}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col items-end gap-1">
            <TagBadge
              tone={general_article.quantity > 0 ? "emerald" : "rose"}
              className="tabular-nums"
            >
              {general_article.quantity > 0
                ? `${formatQuantity(general_article.quantity)} ${general_article.unit ?? "u"}`
                : "Agotado"}
            </TagBadge>
            <span className="text-xs text-muted-foreground tabular-nums">
              {intakes.length}{" "}
              {intakes.length === 1 ? "compra / ingreso" : "compras / ingresos"}
            </span>
          </div>
        </div>

        {suppliers.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Store className="size-3.5 shrink-0" />
              <span>Comercios:</span>
            </span>
            {suppliers.slice(0, 3).map((sup) => (
              <TagBadge key={sup} tone="slate">
                {sup}
              </TagBadge>
            ))}
            {suppliers.length > 3 && (
              <span className="text-xs text-muted-foreground tabular-nums">
                +{suppliers.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Selector de compra/ingreso cuando el artículo tiene múltiples compras */}
      {intakes.length > 1 && activeIntake && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            Seleccione una compra o ingreso para ver su hilo completo
          </p>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {intakes.map((intake) => {
              const isSelected = intake.id === activeIntake.id;
              const label =
                intake.purchase_order?.order_number ??
                (ENTRY_TYPE_LABEL[intake.entry_type]?.label ||
                  intake.entry_type);
              return (
                <button
                  key={intake.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedIntakeId(intake.id)}
                  className={cn(
                    "flex shrink-0 flex-col items-start rounded-lg border px-2.5 py-1.5 text-left transition-all",
                    isSelected
                      ? "border-primary/50 bg-primary/8 text-primary shadow-2xs dark:bg-primary/15"
                      : "border-slate-200 bg-white text-foreground hover:border-primary/35 hover:bg-slate-50 dark:border-slate-700/60 dark:bg-slate-900/50 dark:hover:bg-slate-800/60",
                  )}
                >
                  <span className="text-xs font-semibold tabular-nums">
                    {label}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatMoney(intake.cost)}
                    {intake.quantity !== null
                      ? ` · ${formatQuantity(intake.quantity)} ${intake.unit ?? ""}`
                      : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Hilo interactivo de 4 etapas para la compra seleccionada */}
      {activeIntake ? (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-1.5">
            {stages.map((stage) => {
              const Icon = stage.icon;
              const isSelected = activeStage === stage.key;
              return (
                <button
                  key={stage.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedStage(stage.key)}
                  className={cn(
                    "group relative flex flex-col items-center gap-1 rounded-xl border px-1.5 py-2.5 text-center transition-all duration-150",
                    isSelected
                      ? "border-primary/50 bg-primary/8 shadow-xs ring-1 ring-primary/20 dark:bg-primary/15"
                      : "border-slate-200/80 bg-white hover:border-primary/35 hover:bg-slate-50/80 dark:border-slate-700/60 dark:bg-slate-900/50 dark:hover:bg-slate-800/60",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 place-items-center rounded-lg border transition-colors",
                      stage.state === "done" &&
                        "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
                      stage.state === "active" &&
                        "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300",
                      stage.state === "error" &&
                        "border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300",
                      stage.state === "none" &&
                        "border-border bg-muted/40 text-muted-foreground",
                    )}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  <span
                    className={cn(
                      "text-xs font-semibold leading-tight",
                      isSelected ? "text-primary" : "text-foreground",
                    )}
                  >
                    {stage.label}
                  </span>
                  <span className="w-full truncate text-xs text-muted-foreground tabular-nums">
                    {stage.code}
                  </span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${activeIntake.id}-${activeStage}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60"
            >
              {activeStage === "requisition" && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <ClipboardList className="size-4 text-primary" />
                      <h3 className="text-[13px] font-semibold text-foreground">
                        Solicitud de compra
                      </h3>
                    </div>
                    {activeIntake.requisition?.order_number && companySlug && (
                      <TrailNavLink
                        href={`/${companySlug}/compras/requisiciones_generales/${encodeURIComponent(activeIntake.requisition.order_number)}`}
                        label="Abrir solicitud"
                      />
                    )}
                  </div>

                  <div className="p-4">
                    {activeIntake.requisition ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <TagBadge tone="blue" className="tabular-nums">
                            {activeIntake.requisition.order_number}
                          </TagBadge>
                          {priorityMeta && (
                            <TagBadge tone={priorityMeta.tone}>
                              {priorityMeta.label}
                            </TagBadge>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <DetailPair
                            label="Solicitado por"
                            value={activeIntake.requisition.requested_by}
                          />
                          <DetailPair
                            label="Fecha de solicitud"
                            value={
                              activeIntake.requisition.submission_date ? (
                                <span className="tabular-nums">
                                  {formatCalendarDate(
                                    activeIntake.requisition.submission_date,
                                  )}
                                </span>
                              ) : (
                                "—"
                              )
                            }
                          />
                        </div>

                        {activeIntake.requisition.justification && (
                          <DetailPair
                            label="Justificación"
                            value={activeIntake.requisition.justification}
                          />
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Este ingreso no nació de una solicitud de compra del
                        sistema.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {activeStage === "quote" && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="size-4 text-primary" />
                      <h3 className="text-[13px] font-semibold text-foreground">
                        Cotización
                      </h3>
                    </div>
                    {activeIntake.quote?.quote_number && companySlug && (
                      <TrailNavLink
                        href={`/${companySlug}/compras/cotizaciones_generales/${encodeURIComponent(activeIntake.quote.quote_number)}`}
                        label="Abrir cotización"
                      />
                    )}
                  </div>

                  <div className="p-4">
                    {activeIntake.quote ? (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <DetailPair
                          label="Nro. de cotización"
                          value={
                            <span className="tabular-nums">
                              {activeIntake.quote.quote_number || "—"}
                            </span>
                          }
                        />
                        <DetailPair
                          label="Fecha"
                          value={
                            activeIntake.quote.quote_date ? (
                              <span className="tabular-nums">
                                {formatCalendarDate(
                                  activeIntake.quote.quote_date,
                                )}
                              </span>
                            ) : (
                              "—"
                            )
                          }
                        />
                        <DetailPair
                          label="Precio unitario"
                          value={
                            <span className="tabular-nums">
                              {formatMoney(activeIntake.quote.unit_price)}
                            </span>
                          }
                        />
                        <DetailPair
                          label="Cantidad y total cotizado"
                          value={
                            <span className="tabular-nums">
                              {activeIntake.quote.quantity ?? "—"} ·{" "}
                              {formatMoney(activeIntake.quote.total)}
                            </span>
                          }
                        />
                        {activeIntake.quote.lead_time && (
                          <DetailPair
                            label="Lead time"
                            value={activeIntake.quote.lead_time}
                            className="sm:col-span-2"
                          />
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No hay cotización vinculada a este ingreso.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {activeStage === "purchase_order" && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <Receipt className="size-4 text-primary" />
                      <h3 className="text-[13px] font-semibold text-foreground">
                        Orden de compra
                      </h3>
                    </div>
                    {activeIntake.purchase_order?.order_number &&
                      companySlug && (
                        <TrailNavLink
                          href={`/${companySlug}/compras/ordenes_compra_generales/${encodeURIComponent(activeIntake.purchase_order.order_number)}`}
                          label="Abrir orden"
                        />
                      )}
                  </div>

                  <div className="space-y-4 p-4">
                    {activeIntake.purchase_order ? (
                      <>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <DetailPair
                            label="Comercio / Proveedor"
                            value={
                              activeIntake.purchase_order.retailer ||
                              activeIntake.purchase_order.vendor
                            }
                          />
                          <DetailPair
                            label="Fecha de compra"
                            value={
                              activeIntake.purchase_order.purchase_date ? (
                                <span className="tabular-nums">
                                  {formatCalendarDate(
                                    activeIntake.purchase_order.purchase_date,
                                  )}
                                </span>
                              ) : (
                                "—"
                              )
                            }
                          />
                          <DetailPair
                            label="Costo registrado"
                            value={
                              <span className="tabular-nums">
                                {formatMoney(activeIntake.cost)}
                              </span>
                            }
                          />
                          <DetailPair
                            label="Total orden"
                            value={
                              <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                                {formatMoney(activeIntake.purchase_order.total)}
                              </span>
                            }
                          />
                        </div>

                        {(activeIntake.purchase_order.tracking.national ||
                          activeIntake.purchase_order.tracking
                            .international) && (
                          <div className="flex flex-wrap gap-1.5">
                            {activeIntake.purchase_order.tracking.national && (
                              <CopyChip
                                label="Tracking nac."
                                value={
                                  activeIntake.purchase_order.tracking.national
                                }
                              />
                            )}
                            {activeIntake.purchase_order.tracking
                              .international && (
                              <CopyChip
                                label="Tracking int."
                                value={
                                  activeIntake.purchase_order.tracking
                                    .international
                                }
                              />
                            )}
                          </div>
                        )}

                        {activeIntake.purchase_order.invoices.length > 0 && (
                          <div className="space-y-2 border-t border-border/60 pt-3">
                            <p className="text-xs font-medium text-muted-foreground">
                              Facturas adjuntas (
                              {activeIntake.purchase_order.invoices.length})
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {activeIntake.purchase_order.invoices.map(
                                (inv, idx) =>
                                  inv.file_path ? (
                                    <ActionTriggerButton
                                      key={inv.id ?? idx}
                                      type="button"
                                      size="sm"
                                      className="h-7 px-2.5 text-xs"
                                      onClick={() =>
                                        onOpenInvoice({
                                          signature: `trail-gen-inv-${inv.id ?? idx}-${inv.file_path}`,
                                          title: inv.invoice_number
                                            ? `Invoice: ${inv.invoice_number}`
                                            : `Factura #${idx + 1}`,
                                          filePath: inv.file_path ?? "",
                                          isImage: isImageDocument(
                                            inv.file_path,
                                          ),
                                        })
                                      }
                                    >
                                      <Eye className="size-3.5" />
                                      <span>
                                        {inv.invoice_number
                                          ? `Invoice: ${inv.invoice_number}`
                                          : `Factura #${idx + 1}`}
                                      </span>
                                    </ActionTriggerButton>
                                  ) : null,
                              )}
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Este ingreso no proviene de una orden de compra del
                        sistema.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {activeStage === "intake" && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <PackageCheck className="size-4 text-primary" />
                      <h3 className="text-[13px] font-semibold text-foreground">
                        Recepción e ingreso a almacén
                      </h3>
                    </div>
                    {entryMeta && (
                      <TagBadge tone={entryMeta.tone}>
                        {entryMeta.label}
                      </TagBadge>
                    )}
                  </div>

                  <div className="space-y-3 p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <DetailPair
                        label="Cantidad ingresada"
                        value={
                          <span className="tabular-nums">
                            {activeIntake.quantity !== null
                              ? `${formatQuantity(activeIntake.quantity)} ${activeIntake.unit ?? ""}`
                              : "—"}
                          </span>
                        }
                      />
                      <DetailPair
                        label="Estado del ingreso"
                        value={
                          <TagBadge
                            tone={
                              intakeState === "done"
                                ? "emerald"
                                : intakeState === "error"
                                  ? "rose"
                                  : "amber"
                            }
                          >
                            {intakeStatusLabelEs(activeIntake.status)}
                          </TagBadge>
                        }
                      />
                      {activeIntake.registered_by && (
                        <DetailPair
                          label="Registrado por"
                          value={activeIntake.registered_by}
                        />
                      )}
                      {activeIntake.confirmed_by && (
                        <DetailPair
                          label="Confirmado por"
                          value={activeIntake.confirmed_by}
                        />
                      )}
                      {activeIntake.arrived_at && (
                        <DetailPair
                          label="Llegada"
                          value={
                            <span className="tabular-nums">
                              {formatInstant(activeIntake.arrived_at, timezone)}
                            </span>
                          }
                        />
                      )}
                      {activeIntake.confirmed_at && (
                        <DetailPair
                          label="Confirmado el"
                          value={
                            <span className="tabular-nums">
                              {formatInstant(
                                activeIntake.confirmed_at,
                                timezone,
                              )}
                            </span>
                          }
                        />
                      )}
                    </div>

                    {activeIntake.observation && (
                      <DetailPair
                        label="Observación"
                        value={activeIntake.observation}
                      />
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700/60 dark:bg-slate-900/60">
          <EmptyState
            icon={Receipt}
            title="Sin compras registradas"
            description="Este artículo general no registra ingresos ni compras en el sistema."
          />
        </div>
      )}

      {/* Evolución de costos desplegable */}
      {cost_changes.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
          <button
            type="button"
            onClick={() => setShowCostHistory((v) => !v)}
            className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/35"
          >
            <span className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
              <Receipt className="size-4 text-primary" />
              <span>Ajustes de costo</span>
              <TagBadge tone="slate" className="tabular-nums">
                {cost_changes.length}
              </TagBadge>
            </span>
            <ChevronDown
              className={cn(
                "size-4 text-muted-foreground transition-transform duration-150",
                showCostHistory && "rotate-180",
              )}
            />
          </button>

          {showCostHistory && (
            <div className="border-t border-border/60 p-3.5">
              <ol className="relative space-y-2.5 border-l border-border/70 pl-4 text-xs">
                {cost_changes.map((chg) => (
                  <li key={chg.id} className="relative">
                    <span
                      aria-hidden
                      className="absolute top-1.5 -left-5.25 size-2 rounded-full bg-primary"
                    />
                    <div className="flex items-center justify-between gap-2 tabular-nums">
                      <span className="text-muted-foreground">
                        {formatMoney(chg.old_cost)} →{" "}
                        <strong className="text-foreground">
                          {formatMoney(chg.new_cost)}
                        </strong>
                      </span>
                      {chg.created_at && (
                        <span className="text-muted-foreground">
                          {formatInstant(chg.created_at, timezone)}
                        </span>
                      )}
                    </div>
                    {(chg.reason || chg.changed_by) && (
                      <p className="mt-0.5 text-muted-foreground">
                        {[chg.changed_by, chg.reason]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
