"use client";

import { useState } from "react";
import { CheckCircle2, FileWarning, Loader2, PackageCheck } from "lucide-react";
import { useUpdateArticleStatus } from "@/actions/mantenimiento/almacen/inventario/articulos/actions";
import { ReceiveQuantityDialog } from "@/components/dialogs/mantenimiento/almacen/ReceiveQuantityDialog";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  blockingPendingRequirements,
  INCOMING_REASON_LABELS,
  isReadyForIncoming,
  needsReceivedQuantity,
  reasonAction,
} from "@/lib/incoming-readiness";
import { cn } from "@/lib/utils";
import type { TransitArticle } from "@/types/purchase";
import { PendingDocumentsDialog } from "./PendingDocumentsDialog";

const getPendingRequirements = blockingPendingRequirements;

export function TransitActionButton({ article }: { article: TransitArticle }) {
  const { updateArticleStatus } = useUpdateArticleStatus();
  const [docsDialogOpen, setDocsDialogOpen] = useState(false);
  const [quantityDialogOpen, setQuantityDialogOpen] = useState(false);

  const pending = updateArticleStatus.isPending;
  const status = article.status?.toUpperCase();
  const isTransit = status === "TRANSIT";

  const pendingDocs = getPendingRequirements(article);

  const moveToReception = async (received?: number) => {
    try {
      await updateArticleStatus.mutateAsync({
        id: article.id,
        status: "RECEPTION",
        // Solo viaja si llegó menos de lo esperado: igual al total es el pase normal.
        ...(received !== undefined && received < article.quantity
          ? { received_quantity: received }
          : {}),
      });
      setQuantityDialogOpen(false);
    } catch (error) {
      // Respaldo del servidor: si el backend reporta documentación pendiente
      // (datos locales desactualizados), abrimos el bloque de consignación.
      const pendingFromServer = (
        error as {
          response?: { data?: { pending_documents?: unknown[] } };
        }
      )?.response?.data?.pending_documents;

      if (pendingFromServer && pendingFromServer.length > 0) {
        setDocsDialogOpen(true);
      }
    }
  };

  // Una vez el artículo pasa a RECEPTION, la transición es unidireccional:
  // no queda ninguna acción disponible, solo un estado vacío deshabilitado.
  //
  // El pase a incoming NO aparece aquí a propósito: no es competencia de
  // compras moverlo, sino aportar lo que la inspección exige. Lo que sí se
  // muestra es que el artículo está retenido esperando justamente eso.
  if (!isTransit) {
    const blocked = !isReadyForIncoming(article.incoming_readiness);
    const reasons = article.incoming_readiness?.reasons ?? [];

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex">
              <Button
                variant="ghost"
                size="sm"
                disabled
                className={cn(
                  `
                  h-7 px-3 gap-1.5
                  text-xs
                  rounded-md
                  border
                  disabled:opacity-100
                `,
                  blocked
                    ? "border-red-300/60 bg-red-50/60 text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-400"
                    : "border-slate-200/60 bg-white/50 dark:border-slate-700/60 dark:bg-slate-800/40",
                )}
              >
                {blocked ? (
                  <>
                    <FileWarning className="size-3" />
                    Retenido
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3 text-emerald-500" />
                    Recepción
                  </>
                )}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs text-xs">
            {blocked ? (
              <>
                <p className="font-semibold">
                  Retenido en recepción por falta de información
                </p>
                <ul className="mt-1.5 space-y-1">
                  {reasons.map((reason) => (
                    <li key={reason} className="flex items-start gap-2">
                      <span
                        aria-hidden
                        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/65"
                      />
                      <div className="min-w-0">
                        <p className="font-medium wrap-anywhere">
                          {INCOMING_REASON_LABELS[reason] ?? reason}
                        </p>
                        <p className="text-muted-foreground wrap-anywhere">
                          {reasonAction(
                            reason,
                            "purchasing",
                            article.batch?.category,
                          )}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-muted-foreground">
                  Edítelo para completarlo. El pase a incoming lo hace almacén.
                </p>
              </>
            ) : (
              "Este artículo ya fue entregado a recepción"
            )}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  // Un consumible pide antes confirmar cuántas unidades llegaron; el resto
  // de artículos pasa directo.
  const proceedToReception = async () => {
    if (needsReceivedQuantity(article)) {
      setQuantityDialogOpen(true);
      return;
    }

    await moveToReception();
  };

  const handleAction = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (pending) return;

    // La documentación requerida debe estar consignada antes de recepcionar.
    if (pendingDocs.length > 0) {
      setDocsDialogOpen(true);
      return;
    }

    await proceedToReception();
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={handleAction}
        className="
          h-7 px-3 gap-1.5
          text-xs
          rounded-md
          border border-slate-200/60 dark:border-slate-700/60
          bg-white/50 dark:bg-slate-800/40
          hover:bg-slate-100 dark:hover:bg-slate-800
        "
      >
        {pending ? (
          <Loader2 className="size-3 animate-spin" />
        ) : (
          <>
            {pendingDocs.length > 0 ? (
              <FileWarning className="size-3 text-amber-500" />
            ) : (
              <PackageCheck className="size-3" />
            )}
            Recepción
          </>
        )}
      </Button>

      <PendingDocumentsDialog
        article={article}
        open={docsDialogOpen}
        onOpenChange={setDocsDialogOpen}
        onCompleted={proceedToReception}
      />

      {needsReceivedQuantity(article) && (
        <ReceiveQuantityDialog
          expected={article.quantity}
          unit={article.unit}
          articleLabel={article.part_number || article.batch?.name || ""}
          open={quantityDialogOpen}
          onOpenChange={setQuantityDialogOpen}
          pending={pending}
          onConfirm={moveToReception}
        />
      )}
    </>
  );
}
