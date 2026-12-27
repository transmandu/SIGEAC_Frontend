"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  Boxes,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Copy,
  Eye,
  FileSpreadsheet,
  MapPin,
  Package,
  Receipt,
  RefreshCw,
  Truck,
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
import { statusDisplay } from "@/lib/warehouse/statuses";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useAeronauticalPurchaseTrail } from "@/hooks/mantenimiento/almacen/inventario/useInventoryQueries";
import {
  formatMoney,
  TrailNavLink,
  type InvoicePreviewTarget,
} from "./trail-shared";

type StageKey = "requisition" | "quote" | "purchase_order" | "delivery";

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

export function AeronauticalTrailBody({
  articleId,
  onOpenInvoice,
  onSelectArticle,
  previousArticle,
  onGoBack,
}: {
  articleId: number;
  onOpenInvoice: (target: InvoicePreviewTarget) => void;
  onSelectArticle?: (target: { id: number; title: string }) => void;
  previousArticle?: { id: number; title: string } | null;
  onGoBack?: () => void;
}) {
  const { selectedCompany } = useCompanyStore();
  const companySlug = selectedCompany?.slug;
  const timezone = useCompanyTimezone();

  const { data, isLoading, isError, refetch } = useAeronauticalPurchaseTrail(
    articleId,
    companySlug,
    true,
  );

  const defaultStage: StageKey = data?.purchase_order
    ? "purchase_order"
    : data?.quote
      ? "quote"
      : data?.requisition
        ? "requisition"
        : "delivery";

  const [selectedStage, setSelectedStage] = useResettingState<StageKey | null>(
    null,
    [articleId],
  );
  const [openDrawer, setOpenDrawer] = useResettingState<
    "siblings" | "same_pn" | null
  >(null, [articleId]);

  const activeStage = selectedStage ?? defaultStage;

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
          description="Ocurrió un error al consultar la trazabilidad de este artículo."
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

  const {
    article,
    requisition,
    quote,
    purchase_order,
    transit_updates,
    sibling_articles = [],
    sibling_articles_total = 0,
    same_pn_summary,
    documents_summary,
  } = data;

  const upperStatus = article.status.toUpperCase();
  const isStored = upperStatus === "STORED";
  const isQuarantine =
    upperStatus === "QUARANTINE" || upperStatus === "PENDING_REINSPECTION";

  const priorityMeta = requisition?.priority
    ? PRIORITY_META[requisition.priority.toUpperCase()]
    : null;

  const poFees = purchase_order
    ? [
        { label: "Subtotal", value: purchase_order.sub_total },
        { label: "Envío nacional", value: purchase_order.shipping_fee },
        {
          label: "Envío internacional",
          value: purchase_order.international_shipping,
        },
        { label: "Impuesto", value: purchase_order.tax },
        { label: "Comisión bancaria", value: purchase_order.wire_fee },
        { label: "Handling", value: purchase_order.handling_fee },
      ].filter((f) => f.value !== null && f.value !== undefined && f.value > 0)
    : [];

  const stages: {
    key: StageKey;
    label: string;
    code: string;
    icon: typeof ClipboardList;
    state: "done" | "active" | "error" | "none";
  }[] = [
    {
      key: "requisition",
      label: "Solicitud",
      code: requisition?.order_number ?? "Sin req.",
      icon: ClipboardList,
      state: requisition ? "done" : "none",
    },
    {
      key: "quote",
      label: "Cotización",
      code: quote?.quote_number ?? "Sin cot.",
      icon: FileSpreadsheet,
      state: quote ? "done" : "none",
    },
    {
      key: "purchase_order",
      label: "Orden",
      code: purchase_order?.order_number ?? "Manual",
      icon: Receipt,
      state: purchase_order ? "done" : "none",
    },
    {
      key: "delivery",
      label: isStored ? "Almacén" : "Tránsito",
      code: statusDisplay(article.status),
      icon: isStored ? Package : Truck,
      state: isStored ? "done" : isQuarantine ? "error" : "active",
    },
  ];

  return (
    <div className="space-y-4 p-4">
      {/* Navegación rápida si saltó a un artículo hermano */}
      {previousArticle && onGoBack && (
        <button
          type="button"
          onClick={onGoBack}
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/5 px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
        >
          <ArrowLeft className="size-3.5" />
          <span>Volver a {previousArticle.title}</span>
        </button>
      )}

      {/* Tarjeta superior compacta: Costo + Estado + Almacén + Docs */}
      <div className="rounded-xl border border-slate-200 bg-linear-to-br from-slate-50/90 via-white to-white p-3.5 dark:border-slate-700/60 dark:from-slate-900/90 dark:via-slate-900/65 dark:to-slate-900/50">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Costo registrado</p>
            <p className="mt-0.5 text-xl font-semibold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatMoney(article.cost)}
            </p>
            {article.warehouse && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="size-3.5 shrink-0" />
                <span>{article.warehouse}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <TagBadge
              tone={
                isStored ? "emerald" : isQuarantine ? "rose" : "slate"
              }
            >
              {statusDisplay(article.status)}
            </TagBadge>
            {documents_summary && documents_summary.total > 0 && (
              <TagBadge
                tone={documents_summary.pending === 0 ? "emerald" : "amber"}
              >
                {documents_summary.pending === 0
                  ? "Docs. completos"
                  : `${documents_summary.consigned}/${documents_summary.total} docs.`}
              </TagBadge>
            )}
          </div>
        </div>
      </div>

      {/* Carril interactivo de 4 etapas (pulse cualquier etapa para inspeccionarla) */}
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

        {/* Tarjeta interactiva enfocada en la etapa seleccionada */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${articleId}-${activeStage}`}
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
                  {requisition && companySlug && (
                    <TrailNavLink
                      href={`/${companySlug}/compras/requisiciones/${encodeURIComponent(requisition.order_number)}`}
                      label="Abrir solicitud"
                    />
                  )}
                </div>

                <div className="p-4">
                  {requisition ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <TagBadge tone="blue" className="tabular-nums">
                          {requisition.order_number}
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
                          value={requisition.requested_by}
                        />
                        <DetailPair
                          label="Fecha de solicitud"
                          value={
                            requisition.submission_date ? (
                              <span className="tabular-nums">
                                {formatCalendarDate(requisition.submission_date)}
                              </span>
                            ) : (
                              "—"
                            )
                          }
                        />
                      </div>

                      {requisition.justification && (
                        <DetailPair
                          label="Justificación"
                          value={requisition.justification}
                        />
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Este artículo no nació de una solicitud de compra del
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
                  {quote?.quote_number && companySlug && (
                    <TrailNavLink
                      href={`/${companySlug}/compras/cotizaciones/${encodeURIComponent(quote.quote_number)}`}
                      label="Abrir cotización"
                    />
                  )}
                </div>

                <div className="p-4">
                  {quote ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <DetailPair
                        label="Nro. de cotización"
                        value={
                          <span className="tabular-nums">
                            {quote.quote_number || "—"}
                          </span>
                        }
                      />
                      <DetailPair
                        label="Fecha"
                        value={
                          quote.quote_date ? (
                            <span className="tabular-nums">
                              {formatCalendarDate(quote.quote_date)}
                            </span>
                          ) : (
                            "—"
                          )
                        }
                      />
                      <DetailPair
                        label="Proveedor"
                        value={quote.vendor}
                        className="sm:col-span-2"
                      />
                      <DetailPair
                        label="Precio unitario"
                        value={
                          <span className="tabular-nums">
                            {formatMoney(quote.unit_price)}
                          </span>
                        }
                      />
                      <DetailPair
                        label="Cantidad y total"
                        value={
                          <span className="tabular-nums">
                            {quote.quantity ?? "—"} {quote.unit ?? ""} ·{" "}
                            {formatMoney(quote.total)}
                          </span>
                        }
                      />
                      {quote.lead_time && (
                        <DetailPair
                          label="Lead time"
                          value={quote.lead_time}
                          className="sm:col-span-2"
                        />
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No hay cotización vinculada a este artículo.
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
                  {purchase_order && companySlug && (
                    <TrailNavLink
                      href={`/${companySlug}/compras/ordenes_compra/${encodeURIComponent(purchase_order.order_number)}`}
                      label="Abrir orden"
                    />
                  )}
                </div>

                <div className="space-y-4 p-4">
                  {purchase_order ? (
                    <>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <DetailPair
                          label="Proveedor"
                          value={purchase_order.vendor?.name}
                        />
                        <DetailPair
                          label="Fecha de compra"
                          value={
                            purchase_order.purchase_date ? (
                              <span className="tabular-nums">
                                {formatCalendarDate(
                                  purchase_order.purchase_date,
                                )}
                              </span>
                            ) : (
                              "—"
                            )
                          }
                        />
                        <DetailPair
                          label="Total línea"
                          value={
                            <span className="tabular-nums">
                              {formatMoney(purchase_order.line_total)}
                            </span>
                          }
                        />
                        <DetailPair
                          label="Total orden"
                          value={
                            <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                              {formatMoney(purchase_order.total)}
                            </span>
                          }
                        />
                        {purchase_order.shipping_agency && (
                          <DetailPair
                            label="Agencia de envío"
                            value={purchase_order.shipping_agency}
                            className="sm:col-span-2"
                          />
                        )}
                      </div>

                      {(purchase_order.tracking.national ||
                        purchase_order.tracking.international) && (
                        <div className="flex flex-wrap gap-1.5">
                          {purchase_order.tracking.national && (
                            <CopyChip
                              label="Tracking nac."
                              value={purchase_order.tracking.national}
                            />
                          )}
                          {purchase_order.tracking.international && (
                            <CopyChip
                              label="Tracking int."
                              value={purchase_order.tracking.international}
                            />
                          )}
                        </div>
                      )}

                      {poFees.length > 0 && (
                        <div className="space-y-1 border-t border-border/60 pt-3 text-xs tabular-nums">
                          {poFees.map((fee) => (
                            <div
                              key={fee.label}
                              className="flex items-center justify-between gap-3"
                            >
                              <span className="text-muted-foreground">
                                {fee.label}
                              </span>
                              <span className="font-medium text-foreground">
                                {formatMoney(fee.value)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {purchase_order.invoices.length > 0 && (
                        <div className="space-y-2 border-t border-border/60 pt-3">
                          <p className="text-xs font-medium text-muted-foreground">
                            Facturas adjuntas ({purchase_order.invoices.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {purchase_order.invoices.map((inv, idx) =>
                              inv.file_path ? (
                                <ActionTriggerButton
                                  key={inv.id ?? idx}
                                  type="button"
                                  size="sm"
                                  className="h-7 px-2.5 text-xs"
                                  onClick={() =>
                                    onOpenInvoice({
                                      signature: `trail-aero-inv-${inv.id ?? idx}-${inv.file_path}`,
                                      title: inv.invoice_number
                                        ? `Invoice: ${inv.invoice_number}`
                                        : `Factura #${idx + 1}`,
                                      filePath: inv.file_path ?? "",
                                      isImage: isImageDocument(inv.file_path),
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
                      {article.purchase_order_number
                        ? `Orden manual registrada: ${article.purchase_order_number}`
                        : "Este artículo no tiene orden de compra asociada en el sistema."}
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeStage === "delivery" && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <Truck className="size-4 text-primary" />
                    <h3 className="text-[13px] font-semibold text-foreground">
                      Tránsito y recepción
                    </h3>
                  </div>
                  {article.reception_date && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      Recepción: {formatCalendarDate(article.reception_date)}
                    </span>
                  )}
                </div>

                <div className="p-4">
                  {transit_updates.length > 0 ? (
                    <ol className="relative space-y-3 border-l border-border/70 pl-4 text-xs">
                      {transit_updates.map((upd) => (
                        <li key={upd.id} className="relative">
                          <span
                            aria-hidden
                            className="absolute top-1.5 -left-5.25 size-2 rounded-full bg-primary"
                          />
                          <p className="text-foreground wrap-anywhere">
                            {upd.note}
                          </p>
                          <p className="mt-0.5 text-muted-foreground tabular-nums">
                            {[
                              upd.registered_by,
                              upd.occurred_at
                                ? formatInstant(upd.occurred_at, timezone)
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Sin novedades registradas en tránsito para este artículo.
                    </p>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Desplegables interactivos para «¿dónde están los otros?» */}
      {(sibling_articles_total > 0 || (same_pn_summary?.total ?? 0) > 0) && (
        <div className="space-y-2">
          {sibling_articles_total > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
              <button
                type="button"
                onClick={() =>
                  setOpenDrawer((v) => (v === "siblings" ? null : "siblings"))
                }
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/35"
              >
                <span className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                  <Boxes className="size-4 text-primary" />
                  <span>Otros artículos en esta orden</span>
                  <TagBadge tone="blue" className="tabular-nums">
                    {sibling_articles_total}
                  </TagBadge>
                </span>
                <ChevronDown
                  className={cn(
                    "size-4 text-muted-foreground transition-transform duration-150",
                    openDrawer === "siblings" && "rotate-180",
                  )}
                />
              </button>

              {openDrawer === "siblings" && (
                <ul className="divide-y divide-border/60 border-t border-border/60 text-xs">
                  {sibling_articles.map((sib) => (
                    <li key={sib.id}>
                      <button
                        type="button"
                        onClick={() =>
                          onSelectArticle?.({
                            id: sib.id,
                            title: sib.part_number,
                          })
                        }
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/40"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-foreground tabular-nums">
                            {sib.part_number}
                            {sib.serial ? (
                              <span className="ml-1.5 font-normal text-muted-foreground">
                                · {sib.serial}
                              </span>
                            ) : null}
                          </p>
                          <p className="truncate text-muted-foreground">
                            {[
                              sib.warehouse,
                              sib.cost !== null ? formatMoney(sib.cost) : null,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "Sin ubicación"}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <TagBadge
                            tone={
                              sib.status === "STORED"
                                ? "emerald"
                                : sib.status === "QUARANTINE"
                                  ? "rose"
                                  : "slate"
                            }
                          >
                            {statusDisplay(sib.status)}
                          </TagBadge>
                          <ChevronRight className="size-3.5 text-muted-foreground" />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {same_pn_summary && same_pn_summary.total > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
              <button
                type="button"
                onClick={() =>
                  setOpenDrawer((v) => (v === "same_pn" ? null : "same_pn"))
                }
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/35"
              >
                <span className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                  <Package className="size-4 text-primary" />
                  <span>Otras unidades del mismo P/N</span>
                  <TagBadge tone="slate" className="tabular-nums">
                    {same_pn_summary.total}
                  </TagBadge>
                </span>
                <ChevronDown
                  className={cn(
                    "size-4 text-muted-foreground transition-transform duration-150",
                    openDrawer === "same_pn" && "rotate-180",
                  )}
                />
              </button>

              {openDrawer === "same_pn" && (
                <div className="space-y-2.5 border-t border-border/60 p-3.5 text-xs">
                  <div className="flex flex-wrap gap-1.5">
                    <TagBadge tone="emerald" className="tabular-nums">
                      En almacén: {same_pn_summary.stored}
                    </TagBadge>
                    {same_pn_summary.in_transit > 0 && (
                      <TagBadge tone="amber" className="tabular-nums">
                        En proceso: {same_pn_summary.in_transit}
                      </TagBadge>
                    )}
                    {same_pn_summary.quarantine > 0 && (
                      <TagBadge tone="rose" className="tabular-nums">
                        Cuarentena: {same_pn_summary.quarantine}
                      </TagBadge>
                    )}
                  </div>

                  {same_pn_summary.by_warehouse.length > 0 && (
                    <ul className="space-y-1.5">
                      {same_pn_summary.by_warehouse.map((wh) => {
                        const pct =
                          wh.total > 0
                            ? Math.round((wh.stored / wh.total) * 100)
                            : 0;
                        return (
                          <li key={wh.warehouse} className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                                <MapPin className="size-3.5 text-muted-foreground" />
                                <span>{wh.warehouse}</span>
                              </span>
                              <span className="text-muted-foreground tabular-nums">
                                {wh.stored} disponibles / {wh.total}
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-emerald-500/75 transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
