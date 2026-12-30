"use client";

import {
  isUnitaryCategory,
  UNITARY_UNIT_LABEL,
} from "@/lib/purchases/requisition-measure";
import { PurchaseLineTransitUpdates } from "@/app/[company]/compras/_components/PurchaseLineTransitUpdates";
import { Badge } from "@/components/ui/badge";
import CopyPartNumberButton from "@/components/misc/CopyPartNumberButton";
import { cn, toAltPartNumbers } from "@/lib/utils";
import type {
  PurchaseOrderArticle,
  PurchaseOrderStatus,
} from "@/types/purchase/purchase-order";

interface PurchaseOrderArticleCardProps {
  article: PurchaseOrderArticle;
  orderStatus?: PurchaseOrderStatus;
}

const Field = ({
  label,
  value,
  mono = false,
  pending = false,
  completed = false,
  copyLabel,
}: {
  label: string;
  value?: string | number | null;
  mono?: boolean;
  pending?: boolean;
  completed?: boolean;
  copyLabel?: string;
}) => {
  const isEmpty = pending || value == null || value === "";

  return (
    <div className="flex flex-col items-start min-w-0">
      <span className="text-xs text-muted-foreground select-none mb-0.5">
        {label}
      </span>
      {isEmpty ? (
        completed ? (
          <span className="text-xs text-muted-foreground leading-none">
            N/A
          </span>
        ) : pending ? (
          <span className="text-xs text-muted-foreground italic leading-none">
            Pendiente
          </span>
        ) : (
          <span className="text-xs text-muted-foreground leading-none">—</span>
        )
      ) : (
        <div className="flex w-full min-w-0 items-center gap-1">
          <span
            className={`text-xs leading-none truncate ${mono ? "font-mono" : ""}`}
          >
            {value}
          </span>
          {copyLabel && (
            <CopyPartNumberButton value={String(value)} label={copyLabel} />
          )}
        </div>
      )}
    </div>
  );
};

const PurchaseOrderArticleCard = ({
  article,
  orderStatus,
}: PurchaseOrderArticleCardProps) => {
  const isCompleted = orderStatus === "COMPLETED";

  const quoteArticle = article.article_quote_order;
  const req = quoteArticle?.article_requisition_order;
  // Componente, parte y herramienta son entidades únicas: no llevan unidad.
  const hasUnit = !isUnitaryCategory(req?.batch?.category);
  const unitLabel = quoteArticle?.unit?.label ?? req?.unit?.label;
  const conditionName = quoteArticle?.condition?.name;
  const vendorName = quoteArticle?.vendor?.name;

  const quotedTotal =
    quoteArticle?.total != null
      ? Number(quoteArticle.total)
      : Number(quoteArticle?.quantity || 0) *
        Number(quoteArticle?.unit_price || 0);
  const amount = article.total != null ? Number(article.total) : quotedTotal;
  const totalDiffers =
    article.total != null &&
    Math.round(Number(article.total) * 100) !== Math.round(quotedTotal * 100);

  const isPma = Boolean(quoteArticle?.quoted_is_pma || req?.is_pma);
  const displayPartNumber =
    quoteArticle?.quoted_part_number || req?.article_part_number || "N/A";
  const requestedPartNumber =
    quoteArticle?.quoted_part_number &&
    req?.article_part_number &&
    quoteArticle.quoted_part_number !== req.article_part_number
      ? req.article_part_number
      : null;
  const oemReference = isPma
    ? req?.oem_part_number || requestedPartNumber
    : null;
  const altList = toAltPartNumbers(req?.article_alt_part_number);
  const pmaList = toAltPartNumbers(req?.article_pma_part_number);

  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60 overflow-hidden flex flex-col">
      {/* HEADER */}
      <div className="flex items-center justify-between gap-2 border-b border-border/50 bg-muted/25 px-2.5 py-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={cn(
              "shrink-0 text-xs px-1 py-px rounded border font-medium select-none",
              isPma
                ? "bg-blue-500/12 text-blue-700 border-blue-500/30 dark:bg-blue-400/15 dark:text-blue-300 dark:border-blue-400/30"
                : "bg-primary/10 text-primary border-primary/20",
            )}
          >
            {isPma ? "PMA" : "P/N"}
          </span>
          <span className="truncate text-xs font-medium text-foreground">
            {displayPartNumber}
          </span>
          <CopyPartNumberButton
            value={displayPartNumber !== "N/A" ? displayPartNumber : undefined}
          />
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <PurchaseLineTransitUpdates
            articleId={article.transit_article_id}
            count={article.transit_updates_count}
          />
          {req?.batch?.category && (
            <Badge
              variant="secondary"
              className="h-5 px-1.5 text-xs text-muted-foreground select-none shrink-0"
            >
              {req.batch.category}
            </Badge>
          )}
        </div>
      </div>

      {/* BODY */}
      <div className="px-2.5 py-2 space-y-1.5">
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
          <Field
            label="Descripción"
            value={req?.batch?.name ?? "Sin Descripción"}
            completed={isCompleted}
          />
          <Field
            label="P/N Alterno"
            value={altList.join(" / ") || undefined}
            completed={isCompleted}
            copyLabel="P/N alterno"
          />
          {isPma && oemReference && (
            <Field
              label="Reemplaza a OEM"
              value={oemReference}
              completed={isCompleted}
              copyLabel="P/N OEM"
            />
          )}
          {!isPma && requestedPartNumber && (
            <Field
              label="P/N solicitado"
              value={requestedPartNumber}
              completed={isCompleted}
              copyLabel="P/N solicitado"
            />
          )}
          {!isPma && pmaList.length > 0 && (
            <Field
              label="P/N PMA"
              value={pmaList.join(" / ")}
              completed={isCompleted}
              copyLabel="P/N PMA"
            />
          )}
          <Field
            label="Cantidad"
            value={quoteArticle?.quantity}
            completed={isCompleted}
          />
          <Field
            label="Unidad"
            value={hasUnit ? unitLabel : UNITARY_UNIT_LABEL}
            completed={isCompleted}
          />
          <Field
            label="P. Unitario"
            value={`$${Number(quoteArticle?.unit_price || 0).toFixed(2)}`}
            completed={isCompleted}
          />
          <Field
            label="Total"
            value={`$${amount.toFixed(2)}${totalDiffers ? ` (cotizado $${quotedTotal.toFixed(2)})` : ""}`}
            completed={isCompleted}
          />
          <Field label="Proveedor" value={vendorName} completed={isCompleted} />
          <Field
            label="Condición"
            value={conditionName}
            completed={isCompleted}
          />
          <Field
            label="Tracking Nacional"
            value={article.shipping_tracking}
            mono
            pending={!article.shipping_tracking}
            completed={isCompleted}
          />
          <Field
            label="Tracking Int'l"
            value={article.international_shipping_tracking}
            mono
            pending={!article.international_shipping_tracking}
            completed={isCompleted}
          />
        </div>
      </div>

      {/* JUSTIFICACIÓN (cotización) */}
      {quoteArticle?.justification && (
        <div className="border-t border-border/50 bg-muted/20 px-2.5 py-1">
          <span className="select-none text-xs leading-none text-muted-foreground">
            Justificación
          </span>
          <p className="mt-0.5 text-xs text-foreground/80 line-clamp-2">
            {quoteArticle.justification}
          </p>
        </div>
      )}

      {/* JUSTIFICACIÓN DE DIFERENCIA DE TOTAL (pago) */}
      {article.total_justification && (
        <div className="border-t border-amber-500/30 bg-amber-50/40 px-2.5 py-1 dark:bg-amber-900/10">
          <span className="select-none text-xs leading-none text-amber-700 dark:text-amber-400">
            Justificación de diferencia de total
          </span>
          <p className="mt-0.5 text-xs text-foreground/80 line-clamp-2">
            {article.total_justification}
          </p>
        </div>
      )}
    </div>
  );
};

export default PurchaseOrderArticleCard;
