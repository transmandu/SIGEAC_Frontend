"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Eye, ShoppingBag, X } from "lucide-react";

import SecureFileViewer from "@/components/library/SecureFileViewer";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import {
  resolvePreviewRowMark,
  useLastPreviewMark,
  type PreviewRowMark,
} from "@/components/side-panels/preview-row-mark";
import { Button } from "@/components/ui/button";
import { useResettingState } from "@/hooks/useResettingState";
import { fetchFileBlobUrl } from "@/lib/file-server";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { InventoryCapabilities } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { AeronauticalArticleFichaDialog } from "./AeronauticalArticleFichaDialog";
import { GeneralArticleFichaDialog } from "./GeneralArticleFichaDialog";
import { GeneralIndividualsDialog } from "./GeneralIndividualsDialog";
import { AeronauticalTrailBody } from "./trail/AeronauticalTrailBody";
import { GeneralTrailBody } from "./trail/GeneralTrailBody";
import type { InvoicePreviewTarget } from "./trail/trail-shared";

export type PurchaseTrailTarget =
  | { kind: "aeronautical"; id: number; title: string }
  | { kind: "general"; id: number; title: string }
  | null;

interface PurchaseTrailContextValue {
  target: PurchaseTrailTarget;
  toggleTarget: (next: NonNullable<PurchaseTrailTarget>) => void;
  closeTrail: () => void;
  getRowMark: (
    kind: "aeronautical" | "general",
    id: number,
  ) => PreviewRowMark | undefined;
}

const PurchaseTrailContext = createContext<PurchaseTrailContextValue | null>(
  null,
);

export function usePurchaseTrail() {
  return useContext(PurchaseTrailContext);
}

interface PurchaseTrailSplitViewProps {
  capabilities: InventoryCapabilities;
  children: ReactNode;
}

/**
 * SplitView de trazabilidad de compras para `general/inventario_articulos`.
 *
 * Envuelve `<ContentLayout>` (idéntico a `RequisitionSplitView`,
 * `QuoteSplitView` y `PurchaseOrderSplitView` de Compras) para que la página
 * completa se desplace suavemente con `lg:mr-105`, el panel entre desde la
 * derecha a altura completa (`inset-y-0 right-0 z-45 lg:z-30 lg:w-105`) y las
 * filas conserven las marcas `active` / `recent` / `fading` al cerrar.
 */
export function PurchaseTrailSplitView({
  capabilities,
  children,
}: PurchaseTrailSplitViewProps) {
  const { selectedCompany, selectedStation } = useCompanyStore();
  const companySlug = selectedCompany?.slug;

  const [target, setTarget] = useResettingState<PurchaseTrailTarget>(null, [
    companySlug,
    selectedStation,
  ]);
  const [previousArticle, setPreviousArticle] = useResettingState<{
    id: number;
    title: string;
  } | null>(null, [companySlug, selectedStation]);
  const [invoicePreview, setInvoicePreview] =
    useState<InvoicePreviewTarget | null>(null);
  const [quickFicha, setQuickFicha] = useState<{
    open: boolean;
    kind: "aeronautical" | "general";
    id: number | null;
    title: string;
  }>({ open: false, kind: "aeronautical", id: null, title: "" });
  const [quickIndividuals, setQuickIndividuals] = useState<{
    open: boolean;
    id: number | null;
    title: string;
  }>({ open: false, id: null, title: "" });

  const { last, markOpened } = useLastPreviewMark(target !== null);

  const closeTrail = useCallback(() => {
    setPreviousArticle(null);
    setTarget(null);
  }, [setPreviousArticle, setTarget]);

  const toggleTarget = useCallback(
    (next: NonNullable<PurchaseTrailTarget>) => {
      markOpened(next.id);
      setPreviousArticle(null);
      setTarget((prev) =>
        prev?.kind === next.kind && prev.id === next.id ? null : next,
      );
    },
    [markOpened, setPreviousArticle, setTarget],
  );

  const getRowMark = useCallback(
    (kind: "aeronautical" | "general", id: number) => {
      const openId = target?.kind === kind ? target.id : null;
      return resolvePreviewRowMark(id, openId, last);
    },
    [target, last],
  );

  const fetchInvoiceBlobUrl = useCallback(async () => {
    if (!invoicePreview || !companySlug) {
      throw new Error("Sin factura seleccionada");
    }
    return fetchFileBlobUrl(invoicePreview.filePath, companySlug, "file");
  }, [invoicePreview, companySlug]);

  useEffect(() => {
    if (!target || invoicePreview || quickFicha.open || quickIndividuals.open) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key !== "Escape" ||
        e.defaultPrevented ||
        document.querySelector(
          '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]',
        )
      ) {
        return;
      }
      closeTrail();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [target, invoicePreview, quickFicha.open, quickIndividuals.open, closeTrail]);

  const contextValue = useMemo<PurchaseTrailContextValue>(
    () => ({ target, toggleTarget, closeTrail, getRowMark }),
    [target, toggleTarget, closeTrail, getRowMark],
  );

  return (
    <PurchaseTrailContext.Provider value={contextValue}>
      <div
        className={cn(
          "transition-[margin-right] duration-300 ease-in-out",
          target && "lg:mr-105",
        )}
      >
        {children}
      </div>

      {/* En escritorio queda junto a la página completa, bajo los botones
          flotantes (z-30); por debajo de lg ocupa toda la pantalla, igual que
          los paneles laterales de Compras, y se cierra con la X o Escape. */}
      {target && (
        <aside
          aria-label="Trazabilidad de compras del artículo"
          className="fixed inset-y-0 right-0 z-45 flex w-full flex-col border-l bg-background shadow-[0_0_40px_rgba(0,0,0,0.12)] animate-in slide-in-from-right duration-300 ease-in-out lg:z-30 lg:w-105 dark:shadow-[0_0_40px_rgba(0,0,0,0.45)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-linear-to-b from-slate-50 to-background px-4 py-3 max-sm:pt-[max(0.75rem,env(safe-area-inset-top))] dark:from-slate-900/40">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <ShoppingBag className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground tabular-nums">
                  {target.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  Trazabilidad de compras
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <ActionTriggerButton
                type="button"
                size="sm"
                onClick={() =>
                  setQuickFicha({
                    open: true,
                    kind: target.kind,
                    id: target.id,
                    title: target.title,
                  })
                }
                className="h-8 px-2.5 text-xs"
              >
                <Eye className="size-3.5" />
                <span>Ver ficha</span>
              </ActionTriggerButton>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Cerrar panel de trazabilidad"
                onClick={closeTrail}
                className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain max-sm:pb-[env(safe-area-inset-bottom)]">
            {target.kind === "aeronautical" ? (
              <AeronauticalTrailBody
                key={target.id}
                articleId={target.id}
                onOpenInvoice={setInvoicePreview}
                previousArticle={previousArticle}
                onGoBack={
                  previousArticle
                    ? () => {
                        const prev = previousArticle;
                        setPreviousArticle(null);
                        markOpened(prev.id);
                        setTarget({
                          kind: "aeronautical",
                          id: prev.id,
                          title: prev.title,
                        });
                      }
                    : undefined
                }
                onSelectArticle={(sib) => {
                  setPreviousArticle({
                    id: target.id,
                    title: target.title,
                  });
                  markOpened(sib.id);
                  setTarget({
                    kind: "aeronautical",
                    id: sib.id,
                    title: sib.title,
                  });
                }}
              />
            ) : (
              <GeneralTrailBody
                key={target.id}
                articleId={target.id}
                onOpenInvoice={setInvoicePreview}
              />
            )}
          </div>
        </aside>
      )}

      <AeronauticalArticleFichaDialog
        articleId={quickFicha.kind === "aeronautical" ? quickFicha.id : null}
        open={quickFicha.open && quickFicha.kind === "aeronautical"}
        onOpenChange={(open) => setQuickFicha((prev) => ({ ...prev, open }))}
        capabilities={capabilities}
      />

      <GeneralArticleFichaDialog
        articleId={quickFicha.kind === "general" ? quickFicha.id : null}
        open={quickFicha.open && quickFicha.kind === "general"}
        onOpenChange={(open) => setQuickFicha((prev) => ({ ...prev, open }))}
        onViewIndividuals={(id) => {
          setQuickFicha((prev) => ({ ...prev, open: false }));
          setQuickIndividuals({
            open: true,
            id,
            title: quickFicha.title || "Unidades identificadas",
          });
        }}
      />

      <GeneralIndividualsDialog
        articleId={quickIndividuals.id}
        articleTitle={quickIndividuals.title}
        open={quickIndividuals.open}
        onOpenChange={(open) =>
          setQuickIndividuals((prev) => ({ ...prev, open }))
        }
      />

      {invoicePreview && (
        <SecureFileViewer
          isOpen
          onClose={() => setInvoicePreview(null)}
          title={invoicePreview.title}
          isImage={invoicePreview.isImage}
          signature={invoicePreview.signature}
          fetchBlobUrl={fetchInvoiceBlobUrl}
        />
      )}
    </PurchaseTrailContext.Provider>
  );
}
