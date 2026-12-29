"use client";

import { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  Drill,
  FileCheck2,
  History,
  Layers,
  Package,
  PaintBucket,
  Puzzle,
  Receipt,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Warehouse,
} from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import SecureFileViewer from "@/components/library/SecureFileViewer";
import { EmptyState } from "@/components/misc/EmptyState";
import {
  SegmentedTabs,
  SegmentedTabsContent,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetArticleStatusHistory } from "@/hooks/mantenimiento/almacen/articulos/useGetArticleStatusHistory";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { useResettingState } from "@/hooks/useResettingState";
import axiosInstance from "@/lib/axios";
import { fetchFileBlobUrl } from "@/lib/file-server";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { InventoryCapabilities } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { useAeronauticalArticleFicha } from "@/hooks/mantenimiento/almacen/inventario/useInventoryQueries";
import {
  AeronauticalFichaDocsTab,
  type SecureDocumentRequest,
} from "./ficha/AeronauticalFichaDocsTab";
import {
  AeronauticalFichaHistoryTab,
  AeronauticalFichaInvoicesTab,
  AeronauticalFichaQuarantineTab,
} from "./ficha/AeronauticalFichaExtrasTabs";
import { AeronauticalFichaHero } from "./ficha/AeronauticalFichaHero";
import { AeronauticalFichaSpecsTab } from "./ficha/AeronauticalFichaSpecsTab";
import { AeronauticalFichaWarehouseTab } from "./ficha/AeronauticalFichaWarehouseTab";

interface AeronauticalArticleFichaDialogProps {
  articleId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  capabilities: InventoryCapabilities;
}

const CATEGORY_LABEL: Record<string, string> = {
  COMPONENT: "Componente",
  PART: "Parte",
  CONSUMABLE: "Consumible",
  TOOL: "Herramienta",
};

const CATEGORY_ICON = {
  COMPONENT: Puzzle,
  PART: Layers,
  CONSUMABLE: PaintBucket,
  TOOL: Drill,
} as const;

type FichaTab =
  | "ficha"
  | "warehouse"
  | "docs"
  | "invoices"
  | "quarantine"
  | "history";

export function AeronauticalArticleFichaDialog({
  articleId,
  open,
  onOpenChange,
  capabilities,
}: AeronauticalArticleFichaDialogProps) {
  const { selectedCompany } = useCompanyStore();
  const timezone = useCompanyTimezone();
  const companySlug = selectedCompany?.slug;

  const [activeTab, setActiveTab] = useResettingState<FichaTab>("ficha", [
    articleId,
  ]);
  const [previewDoc, setPreviewDoc] = useState<SecureDocumentRequest | null>(
    null,
  );

  const { data, isLoading, isError, refetch } = useAeronauticalArticleFicha(
    articleId,
    companySlug,
    open,
  );

  const { data: statusHistory, isLoading: isLoadingHistory } =
    useGetArticleStatusHistory(
      articleId ?? "",
      companySlug,
      open && capabilities.canViewStatusHistory && Boolean(articleId),
    );

  const category = data?.category ?? data?.batch?.category ?? null;
  const DialogIcon =
    (category && CATEGORY_ICON[category as keyof typeof CATEGORY_ICON]) ||
    Package;

  const isAvailable =
    data?.status === "STORED" &&
    (category !== "CONSUMABLE" || Number(data?.consumable?.quantity ?? 0) > 0);

  const availableTabs = useMemo(() => {
    const list: { value: FichaTab; label: string; count?: number }[] = [
      { value: "ficha", label: "Ficha técnica" },
    ];
    if (capabilities.canViewWarehouseDetails) {
      list.push({ value: "warehouse", label: "Almacén" });
    }
    if (capabilities.canViewDocumentation) {
      const count =
        (data?.document_requirements?.length ?? 0) ||
        (data?.certificates?.length ?? 0);
      list.push({
        value: "docs",
        label: "Documentación",
        count: count > 0 ? count : undefined,
      });
    }
    if (capabilities.canViewPurchaseOrderInvoices) {
      const count = data?.purchase_order_invoices?.length ?? 0;
      list.push({
        value: "invoices",
        label: "Facturas",
        count: count > 0 ? count : undefined,
      });
    }
    if (capabilities.canViewQuarantineHistory) {
      const count = data?.quarantine_history?.length ?? 0;
      list.push({
        value: "quarantine",
        label: "Cuarentena",
        count: count > 0 ? count : undefined,
      });
    }
    if (capabilities.canViewStatusHistory) {
      list.push({ value: "history", label: "Historial" });
    }
    return list;
  }, [
    capabilities.canViewDocumentation,
    capabilities.canViewPurchaseOrderInvoices,
    capabilities.canViewQuarantineHistory,
    capabilities.canViewStatusHistory,
    capabilities.canViewWarehouseDetails,
    data?.certificates?.length,
    data?.document_requirements?.length,
    data?.purchase_order_invoices?.length,
    data?.quarantine_history?.length,
  ]);

  const fetchPreviewBlobUrl = useCallback(async () => {
    if (!previewDoc) throw new Error("Sin documento seleccionado");
    if (previewDoc.privateFilePath) {
      if (!companySlug) throw new Error("Empresa no seleccionada");
      return fetchFileBlobUrl(previewDoc.privateFilePath, companySlug, "file");
    }
    if (previewDoc.endpoint) {
      const response = await axiosInstance.get(previewDoc.endpoint, {
        responseType: "blob",
      });
      return URL.createObjectURL(response.data as Blob);
    }
    throw new Error("Origen de documento inválido");
  }, [companySlug, previewDoc]);

  const handleOpenChange = (next: boolean) => {
    if (!next) setPreviewDoc(null);
    onOpenChange(next);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <FormDialogContent
          lockOutside={Boolean(previewDoc)}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => {
            if (previewDoc) e.preventDefault();
          }}
          className="sm:max-w-4xl"
          icon={DialogIcon}
          title={
            data ? (
              <span className="flex flex-wrap items-center gap-2">
                <span className="tabular-nums">{data.part_number}</span>
                {category && (
                  <TagBadge tone="sky">
                    {CATEGORY_LABEL[category] ?? category}
                  </TagBadge>
                )}
              </span>
            ) : (
              "Ficha del artículo aeronáutico"
            )
          }
          description={
            data?.batch?.name ||
            data?.description ||
            "Consulte la ficha técnica y el estado actual del artículo."
          }
        >
          <div className="space-y-4">
            {isLoading || (!data && !isError) ? (
              <div className="space-y-4">
                <Skeleton className="h-36 w-full rounded-xl" />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Skeleton className="h-44 w-full rounded-xl" />
                  <Skeleton className="h-44 w-full rounded-xl" />
                </div>
              </div>
            ) : isError || !data ? (
              <EmptyState
                icon={AlertTriangle}
                tone="error"
                title="No se pudo cargar la ficha del artículo"
                description="Ocurrió un problema al consultar el detalle de este artículo."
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
                <AeronauticalFichaHero
                  data={data}
                  category={category}
                  isAvailable={isAvailable}
                  capabilities={capabilities}
                />

                {availableTabs.length > 1 ? (
                  <SegmentedTabs
                    value={activeTab}
                    onValueChange={(v) => setActiveTab(v as FichaTab)}
                  >
                    <SegmentedTabsList size="sm">
                      {availableTabs.map((tab) => {
                        const TabIcon =
                          tab.value === "ficha"
                            ? SlidersHorizontal
                            : tab.value === "warehouse"
                              ? Warehouse
                              : tab.value === "docs"
                                ? FileCheck2
                                : tab.value === "invoices"
                                  ? Receipt
                                  : tab.value === "quarantine"
                                    ? ShieldAlert
                                    : History;

                        return (
                          <SegmentedTabsTrigger
                            key={tab.value}
                            value={tab.value}
                          >
                            <TabIcon className="size-3.5 shrink-0" />
                            <span>{tab.label}</span>
                            {tab.count !== undefined && (
                              <span className="ml-0.5 rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold leading-none tabular-nums text-muted-foreground">
                                {tab.count}
                              </span>
                            )}
                          </SegmentedTabsTrigger>
                        );
                      })}
                    </SegmentedTabsList>

                    <SegmentedTabsContent value="ficha" className="mt-4">
                      <AeronauticalFichaSpecsTab
                        data={data}
                        category={category}
                        simpleOnly={capabilities.showSimpleAvailabilityOnly}
                      />
                    </SegmentedTabsContent>

                    {capabilities.canViewWarehouseDetails && (
                      <SegmentedTabsContent value="warehouse" className="mt-4">
                        <AeronauticalFichaWarehouseTab data={data} />
                      </SegmentedTabsContent>
                    )}

                    {capabilities.canViewDocumentation && (
                      <SegmentedTabsContent value="docs" className="mt-4">
                        <AeronauticalFichaDocsTab
                          data={data}
                          companySlug={companySlug}
                          onOpenSecureDocument={setPreviewDoc}
                        />
                      </SegmentedTabsContent>
                    )}

                    {capabilities.canViewPurchaseOrderInvoices && (
                      <SegmentedTabsContent value="invoices" className="mt-4">
                        <AeronauticalFichaInvoicesTab
                          data={data}
                          onOpenSecureDocument={setPreviewDoc}
                        />
                      </SegmentedTabsContent>
                    )}

                    {capabilities.canViewQuarantineHistory && (
                      <SegmentedTabsContent value="quarantine" className="mt-4">
                        <AeronauticalFichaQuarantineTab data={data} />
                      </SegmentedTabsContent>
                    )}

                    {capabilities.canViewStatusHistory && (
                      <SegmentedTabsContent value="history" className="mt-4">
                        <AeronauticalFichaHistoryTab
                          timeline={statusHistory?.timeline ?? []}
                          isLoading={isLoadingHistory}
                          timezone={timezone}
                        />
                      </SegmentedTabsContent>
                    )}
                  </SegmentedTabs>
                ) : (
                  <AeronauticalFichaSpecsTab
                    data={data}
                    category={category}
                    simpleOnly={capabilities.showSimpleAvailabilityOnly}
                  />
                )}
              </>
            )}
          </div>
        </FormDialogContent>
      </Dialog>

      {previewDoc && (
        <SecureFileViewer
          isOpen
          onClose={() => setPreviewDoc(null)}
          title={previewDoc.title}
          isImage={previewDoc.isImage}
          signature={previewDoc.signature}
          fetchBlobUrl={fetchPreviewBlobUrl}
        />
      )}
    </>
  );
}
