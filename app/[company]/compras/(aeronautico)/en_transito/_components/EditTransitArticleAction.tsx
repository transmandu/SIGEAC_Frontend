"use client";

import { useState } from "react";
import { FilePen } from "lucide-react";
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
  reasonAction,
} from "@/lib/incoming-readiness";
import { cn } from "@/lib/utils";
import type { TransitArticle } from "@/types/purchase";
import { EditTransitArticleDialog } from "./EditTransitArticleDialog";

const getPendingRequirements = blockingPendingRequirements;

export function EditTransitArticleAction({
  article,
}: {
  article: TransitArticle;
}) {
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const pendingCount = getPendingRequirements(article).length;

  const status = article.status?.toUpperCase();
  const readiness = article.incoming_readiness;
  const blockingReasons = readiness?.reasons ?? [];

  // Un artículo en RECEPCIÓN retenido sigue siendo editable: nació de recepción
  // administrativa sin orden ni documentos, y es compras quien debe aportarlos
  // para que almacén pueda inspeccionarlo. Lo que compras ya no hace desde aquí
  // es moverlo de estado.
  const isBlocked = status === "RECEPTION" && !isReadyForIncoming(readiness);
  const isEditable = status === "TRANSIT" || isBlocked;

  const needsAttention = isBlocked || pendingCount > 0;
  const badgeCount = isBlocked ? blockingReasons.length : pendingCount;

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex">
              <Button
                variant="ghost"
                size="icon"
                disabled={!isEditable}
                onClick={(e) => {
                  e.stopPropagation();
                  setEditDialogOpen(true);
                }}
                className={cn(
                  "relative h-7 w-7 max-md:size-8 disabled:opacity-40",
                  isEditable && needsAttention
                    ? isBlocked
                      ? "text-red-500"
                      : "text-amber-500"
                    : "text-muted-foreground",
                )}
              >
                <FilePen className="size-3.5" />
                {isEditable && badgeCount > 0 && (
                  <span
                    className={cn(
                      "absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full text-[10px] font-semibold text-white",
                      isBlocked ? "bg-red-500" : "bg-amber-500",
                    )}
                  >
                    {badgeCount}
                  </span>
                )}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs text-xs">
            {isBlocked ? (
              <>
                <p className="font-semibold">
                  Almacén no puede inspeccionar este artículo
                </p>
                <ul className="mt-1.5 space-y-1">
                  {blockingReasons.map((reason) => (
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
                <p className="mt-2 font-medium">Presione para editarlo.</p>
              </>
            ) : !isEditable ? (
              "Este artículo ya fue entregado a recepción"
            ) : pendingCount > 0 ? (
              `Editar artículo (${pendingCount} documento${pendingCount === 1 ? "" : "s"} pendiente${pendingCount === 1 ? "" : "s"})`
            ) : (
              "Editar información del artículo"
            )}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {editDialogOpen && (
        <EditTransitArticleDialog
          articleId={article.id}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
        />
      )}
    </>
  );
}
