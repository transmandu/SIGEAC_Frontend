"use client";

import { ContentLayout } from "@/components/layout/ContentLayout";
import LoadingPage from "@/components/misc/LoadingPage";
import DetailLoadError from "@/components/misc/DetailLoadError";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGetPurchaseOrder } from "@/hooks/mantenimiento/compras/useGetPurchaseOrder";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CalendarDays, FileText, Ship, Truck, User } from "lucide-react";
import { useParams } from "next/navigation";
import Link from "next/link";
import PurchaseOrderActions from "./_components/PurchaseOrderActions";
import MetaItem from "./_components/MetaItem";
import InfoSection from "./_components/InfoSection";
import PurchaseOrderArticleCard from "./_components/PurchaseOrderArticleCard";
import PurchaseOrderGeneralArticleCard from "./_components/PurchaseOrderGeneralArticleCard";
import PurchaseOrderCostSummary from "./_components/PurchaseOrderCostSummary";
import {
  statusBadgeCls,
  statusLabel,
  formatPurchaseDate,
} from "./_components/utils/uiHelpers";
import { isAeronauticalPurchaseOrder } from "@/lib/purchases/purchase-order-scope";
import { PageHeader } from "@/components/layout/PageHeader";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";

const PurchaseOrderPage = () => {
  const timeZone = useCompanyTimezone();
  const { selectedCompany } = useCompanyStore();
  const { order_number } = useParams<{ order_number: string }>();

  const { data, isLoading, isPending, isError, refetch } = useGetPurchaseOrder(
    selectedCompany?.slug,
    order_number,
  );

  const articles = data?.article_purchase_order ?? [];
  const generalArticles = data?.general_article_purchase_order ?? [];

  if (!selectedCompany?.slug || isLoading || (isPending && !isError))
    return <LoadingPage />;

  if (isError || !data)
    return (
      <DetailLoadError
        title="Orden de Compra General"
        subject="La orden de compra"
        label={order_number}
        onRetry={() => refetch()}
      />
    );

  return (
    <ContentLayout title="Orden de Compra General">
      <div className="flex flex-col gap-6">
        {/* ── Breadcrumb ──────────────────────────────────────────────── */}
        <PageHeader currentLabel={order_number} />

        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-2 border-b border-border/60 pb-4">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            {/* Title block */}
            <div className="flex flex-col min-w-0 w-full">
              <div className="flex items-center gap-3 flex-wrap max-sm:justify-center">
                <h1 className="text-2xl md:text-3xl font-semibold tracking-tight min-w-0 wrap-break-word max-sm:w-full max-sm:text-center">
                  {order_number}
                </h1>

                <Badge className={statusBadgeCls(data?.status)}>
                  {statusLabel(data?.status)}
                </Badge>
              </div>

              <p className="text-sm text-muted-foreground max-sm:text-center">
                Orden de Compra General
                {data?.requisition_order?.order_number && (
                  <>
                    {" "}
                    derivada de{" "}
                    <Link
                      href={`/${selectedCompany?.slug}/compras/requisiciones_generales/${data.requisition_order.order_number}`}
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
                  <PurchaseOrderActions po={data} />
                </div>
              )}
            </div>

            {/* ACTIONS DESKTOP */}
            {data && (
              <div className="hidden md:flex items-center gap-1.5 shrink-0">
                <PurchaseOrderActions po={data} />
              </div>
            )}
          </div>
        </div>

        {/* ── Meta ────────────────────────────────────────────────────── */}
        <div className="mx-auto w-full max-w-4xl px-4 py-3 rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-x-4 sm:gap-x-6 md:gap-x-10 gap-y-3 md:gap-y-4 md:justify-items-center max-md:justify-items-start max-md:[&>:last-child:nth-child(odd)]:col-span-2 max-md:[&>:last-child:nth-child(odd)]:justify-self-center">
            <MetaItem
              label="Lugar de compra"
              value={data?.retailer?.name}
              icon={Truck}
            />

            <MetaItem label="Creado por" value={data?.created_by} icon={User} />

            <MetaItem
              label="Fecha de compra"
              value={formatPurchaseDate(data?.purchase_date, timeZone)}
              icon={CalendarDays}
            />

            {data?.shipping_agency?.name && (
              <MetaItem
                label="Agencia de envío"
                value={data.shipping_agency.name}
                icon={Ship}
              />
            )}
          </div>
        </div>

        {/* ── CONTEXTO DE LA ORDEN ───────────────────────────────────── */}
        <div className="w-full">
          {/* JUSTIFICACIÓN */}
          <InfoSection
            title="Justificación de la solicitud de origen"
            icon={FileText}
            content={data?.justification}
            emptyMessage="Sin justificación"
            compact
          />
        </div>

        {/* ── ARTÍCULOS ───────────────────────────────────────────── */}
        <div className="space-y-4">
          {/* HEADER */}
          <div className="flex items-end justify-between border-b border-border/60 pb-2 select-none">
            <div className="flex flex-col">
              <h2 className="text-xl font-semibold tracking-tight text-foreground/90">
                Artículos de la Orden
              </h2>
            </div>

            <div className="flex items-center gap-2 rounded-md border border-border/50 bg-muted/30 px-2.5 py-1 select-none">
              <span className="text-xs text-muted-foreground">Total</span>

              <span className="text-sm font-semibold tabular-nums">
                {articles.length + generalArticles.length}
              </span>
            </div>
          </div>

          {/* Grid de artículos: 2 por fila, scroll a partir de la 2da fila */}
          <ScrollArea
            className={
              articles.length + generalArticles.length > 2 ? "h-75" : ""
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pr-3">
              {/* ===================== BATCH ===================== */}
              {articles.map((article) => (
                <PurchaseOrderArticleCard
                  key={article.id}
                  article={article}
                  orderStatus={data?.status}
                />
              ))}

              {/* ===================== GENERAL ===================== */}
              {generalArticles.map((article) => (
                <PurchaseOrderGeneralArticleCard
                  key={article.id}
                  article={article}
                  orderStatus={data?.status}
                />
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* ── Desglose de costos + Total general ─────────────────── */}
        <PurchaseOrderCostSummary
          costs={{
            sub_total: data?.sub_total,
            tax: data?.tax,
            wire_fee: data?.wire_fee,
            handling_fee: data?.handling_fee,
            international_shipping: data?.international_shipping,
            shipping_fee: data?.shipping_fee,
            total: data?.total,
          }}
          paymentMethod={data?.payment_method}
          bankAccount={data?.bank_account}
          card={data?.bank_card}
          isAeronautical={isAeronauticalPurchaseOrder(data)}
        />
      </div>
    </ContentLayout>
  );
};

export default PurchaseOrderPage;
