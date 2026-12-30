"use client";

import { ContentLayout } from "@/components/layout/ContentLayout";
import LoadingPage from "@/components/misc/LoadingPage";
import DetailLoadError from "@/components/misc/DetailLoadError";
import { Badge } from "@/components/ui/badge";
import { useGetQuoteByQuoteNumber } from "@/hooks/mantenimiento/compras/useGetQuoteByQuoteNumber";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  CalendarDays,
  FileText,
  MessageSquare,
  Truck,
  User,
} from "lucide-react";
import { useParams } from "next/navigation";
import Link from "next/link";
import QuoteActions from "./_components/QuoteActions";
import MetaItem from "./_components/MetaItem";
import InfoSection from "./_components/InfoSection";
import QuoteArticleCard from "./_components/QuoteArticleCard";
import QuoteGeneralArticleCard from "./_components/QuoteGeneralArticleCard";
import { SubstitutionFlowItem } from "@/app/[company]/compras/_components/SubstitutionFlowItem";
import QuoteOutOfScope from "./_components/QuoteOutOfScope";
import {
  statusBadgeCls,
  statusLabel,
  formatQuoteDate,
} from "./_components/utils/uiHelpers";
import { isAeronauticalQuoteScope } from "@/lib/purchases/quote-scope";
import { PageHeader } from "@/components/layout/PageHeader";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";

const QuotePage = () => {
  const timeZone = useCompanyTimezone();
  const { selectedCompany } = useCompanyStore();
  const { quote_number } = useParams<{ quote_number: string }>();

  const { data, isLoading, isPending, isError, refetch } =
    useGetQuoteByQuoteNumber(selectedCompany?.slug ?? null, quote_number);

  const articles = data?.article_quote_order ?? [];
  const generalArticles = data?.general_article_quote_order ?? [];

  const isOutOfScope = !!data && !isAeronauticalQuoteScope(data);

  const vendorNames = Array.from(
    new Set(
      [data?.vendor?.name, ...articles.map((a) => a.vendor?.name)].filter(
        (name): name is string => !!name,
      ),
    ),
  );

  if (!selectedCompany?.slug || isLoading || (isPending && !isError))
    return <LoadingPage />;

  if (isError || !data)
    return (
      <DetailLoadError
        title="Cotización"
        subject="La cotización"
        label={quote_number}
        onRetry={() => refetch()}
      />
    );

  if (isOutOfScope) return <QuoteOutOfScope />;

  return (
    <ContentLayout title="Cotización">
      <div className="flex flex-col gap-6">
        {/* ── Breadcrumb ──────────────────────────────────────────────── */}
        <PageHeader currentLabel={quote_number} />

        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-2 border-b border-border/60 pb-4">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            {/* Title block */}
            <div className="flex flex-col min-w-0 w-full">
              <div className="flex items-center gap-3 flex-wrap max-sm:justify-center">
                <h1 className="text-2xl md:text-3xl font-semibold tracking-tight min-w-0 wrap-break-word max-sm:w-full max-sm:text-center">
                  {quote_number}
                </h1>

                <Badge className={statusBadgeCls(data?.status)}>
                  {statusLabel(data?.status)}
                </Badge>
              </div>

              <p className="text-sm text-muted-foreground max-sm:text-center">
                Cotización de Compra
                {data?.requisition_order?.order_number && (
                  <>
                    {" "}
                    derivada de{" "}
                    <Link
                      href={`/${selectedCompany?.slug}/compras/requisiciones/${data.requisition_order.order_number}`}
                      className="hover:text-foreground hover:underline underline-offset-4 decoration-1 transition-colors"
                    >
                      {data.requisition_order.order_number}
                    </Link>
                  </>
                )}
              </p>

              {/* ACTIONS MOBILE */}
              {data && (
                <div className="flex md:hidden justify-center mt-3">
                  <QuoteActions quote={data} onSuccessUpdate={refetch} />
                </div>
              )}
            </div>

            {/* ACTIONS DESKTOP */}
            {data && (
              <div className="hidden md:flex items-center gap-1.5 shrink-0">
                <QuoteActions quote={data} onSuccessUpdate={refetch} />
              </div>
            )}
          </div>
        </div>

        {/* ── Meta ────────────────────────────────────────────────────── */}
        <div className="mx-auto w-full max-w-4xl px-4 py-3 rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-x-4 sm:gap-x-6 md:gap-x-10 gap-y-3 md:gap-y-4 md:justify-items-center max-md:justify-items-start max-md:[&>:last-child:nth-child(odd)]:col-span-2 max-md:[&>:last-child:nth-child(odd)]:justify-self-center">
            {vendorNames.length > 0 && (
              <MetaItem
                label={vendorNames.length > 1 ? "Proveedores" : "Proveedor"}
                value={vendorNames.join(", ")}
                icon={Truck}
                wrap={vendorNames.length > 1}
              />
            )}

            <MetaItem label="Creado por" value={data?.created_by} icon={User} />

            <MetaItem
              label="Fecha de cotización"
              value={formatQuoteDate(data?.quote_date, timeZone)}
              icon={CalendarDays}
            />
          </div>
        </div>

        {/* ── CONTEXTO DE LA COTIZACIÓN ───────────────────────────── */}
        <div className="w-full space-y-6">
          {/* GRID PRINCIPAL */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* JUSTIFICACIÓN */}
            <InfoSection
              title="Justificación de la solicitud de origen"
              icon={FileText}
              content={data?.requisition_order?.justification}
              emptyMessage="Sin justificación"
            />

            {/* OBSERVACIÓN */}
            <InfoSection
              title="Observación de la cotización"
              icon={MessageSquare}
              content={data?.observation}
              emptyMessage="Sin observaciones"
            />
          </div>
        </div>

        {/* ── ARTÍCULOS ───────────────────────────────────────────── */}
        <div className="space-y-4">
          {/* HEADER */}
          <div className="flex items-end justify-between border-b border-border/60 pb-2 select-none">
            <div className="flex flex-col">
              <h2 className="text-xl font-semibold tracking-tight text-foreground/90">
                Artículos Cotizados
              </h2>
            </div>

            <div className="flex items-center gap-2 rounded-md border border-border/50 bg-muted/30 px-2.5 py-1 select-none">
              <span className="text-xs text-muted-foreground">Total</span>

              <span className="text-sm font-semibold tabular-nums">
                {articles.length + generalArticles.length}
              </span>
            </div>
          </div>

          {/* ===================== BATCH ===================== */}
          {(() => {
            const notQuotedAero = data?.not_quoted_articles ?? [];
            const notQuotedById = new Map(
              notQuotedAero
                .filter((orig) => orig.article_requisition_order?.id)
                .map((orig) => [
                  Number(orig.article_requisition_order!.id),
                  orig,
                ]),
            );
            const substitutedIds = new Set<number>();

            for (const item of articles) {
              const repId =
                item.proposal?.replaces_article_requisition_id ??
                item.article_requisition_order?.replaced_article_requisition_id;
              if (repId) substitutedIds.add(Number(repId));
            }

            return (
              <div className="space-y-2">
                {articles.map((article) => {
                  const repId =
                    article.proposal?.replaces_article_requisition_id ??
                    article.article_requisition_order
                      ?.replaced_article_requisition_id;
                  const replacedArticle = repId
                    ? (notQuotedById.get(Number(repId)) ?? null)
                    : null;
                  const origReq = replacedArticle?.article_requisition_order;

                  if (origReq) {
                    return (
                      <SubstitutionFlowItem
                        key={article.id}
                        title={origReq.batch?.name ?? "Sin lote"}
                        category={origReq.batch?.category}
                        partNumber={origReq.article_part_number}
                        altPartNumber={origReq.article_alt_part_number}
                        pmaPartNumber={origReq.article_pma_part_number}
                        quantity={origReq.quantity}
                        unitLabel={origReq.unit?.label}
                        priority={origReq.priority}
                      >
                        <QuoteArticleCard
                          article={article}
                          replacedLabel={origReq.article_part_number}
                          className="mx-0"
                        />
                      </SubstitutionFlowItem>
                    );
                  }

                  return (
                    <QuoteArticleCard key={article.id} article={article} />
                  );
                })}

                {notQuotedAero
                  .filter((orig) => {
                    const origReqId = orig.article_requisition_order?.id;
                    return !origReqId || !substitutedIds.has(Number(origReqId));
                  })
                  .map((orig) => (
                    <QuoteArticleCard key={orig.id} article={orig} />
                  ))}
              </div>
            );
          })()}

          {/* ===================== GENERAL ===================== */}
          {(() => {
            const notQuotedGen = data?.not_quoted_general_articles ?? [];
            if (generalArticles.length === 0 && notQuotedGen.length === 0) {
              return null;
            }
            const notQuotedById = new Map(
              notQuotedGen
                .filter((orig) => orig.general_article_requisition_order?.id)
                .map((orig) => [
                  Number(orig.general_article_requisition_order!.id),
                  orig,
                ]),
            );
            const substitutedIds = new Set<number>();

            for (const item of generalArticles) {
              const repId =
                item.proposal?.replaces_article_requisition_id ??
                item.general_article_requisition_order
                  ?.replaced_article_requisition_id;
              if (repId) substitutedIds.add(Number(repId));
            }

            return (
              <div className="space-y-2 mt-4">
                {generalArticles.map((article) => {
                  const repId =
                    article.proposal?.replaces_article_requisition_id ??
                    article.general_article_requisition_order
                      ?.replaced_article_requisition_id;
                  const replacedArticle = repId
                    ? (notQuotedById.get(Number(repId)) ?? null)
                    : null;
                  const origReq =
                    replacedArticle?.general_article_requisition_order;

                  if (origReq) {
                    return (
                      <SubstitutionFlowItem
                        key={article.id}
                        title={origReq.description}
                        category="General / Ferreteria"
                        variant={origReq.variant_type}
                        quantity={origReq.quantity}
                        unitLabel={origReq.unit?.label}
                        priority={origReq.priority}
                      >
                        <QuoteGeneralArticleCard
                          article={article}
                          replacedLabel={origReq.description}
                          className="mx-0"
                        />
                      </SubstitutionFlowItem>
                    );
                  }

                  return (
                    <QuoteGeneralArticleCard
                      key={article.id}
                      article={article}
                    />
                  );
                })}

                {notQuotedGen
                  .filter((orig) => {
                    const origReqId =
                      orig.general_article_requisition_order?.id;
                    return !origReqId || !substitutedIds.has(Number(origReqId));
                  })
                  .map((orig) => (
                    <QuoteGeneralArticleCard key={orig.id} article={orig} />
                  ))}
              </div>
            );
          })()}

          {/* ── Total general ──────────────────────────────────────── */}
          <div className="flex justify-end pt-2 border-t border-border/60">
            <div className="flex items-center justify-between gap-6 rounded-md bg-muted/10 px-4 py-2 border border-border/40 min-w-50">
              <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                Total general
              </span>

              <span className="font-mono text-xl font-semibold tabular-nums leading-none">
                ${Number(data?.total).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </ContentLayout>
  );
};

export default QuotePage;
