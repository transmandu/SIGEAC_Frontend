"use client";

import {
  isUnitaryCategory,
  UNITARY_UNIT_LABEL,
} from "@/lib/purchases/requisition-measure";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Ban,
  CalendarDays,
  ChevronDown,
  FileText,
  Link2,
  MapPin,
  MessageSquare,
  Scale,
  Truck,
  User,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import CopyPartNumberButton from "@/components/misc/CopyPartNumberButton";
import QuoteDropdownActions from "@/components/dropdowns/mantenimiento/compras/QuoteDropdownActions";
import { cn, toAltPartNumbers } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { formatInstant } from "@/lib/date";
import type {
  ArticleQuoteOrder,
  GeneralArticleQuoteOrder,
  Quote,
} from "@/types/purchase/quote";

interface Props {
  quote: Quote | null;
  onClose: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente",
  APPROVED: "Aprobada",
  REJECTED: "Rechazada",
};

const statusLabel = (status?: string) =>
  STATUS_LABELS[status ?? ""] ?? status ?? "—";

const statusBadgeClass = (status?: string) => {
  const pending = status === "PENDING";
  const approved = status === "APPROVED";

  return cn(
    "select-none whitespace-nowrap rounded-md border h-6 px-2.5 text-xs font-medium",
    pending &&
      "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300",
    approved &&
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    !pending &&
      !approved &&
      "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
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

// ── Comparativa: solicitado vs cotizado ────────────────────────────────────
interface CompareRowProps {
  label: string;
  requested?: string | number | null;
  quoted?: string | number | null;
  changed: boolean;
}

const CompareRow = ({ label, requested, quoted, changed }: CompareRowProps) => (
  <div className="flex items-center justify-between gap-2 text-xs">
    <span className="shrink-0 text-muted-foreground">{label}</span>
    {changed ? (
      <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
        <span className="tabular-nums line-through opacity-60">
          {requested ?? "—"}
        </span>
        <ArrowRight className="size-2.5 shrink-0" />
        <span className="tabular-nums font-semibold">{quoted ?? "—"}</span>
      </div>
    ) : (
      <span className="tabular-nums font-medium text-foreground/80">
        {quoted ?? "—"}
      </span>
    )}
  </div>
);

// ── Artículo de batch (aeronáutico) ────────────────────────────────────────
const BatchArticleRow = ({ article }: { article: ArticleQuoteOrder }) => {
  const [expanded, setExpanded] = useState(false);
  const req = article.article_requisition_order;
  const isNotQuoted = !!article.is_not_quoted;
  const amount = article.quantity * Number(article.unit_price);

  const quantityChanged =
    req != null && Number(req.quantity) !== Number(article.quantity);
  // Componente, parte y herramienta son entidades únicas: no llevan unidad.
  const hasUnit = !isUnitaryCategory(req?.batch?.category);
  const unitChanged =
    hasUnit &&
    req?.unit?.label != null &&
    article.unit?.label != null &&
    req.unit.label !== article.unit.label;
  const hasComparison = req != null && (quantityChanged || unitChanged);

  return (
    <div className="rounded-md border border-border/60 bg-background/80 overflow-hidden">
      <div className="flex items-start justify-between gap-2 px-3 pt-3 pb-2.5">
        <div className="min-w-0 flex-1 space-y-1">
          {/* Protagonista 1: lote (batch.name) — línea propia */}
          <span className="block text-sm font-semibold leading-snug wrap-break-word">
            {req?.batch?.name ?? "Sin lote"}
          </span>

          {/* Badges de contexto del lote — línea propia, no comparte con el nombre */}
          {(req?.batch?.category || isNotQuoted) && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {req?.batch?.category && (
                <span className="select-none shrink-0 rounded bg-muted/60 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {req.batch.category}
                </span>
              )}
              {isNotQuoted && (
                <span className="select-none inline-flex items-center gap-1 rounded bg-red-500/10 px-1.5 py-0.5 text-xs font-semibold text-red-600 dark:text-red-400">
                  <Ban className="size-2.5" />
                  No cotizado
                </span>
              )}
            </div>
          )}

          {/* Protagonista 2: P/N — línea propia */}
          {(() => {
            const quotedPn =
              article.quoted_part_number ||
              req?.article_part_number ||
              article.proposal?.proposed_part_number;
            const isPma = Boolean(
              article.quoted_is_pma ||
                article.proposal?.is_pma ||
                req?.is_pma,
            );
            const oemPn = isPma
              ? (article.proposal?.oem_part_number ||
                  req?.oem_part_number ||
                  (article.quoted_part_number
                    ? req?.article_part_number
                    : null))
              : null;
            const altDisplay = toAltPartNumbers(
              req?.article_alt_part_number ??
                article.proposal?.proposed_alt_part_number,
            ).join(" / ");
            const pmaDisplay = toAltPartNumbers(
              req?.article_pma_part_number ??
                article.proposal?.proposed_pma_part_number,
            ).join(" / ");

            return (
              <>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="shrink-0 text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-medium select-none">
                    P/N
                  </span>
                  <span className="text-[13px] font-medium text-foreground/90 wrap-break-word">
                    {quotedPn ?? "N/A"}
                  </span>
                  {isPma && (
                    <span className="shrink-0 rounded border border-blue-500/25 bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 select-none dark:text-blue-300">
                      PMA
                    </span>
                  )}
                  <CopyPartNumberButton value={quotedPn} />
                </div>

                {isPma && oemPn && (
                  <div className="flex items-center gap-1.5 flex-wrap text-xs text-muted-foreground">
                    <span>OEM:</span>
                    <span className="text-foreground/80">{oemPn}</span>
                  </div>
                )}

                {altDisplay && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="shrink-0 text-xs px-1.5 py-0.5 rounded bg-slate-500/10 text-slate-600 dark:text-slate-300 border border-slate-500/20 font-medium select-none">
                      ALT
                    </span>
                    <span className="text-xs text-muted-foreground wrap-break-word">
                      {altDisplay}
                    </span>
                    <CopyPartNumberButton
                      value={altDisplay}
                      label="P/N alterno"
                    />
                  </div>
                )}

                {!isPma && pmaDisplay && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="shrink-0 text-xs px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-700 border border-blue-500/25 font-medium select-none dark:text-blue-300">
                      PMA
                    </span>
                    <span className="text-xs text-blue-700 dark:text-blue-300 wrap-break-word">
                      {pmaDisplay}
                    </span>
                    <CopyPartNumberButton
                      value={pmaDisplay}
                      label="P/N PMA"
                    />
                  </div>
                )}
              </>
            );
          })()}

          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <span>
              Proveedor:{" "}
              <span className="text-foreground/70">
                {article.vendor?.name ?? "—"}
              </span>
            </span>
            {article.condition?.name && (
              <span>
                Condición:{" "}
                <span className="text-foreground/70">
                  {article.condition.name}
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-0.5 shrink-0">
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
              {article.quantity}
            </span>
            {` ${hasUnit ? (article.unit?.label ?? "") : UNITARY_UNIT_LABEL}`}
          </span>
          <span className="text-muted-foreground">
            P/U{" "}
            <span className="font-medium tabular-nums text-foreground/80">
              {money(article.unit_price)}
            </span>
          </span>
        </div>

        {hasComparison && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-violet-600 dark:text-violet-400 hover:bg-violet-500/10 transition-colors"
          >
            <Scale className="size-3" />
            Ver comparativa
            <ChevronDown
              className={cn(
                "size-3 transition-transform",
                expanded && "rotate-180",
              )}
            />
          </button>
        )}
      </div>

      {expanded && hasComparison && (
        <div className="border-t border-amber-500/30 bg-amber-50/40 dark:bg-amber-900/10 px-3 py-2 space-y-1.5">
          <span className="block text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">
            Solicitado vs. cotizado
          </span>
          <CompareRow
            label="Cantidad"
            requested={req?.quantity}
            quoted={article.quantity}
            changed={quantityChanged}
          />
          {hasUnit && (
            <CompareRow
              label="Unidad"
              requested={req?.unit?.label}
              quoted={article.unit?.label}
              changed={unitChanged}
            />
          )}
        </div>
      )}
    </div>
  );
};

// ── Artículo general ────────────────────────────────────────────────────────
const GeneralArticleRow = ({
  article,
}: {
  article: GeneralArticleQuoteOrder;
}) => {
  const [expanded, setExpanded] = useState(false);
  const req = article.general_article_requisition_order;
  const isNotQuoted = !!article.is_not_quoted;
  const amount = article.quantity * Number(article.unit_price);

  const quantityChanged =
    req != null && Number(req.quantity) !== Number(article.quantity);
  const unitChanged =
    req?.unit?.label != null &&
    article.unit?.label != null &&
    req.unit.label !== article.unit.label;
  const hasComparison = req != null && (quantityChanged || unitChanged);

  return (
    <div className="rounded-md border border-border/60 bg-background/80 overflow-hidden">
      <div className="flex items-start justify-between gap-2 px-3 pt-3 pb-2.5">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-sm font-semibold leading-snug wrap-break-word">
              {req?.description ?? "N/A"}
            </span>
            {isNotQuoted && (
              <span className="select-none inline-flex items-center gap-1 rounded bg-red-500/10 px-1.5 py-0.5 text-xs font-semibold text-red-600 dark:text-red-400">
                <Ban className="size-2.5" />
                No cotizado
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            {req?.variant_type && (
              <span>
                Present. / Especif.:{" "}
                <span className="text-foreground/70">{req.variant_type}</span>
              </span>
            )}
            <span>
              Lugar de compra:{" "}
              <span className="text-foreground/70">
                {article.retailer?.name ?? "—"}
              </span>
            </span>
            {article.brand_model && (
              <span>
                Marca:{" "}
                <span className="text-foreground/70">
                  {article.brand_model}
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-0.5 shrink-0">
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
              {article.quantity}
            </span>{" "}
            {article.unit?.label ?? ""}
          </span>
          <span className="text-muted-foreground">
            P/U{" "}
            <span className="font-medium tabular-nums text-foreground/80">
              {money(article.unit_price)}
            </span>
          </span>
        </div>

        {hasComparison && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-violet-600 dark:text-violet-400 hover:bg-violet-500/10 transition-colors"
          >
            <Scale className="size-3" />
            Ver comparativa
            <ChevronDown
              className={cn(
                "size-3 transition-transform",
                expanded && "rotate-180",
              )}
            />
          </button>
        )}
      </div>

      {expanded && hasComparison && (
        <div className="border-t border-amber-500/30 bg-amber-50/40 dark:bg-amber-900/10 px-3 py-2 space-y-1.5">
          <span className="block text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">
            Solicitado vs. cotizado
          </span>
          <CompareRow
            label="Cantidad"
            requested={req?.quantity}
            quoted={article.quantity}
            changed={quantityChanged}
          />
          <CompareRow
            label="Unidad"
            requested={req?.unit?.label}
            quoted={article.unit?.label}
            changed={unitChanged}
          />
        </div>
      )}
    </div>
  );
};

export default function QuotePreviewPanel({ quote, onClose }: Props) {
  const { selectedCompany } = useCompanyStore();
  const timeZone = useCompanyTimezone();

  if (!quote) return null;

  const articles = quote.article_quote_order ?? [];
  const generalArticles = quote.general_article_quote_order ?? [];
  const totalArticles = articles.length + generalArticles.length;
  const hasArticles = totalArticles > 0;

  const vendorNames = Array.from(
    new Set(
      [quote.vendor?.name, ...articles.map((a) => a.vendor?.name)].filter(
        (name): name is string => !!name,
      ),
    ),
  );
  const retailerNames = Array.from(
    new Set(
      [
        quote.retailer?.name,
        ...generalArticles.map((a) => a.retailer?.name),
      ].filter((name): name is string => !!name),
    ),
  );
  const placeLabel =
    vendorNames.length > 0 ? vendorNames.join(", ") : retailerNames.join(", ");

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-2 border-b px-4 py-3">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="min-w-0 truncate text-sm font-semibold"
              title={quote.quote_number ?? undefined}
            >
              {quote.quote_number}
            </span>
            <Badge className={cn(statusBadgeClass(quote.status), "shrink-0")}>
              {statusLabel(quote.status)}
            </Badge>
            {quote.parent_quote_order && (
              <span className="inline-flex h-6 shrink-0 select-none items-center rounded-md border border-violet-500/40 bg-violet-500/10 px-2.5 text-xs font-medium text-violet-700 dark:text-violet-300">
                Complementaria
              </span>
            )}
          </div>
          <span className="text-xs text-muted-foreground">
            Resumen de la cotización y sus artículos.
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

      {quote.parent_quote_order && (
        <div className="flex items-center gap-2 border-b border-violet-500/20 bg-violet-500/5 px-4 py-2">
          <Link2 className="size-3.5 shrink-0 text-violet-600 dark:text-violet-400" />
          <span className="text-xs text-violet-700 dark:text-violet-300">
            Complementaria de{" "}
            <Link
              href={`/${selectedCompany?.slug}/compras/cotizaciones_generales/${quote.parent_quote_order.quote_number}`}
              className="font-semibold underline underline-offset-2 decoration-1 hover:text-violet-900 dark:hover:text-violet-100 transition-colors"
            >
              {quote.parent_quote_order.quote_number}
            </Link>
          </span>
        </div>
      )}

      <div className="flex justify-center px-4 pt-3 empty:hidden">
        <QuoteDropdownActions quote={quote} variant="bar" />
      </div>

      <div className="flex flex-col gap-5 overflow-y-auto px-4 py-4">
        {/* ── Resumen ─────────────────────────────────────── */}
        <div className="rounded-md border border-border/50 bg-muted/20 px-3 py-3">
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <MetaItem
              label={vendorNames.length > 0 ? "Proveedor" : "Lugar de compra"}
              value={placeLabel || undefined}
              icon={Truck}
            />
            <MetaItem label="Creado por" value={quote.created_by} icon={User} />
            <MetaItem
              label="Fecha de cotización"
              value={formatInstant(quote.quote_date, timeZone, "short", "—")}
              icon={CalendarDays}
            />
            <MetaItem
              label="Requisición origen"
              value={quote.requisition_order?.order_number}
              icon={MapPin}
            />
          </div>
        </div>

        {/* ── Justificación de la complementaria ───────────── */}
        {quote.parent_quote_order && quote.complementary_justification && (
          <div className="rounded-md border border-violet-500/30 bg-violet-500/5 p-3">
            <div className="flex items-center gap-2 mb-2 select-none">
              <Link2 className="size-3.5 text-violet-600 dark:text-violet-400" />
              <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                JUSTIFICACIÓN DEL COMPLEMENTO
              </span>
            </div>
            <p className="text-sm text-foreground/80 whitespace-pre-wrap">
              {quote.complementary_justification}
            </p>
          </div>
        )}

        {/* ── Observación ─────────────────────────────────── */}
        {quote.observation && (
          <div className="rounded-md border border-border/60 bg-linear-to-b from-muted/30 to-muted/10 p-3">
            <div className="flex items-center gap-2 mb-2 select-none">
              <MessageSquare className="size-3.5 text-muted-foreground/60" />
              <span className="text-xs font-semibold text-muted-foreground">
                Observación
              </span>
            </div>
            <p className="text-sm text-foreground/80 whitespace-pre-wrap">
              {quote.observation}
            </p>
          </div>
        )}

        {/* ── Artículos ────────────────────────────────────── */}
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b border-border/60 pb-2 select-none">
            <span className="text-xs font-semibold text-foreground/90">
              ARTÍCULOS COTIZADOS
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
              <BatchArticleRow key={article.id} article={article} />
            ))}

            {generalArticles.map((article) => (
              <GeneralArticleRow key={article.id} article={article} />
            ))}

            {!hasArticles && (
              <p className="text-sm text-muted-foreground italic text-center px-2 py-3">
                Esta cotización no posee artículos asociados.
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
            {money(quote.total)}
          </span>
        </div>
      </div>
    </div>
  );
}
