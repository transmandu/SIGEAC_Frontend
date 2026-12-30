"use client";

import {
  isUnitaryCategory,
  UNITARY_UNIT_LABEL,
} from "@/lib/purchases/requisition-measure";
import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  CalendarDays,
  ChevronDown,
  FileText,
  Handshake,
  Link2,
  Package,
  Truck,
  User,
  UserCog,
  Warehouse,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import CopyPartNumberButton from "@/components/misc/CopyPartNumberButton";
import PurchaseOrderDropdownActions from "@/components/dropdowns/mantenimiento/compras/PurchaseOrderDropdownActions";
import { cn, toAltPartNumbers } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { isAeronauticalPurchaseOrder } from "@/lib/purchases/purchase-order-scope";
import type {
  PurchaseOrder,
  PurchaseOrderArticle,
  PurchaseOrderGeneralArticle,
} from "@/types/purchase/purchase-order";
import { formatInstant } from "@/lib/date";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { fullName } from "@/lib/person-name";

// Destino del intake, derivado de cuál referencia venga poblada (excluyentes
// entre sí): almacén para el flujo normal, o la entidad de una entrega directa.
const getIntakeDestination = (
  intake: NonNullable<PurchaseOrderGeneralArticle["general_article_intake"]>,
) => {
  if (intake.warehouse) {
    return { label: intake.warehouse.name, type: "Almacén", Icon: Warehouse };
  }
  if (intake.department) {
    return {
      label: intake.department.name,
      type: "Departamento",
      Icon: Building2,
    };
  }
  if (intake.employee) {
    return {
      label: fullName(intake.employee),
      type: "Empleado",
      Icon: User,
    };
  }
  if (intake.authorized_employee) {
    return {
      label: intake.authorized_employee.full_name,
      type: "Solicitante externo",
      Icon: UserCog,
    };
  }
  if (intake.third_party) {
    return { label: intake.third_party.name, type: "Tercero", Icon: Handshake };
  }
  return null;
};

interface Props {
  purchaseOrder: PurchaseOrder | null;
  onClose: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente",
  PAID: "Pagada",
  COMPLETED: "Completada",
};

const statusLabel = (status?: string) =>
  STATUS_LABELS[status ?? ""] ?? status ?? "—";

const statusBadgeClass = (status?: string) => {
  const paid = status === "PAID";
  const completed = status === "COMPLETED";

  return cn(
    "select-none whitespace-nowrap rounded-md border h-6 px-2.5 text-xs font-medium",
    paid &&
      "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300",
    completed &&
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    !paid &&
      !completed &&
      "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  );
};

const INTAKE_STATUS_LABELS: Record<string, string> = {
  PENDING: "Por confirmar",
  CONFIRMED: "Confirmada",
  REJECTED: "Rechazada",
  DELIVERED: "Entregada",
};

const intakeBadgeClass = (status?: string) => {
  const confirmed = status === "CONFIRMED";
  const rejected = status === "REJECTED";
  const delivered = status === "DELIVERED";

  return cn(
    "h-6 px-2.5 text-xs font-medium shrink-0 border transition-colors duration-150 cursor-default",
    confirmed &&
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15",
    rejected &&
      "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300 hover:bg-red-500/15",
    delivered &&
      "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/15",
    !confirmed &&
      !rejected &&
      !delivered &&
      "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300 hover:bg-yellow-500/15",
  );
};

const money = (value: number | string | null | undefined) => {
  const n = Number(value ?? 0);
  return `$${n.toFixed(2)}`;
};

interface MetaItemProps {
  label: string;
  value?: string | null;
  icon?: typeof User;
}

const MetaItem = ({ label, value, icon: Icon }: MetaItemProps) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <span className="text-xs font-medium text-muted-foreground select-none">
      {label}
    </span>
    <span className="flex items-start gap-1.5 text-sm font-medium">
      {Icon && (
        <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/50" />
      )}
      <span className="min-w-0 wrap-anywhere">{value ?? "—"}</span>
    </span>
  </div>
);

// ── Artículo de batch (aeronáutico) ────────────────────────────────────────
const BatchArticleRow = ({
  article,
  isCompleted,
}: {
  article: PurchaseOrderArticle;
  isCompleted: boolean;
}) => {
  const [expanded, setExpanded] = useState(false);
  const quoteArticle = article.article_quote_order;
  const req = quoteArticle?.article_requisition_order;
  const batchName = req?.batch?.name ?? "Sin lote";
  const batchCategory = req?.batch?.category;
  // Componente, parte y herramienta son entidades únicas: no llevan unidad.
  const unitLabel = isUnitaryCategory(batchCategory)
    ? UNITARY_UNIT_LABEL
    : (quoteArticle?.unit?.label ?? req?.unit?.label);
  const conditionName = quoteArticle?.condition?.name;
  const vendorName = quoteArticle?.vendor?.name;

  const quotedTotal =
    quoteArticle?.total != null
      ? Number(quoteArticle.total)
      : Number(quoteArticle?.quantity || 0) *
        Number(quoteArticle?.unit_price || 0);
  const amount = article.total != null ? Number(article.total) : quotedTotal;
  const totalDiffers =
    article.total != null && Number(article.total) !== quotedTotal;

  const emptyLabel = (value?: string | number | null) => {
    if (value != null && value !== "") return String(value);
    return isCompleted ? "N/A" : "—";
  };

  return (
    <div className="rounded-md border border-border/60 bg-background/80 overflow-hidden">
      {/* La cabecera expande la fila, pero el botón de copiar no puede anidarse
          dentro de otro botón: el área clicable se limita a un overlay y el P/N
          queda por encima, como hermano. */}
      <div className="relative flex items-start justify-between gap-2 px-3 pt-3 pb-2.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? "Ocultar detalles" : "Ver detalles"}
          className="absolute inset-0 hover:bg-muted/30 transition-colors"
        />

        <div className="pointer-events-none relative min-w-0 flex-1 space-y-1">
          <span className="block text-sm font-semibold leading-snug wrap-break-word">
            {batchName}
          </span>

          {batchCategory && (
            <span className="select-none inline-block shrink-0 rounded bg-muted/60 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
              {batchCategory}
            </span>
          )}

          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={cn(
                "shrink-0 text-xs px-1.5 py-0.5 rounded border font-medium select-none",
                quoteArticle?.quoted_is_pma || req?.is_pma
                  ? "bg-blue-500/12 text-blue-700 border-blue-500/30 dark:bg-blue-400/15 dark:text-blue-300 dark:border-blue-400/30"
                  : "bg-primary/10 text-primary border-primary/20",
              )}
            >
              {quoteArticle?.quoted_is_pma || req?.is_pma ? "PMA" : "P/N"}
            </span>
            <span className="text-[13px] font-medium text-foreground/90 wrap-break-word">
              {quoteArticle?.quoted_part_number ||
                req?.article_part_number ||
                "N/A"}
            </span>
            <CopyPartNumberButton
              value={
                quoteArticle?.quoted_part_number || req?.article_part_number
              }
              className="pointer-events-auto"
            />
          </div>
        </div>

        <div className="pointer-events-none relative flex flex-col items-end gap-0.5 shrink-0">
          <span className="text-xs text-muted-foreground">Total</span>
          <span className="text-sm font-semibold tabular-nums">
            {money(amount)}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border/50 px-3 py-2">
        <div className="flex items-center gap-4 text-xs">
          <span className="text-muted-foreground">
            Cant.{" "}
            <span className="font-medium tabular-nums text-foreground/80">
              {quoteArticle?.quantity ?? "—"}
            </span>
            {unitLabel ? ` ${unitLabel}` : ""}
          </span>
          <span className="text-muted-foreground">
            P/U{" "}
            <span className="font-medium tabular-nums text-foreground/80">
              {money(quoteArticle?.unit_price)}
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
        >
          Detalles
          <ChevronDown
            className={cn(
              "size-3 transition-transform",
              expanded && "rotate-180",
            )}
          />
        </button>
      </div>

      {expanded && (
        <div className="border-t border-border/50 bg-muted/10 px-3 py-2.5 space-y-2">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              P/N Alterno:{" "}
              <span className="text-foreground/80">
                {emptyLabel(
                  toAltPartNumbers(req?.article_alt_part_number).join(" / ") ||
                    null,
                )}
              </span>
              <CopyPartNumberButton
                value={
                  toAltPartNumbers(req?.article_alt_part_number).join(" / ") ||
                  null
                }
                label="P/N alterno"
              />
            </span>
            {(quoteArticle?.quoted_is_pma || req?.is_pma) &&
              (req?.oem_part_number ||
                (quoteArticle?.quoted_part_number &&
                  quoteArticle.quoted_part_number !==
                    req?.article_part_number &&
                  req?.article_part_number)) && (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  OEM:{" "}
                  <span className="text-foreground/80">
                    {req?.oem_part_number || req?.article_part_number}
                  </span>
                </span>
              )}
            {!(quoteArticle?.quoted_is_pma || req?.is_pma) &&
              quoteArticle?.quoted_part_number &&
              req?.article_part_number &&
              quoteArticle.quoted_part_number !== req.article_part_number && (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  Solicitado:{" "}
                  <span className="text-foreground/80">
                    {req.article_part_number}
                  </span>
                </span>
              )}
            {!(quoteArticle?.quoted_is_pma || req?.is_pma) &&
              toAltPartNumbers(req?.article_pma_part_number).length > 0 && (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  P/N PMA:{" "}
                  <span className="text-blue-700 dark:text-blue-300">
                    {toAltPartNumbers(req?.article_pma_part_number).join(" / ")}
                  </span>
                  <CopyPartNumberButton
                    value={toAltPartNumbers(req?.article_pma_part_number).join(
                      " / ",
                    )}
                    label="P/N PMA"
                  />
                </span>
              )}
            <span className="text-muted-foreground">
              Proveedor:{" "}
              <span className="text-foreground/80">
                {emptyLabel(vendorName)}
              </span>
            </span>
            <span className="text-muted-foreground">
              Condición:{" "}
              <span className="text-foreground/80">
                {emptyLabel(conditionName)}
              </span>
            </span>
            {totalDiffers && (
              <span className="text-amber-600 dark:text-amber-400">
                Cotizado:{" "}
                <span className="font-medium">{money(quotedTotal)}</span>
              </span>
            )}
            <span className="text-muted-foreground">
              Tracking Nacional:{" "}
              <span className="font-mono text-foreground/80">
                {emptyLabel(article.shipping_tracking)}
              </span>
            </span>
            <span className="text-muted-foreground">
              Tracking Int&apos;l:{" "}
              <span className="font-mono text-foreground/80">
                {emptyLabel(article.international_shipping_tracking)}
              </span>
            </span>
          </div>

          {quoteArticle?.justification && (
            <div className="border-t border-border/50 pt-2">
              <span className="block text-xs font-semibold text-muted-foreground mb-0.5">
                Justificación
              </span>
              <p className="text-xs text-foreground/80 leading-snug">
                {quoteArticle.justification}
              </p>
            </div>
          )}

          {article.total_justification && (
            <div className="border-t border-amber-500/30 pt-2">
              <span className="block text-xs font-semibold text-amber-700 dark:text-amber-400 mb-0.5">
                Justificación de diferencia de total
              </span>
              <p className="text-xs text-foreground/80 leading-snug">
                {article.total_justification}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ── Artículo general ────────────────────────────────────────────────────────
const GeneralArticleRow = ({
  article,
  isCompleted,
}: {
  article: PurchaseOrderGeneralArticle;
  isCompleted: boolean;
}) => {
  const [expanded, setExpanded] = useState(false);
  const quoteArticle = article.general_article_quote_order;
  const req = quoteArticle?.general_article_requisition_order;
  const unitLabel = quoteArticle?.unit?.label ?? req?.unit?.label;
  const intake = article.general_article_intake;
  const intakeStatus = intake?.status;
  const intakeDestination = intake ? getIntakeDestination(intake) : null;

  const quotedTotal =
    quoteArticle?.total != null
      ? Number(quoteArticle.total)
      : Number(quoteArticle?.quantity || 0) *
        Number(quoteArticle?.unit_price || 0);
  const amount = article.total != null ? Number(article.total) : quotedTotal;
  const totalDiffers =
    article.total != null && Number(article.total) !== quotedTotal;

  const emptyLabel = (value?: string | number | null) => {
    if (value != null && value !== "") return String(value);
    return isCompleted ? "N/A" : "—";
  };

  return (
    <div className="rounded-md border border-border/60 bg-background/80 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-start justify-between gap-2 px-3 pt-3 pb-2.5 text-left hover:bg-muted/30 transition-colors"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-sm font-semibold leading-snug wrap-break-word">
              {req?.description ?? "Artículo"}
            </span>
            <Badge className={intakeBadgeClass(intakeStatus)}>
              {intakeStatus
                ? (INTAKE_STATUS_LABELS[intakeStatus] ?? intakeStatus)
                : "Sin entrega"}
            </Badge>
          </div>
        </div>

        <div className="flex flex-col items-end gap-0.5 shrink-0">
          <span className="text-xs text-muted-foreground">Total</span>
          <span className="text-sm font-semibold tabular-nums">
            {money(amount)}
          </span>
        </div>
      </button>

      <div className="flex items-center justify-between border-t border-border/50 px-3 py-2">
        <div className="flex items-center gap-4 text-xs">
          <span className="text-muted-foreground">
            Cant.{" "}
            <span className="font-medium tabular-nums text-foreground/80">
              {quoteArticle?.quantity ?? "—"}
            </span>{" "}
            {unitLabel ?? ""}
          </span>
          <span className="text-muted-foreground">
            P/U{" "}
            <span className="font-medium tabular-nums text-foreground/80">
              {money(quoteArticle?.unit_price)}
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
        >
          Detalles
          <ChevronDown
            className={cn(
              "size-3 transition-transform",
              expanded && "rotate-180",
            )}
          />
        </button>
      </div>

      {expanded && (
        <div className="border-t border-border/50 bg-muted/10 px-3 py-2.5 space-y-2">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            <span className="text-muted-foreground">
              Present. / Especif.:{" "}
              <span className="text-foreground/80">
                {emptyLabel(req?.variant_type)}
              </span>
            </span>
            <span className="text-muted-foreground">
              Marca / Modelo:{" "}
              <span className="text-foreground/80">
                {emptyLabel(quoteArticle?.brand_model)}
              </span>
            </span>
            <span className="text-muted-foreground">
              Lugar de compra:{" "}
              <span className="text-foreground/80">
                {emptyLabel(quoteArticle?.retailer?.name)}
              </span>
            </span>
            {intakeDestination && (
              <span className="text-muted-foreground flex items-center gap-1">
                <intakeDestination.Icon className="size-3 shrink-0 opacity-70" />
                {intakeDestination.type}:{" "}
                <span className="text-foreground/80">
                  {intakeDestination.label}
                </span>
              </span>
            )}
            {totalDiffers && (
              <span className="text-amber-600 dark:text-amber-400">
                Cotizado:{" "}
                <span className="font-medium">{money(quotedTotal)}</span>
              </span>
            )}
            <span className="text-muted-foreground">
              Tracking Nacional:{" "}
              <span className="font-mono text-foreground/80">
                {emptyLabel(article.shipping_tracking)}
              </span>
            </span>
            <span className="text-muted-foreground">
              Tracking Int&apos;l:{" "}
              <span className="font-mono text-foreground/80">
                {emptyLabel(article.international_shipping_tracking)}
              </span>
            </span>
          </div>

          {quoteArticle?.justification && (
            <div className="border-t border-border/50 pt-2">
              <span className="block text-xs font-semibold text-muted-foreground mb-0.5">
                Justificación
              </span>
              <p className="text-xs text-foreground/80 leading-snug">
                {quoteArticle.justification}
              </p>
            </div>
          )}

          {article.total_justification && (
            <div className="border-t border-amber-500/30 pt-2">
              <span className="block text-xs font-semibold text-amber-700 dark:text-amber-400 mb-0.5">
                Justificación de diferencia de total
              </span>
              <p className="text-xs text-foreground/80 leading-snug">
                {article.total_justification}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default function PurchaseOrderPreviewPanel({
  purchaseOrder,
  onClose,
}: Props) {
  const { selectedCompany } = useCompanyStore();
  // Antes del early return: los hooks no pueden quedar detrás de un condicional.
  const timeZone = useCompanyTimezone();

  if (!purchaseOrder) return null;

  const isAeronautical = isAeronauticalPurchaseOrder(purchaseOrder);
  const isCompleted = purchaseOrder.status === "COMPLETED";

  const articles = purchaseOrder.article_purchase_order ?? [];
  const generalArticles = purchaseOrder.general_article_purchase_order ?? [];
  const totalArticles = articles.length + generalArticles.length;
  const hasArticles = totalArticles > 0;

  const quoteSegment = isAeronautical
    ? "cotizaciones"
    : "cotizaciones_generales";
  const placeLabel = isAeronautical
    ? purchaseOrder.vendor?.name
    : purchaseOrder.retailer?.name;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-2 border-b px-4 py-3">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="min-w-0 truncate text-sm font-semibold"
              title={purchaseOrder.order_number}
            >
              {purchaseOrder.order_number}
            </span>
            <Badge
              className={cn(statusBadgeClass(purchaseOrder.status), "shrink-0")}
            >
              {statusLabel(purchaseOrder.status)}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground">
            Resumen de la orden de compra y sus artículos.
          </span>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 size-7"
          onClick={onClose}
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="flex justify-center px-4 pt-3 empty:hidden">
        <PurchaseOrderDropdownActions po={purchaseOrder} variant="bar" />
      </div>

      <div className="flex flex-col gap-5 overflow-y-auto px-4 py-4">
        {/* ── Resumen ─────────────────────────────────────── */}
        <div className="rounded-md border border-border/50 bg-muted/20 px-3 py-3">
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <MetaItem
              label={isAeronautical ? "Proveedor" : "Lugar de compra"}
              value={placeLabel}
              icon={Truck}
            />
            <MetaItem
              label="Creado por"
              value={purchaseOrder.created_by}
              icon={User}
            />
            <MetaItem
              label="Fecha de compra"
              value={
                formatInstant(
                  purchaseOrder.purchase_date,
                  timeZone,
                  "short",
                  "",
                ) || undefined
              }
              icon={CalendarDays}
            />
            <MetaItem
              label="Cotización de origen"
              value={purchaseOrder.quote_order?.quote_number}
              icon={Package}
            />
          </div>

          {purchaseOrder.quote_order?.quote_number && selectedCompany?.slug && (
            <Link
              href={`/${selectedCompany.slug}/compras/${quoteSegment}/${purchaseOrder.quote_order.quote_number}`}
              className="mt-3 flex items-center gap-1.5 text-xs font-medium text-primary hover:underline underline-offset-2"
            >
              <Link2 className="size-3.5" />
              Ver cotización de origen
            </Link>
          )}
        </div>

        {/* ── Observación ─────────────────────────────────── */}
        {purchaseOrder.observation && (
          <div className="rounded-md border border-border/60 bg-linear-to-b from-muted/30 to-muted/10 p-3">
            <div className="flex items-center gap-2 mb-2 select-none">
              <FileText className="size-3.5 text-muted-foreground/60" />
              <span className="text-xs font-semibold text-muted-foreground">
                Observación
              </span>
            </div>
            <p className="text-sm text-foreground/80 whitespace-pre-wrap">
              {purchaseOrder.observation}
            </p>
          </div>
        )}

        {/* ── Artículos ────────────────────────────────────── */}
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b border-border/60 pb-2 select-none">
            <span className="text-xs font-semibold text-foreground/90">
              Artículos
            </span>
            <div className="flex items-center gap-1.5 rounded-md border border-border/50 bg-muted/30 px-2 py-0.5">
              <span className="text-xs text-muted-foreground">Total</span>
              <span className="text-xs font-semibold tabular-nums">
                {totalArticles}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {articles.map((article) => (
              <BatchArticleRow
                key={article.id}
                article={article}
                isCompleted={isCompleted}
              />
            ))}

            {generalArticles.map((article) => (
              <GeneralArticleRow
                key={article.id}
                article={article}
                isCompleted={isCompleted}
              />
            ))}

            {!hasArticles && (
              <p className="text-sm text-muted-foreground italic text-center px-2 py-3">
                Esta orden de compra no posee artículos asociados.
              </p>
            )}
          </div>
        </div>

        {/* ── Total general ──────────────────────────────── */}
        <div className="flex items-center justify-between gap-4 rounded-md bg-muted/10 px-4 py-2.5 border border-border/40">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <FileText className="size-3.5" />
            Total general
          </span>
          <span className="font-mono text-lg font-semibold tabular-nums leading-none">
            {money(purchaseOrder.total)}
          </span>
        </div>
      </div>
    </div>
  );
}
