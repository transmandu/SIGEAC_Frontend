"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ImageIcon, Plane } from "lucide-react";
import ArticleJourney from "@/components/misc/ArticleJourney";
import CopyPartNumberButton from "@/components/misc/CopyPartNumberButton";
import { Badge } from "@/components/ui/badge";
import {
  isUnitaryCategory,
  UNITARY_UNIT_LABEL,
} from "@/lib/purchases/requisition-measure";
import { cn } from "@/lib/utils";
import {
  ArticleDocumentsPopover,
  ArticleTransitButton,
} from "./ArticleHeaderActions";
import { ArticleStatusBadge } from "./ArticleStatusBadge";
import { DestinationBlock, type DestinationEntry } from "./DestinationBlock";
import { PRIORITY_BADGE_META, toImageSrc } from "./requisition-detail.meta";

export const AeronauticalArticleCard = ({
  article,
  batchName,
  batchCategory,
  onImageClick,
  requisitionStatus,
  requisitionId,
  showJourney = true,
  hasReceptionAccess,
  replacedLabel,
  isSubstituted,
}: {
  article: any;
  batchName?: string;
  batchCategory?: string;
  onImageClick: (image: string) => void;
  requisitionStatus?: string;
  requisitionId?: number;
  showJourney?: boolean;
  hasReceptionAccess: boolean;
  replacedLabel?: string | null;
  isSubstituted?: boolean;
}) => {
  const showApprovalDetails =
    article.status &&
    article.status !== "PENDING" &&
    article.status !== "REJECTED";
  const showQuantityApproval =
    showApprovalDetails &&
    article.approved_quantity !== undefined &&
    article.approved_quantity !== null &&
    Number(article.approved_quantity) !== Number(article.quantity);

  const imageSrc = toImageSrc(article.image);
  const isRejected =
    article.status === "REJECTED" && requisitionStatus !== "REJECTED";

  const priorityUI =
    PRIORITY_BADGE_META[article.priority?.toUpperCase()] ??
    PRIORITY_BADGE_META.MEDIUM;

  const aircraftLabel =
    typeof article.aircraft === "string"
      ? article.aircraft
      : (article.aircraft?.acronym ?? null);

  const destinationEntries: DestinationEntry[] = aircraftLabel
    ? [
        {
          key: "aircraft",
          icon: Plane,
          label: "Aeronave",
          value: aircraftLabel,
          tooltip: `Aeronave: ${aircraftLabel}`,
        },
      ]
    : [];

  const unitLabel = isUnitaryCategory(batchCategory)
    ? UNITARY_UNIT_LABEL
    : (article.unit?.label ?? "—");

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
      <div className="relative">
        <AnimatePresence>
          {isRejected && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden">
              <motion.span
                initial={{ opacity: 0, scale: 2.6, rotate: -12 }}
                animate={{ opacity: 1, scale: 1, rotate: -12 }}
                exit={{ opacity: 0, scale: 1.4, transition: { duration: 0.1 } }}
                transition={{
                  type: "spring",
                  stiffness: 700,
                  damping: 18,
                  mass: 0.6,
                }}
                className="select-none whitespace-nowrap rounded border-2 border-red-500/50 px-4 py-1 text-xl font-extrabold tracking-widest text-red-500/50 uppercase"
              >
                {isSubstituted ? "Sustituido" : "No Cotizado"}
              </motion.span>
            </div>
          )}
        </AnimatePresence>

        <div className={cn(isRejected && "opacity-40")}>
          {/* Cabecera del artículo: nombre/categoría a la izquierda, Bitácora + Docs (icon buttons) a la derecha */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 bg-muted/25 px-3.5 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-medium text-foreground">
                {batchName || "Artículo"}
              </span>
              {batchCategory && (
                <Badge
                  variant="secondary"
                  className="h-5 px-1.5 text-xs text-muted-foreground select-none"
                >
                  {batchCategory}
                </Badge>
              )}
              {article.added_by_purchasing && (
                <Badge
                  variant="outline"
                  className={cn(
                    "h-5 px-1.5 text-xs font-medium select-none",
                    article.replaced_article_requisition_id
                      ? "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:border-sky-400/35 dark:bg-sky-400/12 dark:text-sky-300"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300",
                  )}
                >
                  {article.replaced_article_requisition_id
                    ? replacedLabel
                      ? `Sustituto de ${replacedLabel}`
                      : "Sustituto"
                    : "Adicional"}
                </Badge>
              )}
              {isSubstituted && (
                <Badge
                  variant="outline"
                  className="h-5 px-1.5 text-xs font-medium select-none border-amber-500/30 bg-amber-500/10 text-amber-700 dark:border-amber-400/35 dark:bg-amber-400/12 dark:text-amber-300"
                >
                  Sustituido
                </Badge>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <ArticleTransitButton
                articleId={article.transit_article_id}
                stage={article.lifecycle_stage}
                count={article.transit_updates_count}
                description={batchName ?? article.description}
              />
              <ArticleDocumentsPopover
                partNumber={article.article_part_number}
                documentTypes={article.document_types}
              />
            </div>
          </div>

          <div className="px-4 py-3.5">
            {/* Escritorio: Izquierda (P/N) · Centro (Destino) · Derecha 2 filas (Estado/Prioridad + Cant/Unidad) · Imagen */}
            <div className="hidden grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-6 xl:grid">
              {/* IZQUIERDA: Part numbers */}
              <div className="min-w-0 space-y-2.5">
                {article.article_part_number ? (
                  <>
                    <div className="space-y-1">
                      <span className="text-xs leading-none text-muted-foreground select-none">
                        Part number
                      </span>
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 rounded border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary select-none">
                          P/N
                        </span>
                        <div className="w-64 truncate rounded border border-border/40 bg-muted/40 px-2 py-1 text-sm lg:w-72">
                          {article.article_part_number}
                        </div>
                        <CopyPartNumberButton
                          value={article.article_part_number}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-xs leading-none text-muted-foreground select-none">
                        Part number alterno
                      </span>
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 rounded border border-slate-500/20 bg-slate-500/10 px-1.5 py-0.5 text-xs font-medium text-slate-600 select-none dark:text-slate-300">
                          ALT
                        </span>
                        <div className="w-64 truncate rounded border border-dashed border-border/40 px-2 py-1 text-xs text-muted-foreground lg:w-72">
                          {article.article_alt_part_number || "—"}
                        </div>
                        <CopyPartNumberButton
                          value={article.article_alt_part_number}
                          label="P/N alterno"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-1">
                    <span className="text-xs leading-none text-muted-foreground select-none">
                      Descripción
                    </span>
                    <div className="w-64 truncate rounded border border-border/40 bg-muted/40 px-2 py-1 text-sm lg:w-72">
                      {article.description || "—"}
                    </div>
                  </div>
                )}
              </div>

              {/* CENTRO: Destino */}
              <div className="flex min-w-0 flex-col items-center justify-center">
                <span className="mb-1.5 text-xs text-muted-foreground select-none">
                  Destino
                </span>
                <DestinationBlock entries={destinationEntries} />
              </div>

              {/* DERECHA: 2 filas (arriba Estado + Prioridad; abajo Cantidad + Unidad) */}
              <div className="grid shrink-0 grid-cols-2 gap-x-4 gap-y-3">
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs leading-none text-muted-foreground select-none">
                    Estado
                  </span>
                  <ArticleStatusBadge
                    status={article.status}
                    lifecycleStage={article.lifecycle_stage}
                    hasReceptionAccess={hasReceptionAccess}
                  />
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs leading-none text-muted-foreground select-none">
                    Prioridad
                  </span>
                  {article.priority ? (
                    <span className={priorityUI.className}>
                      {priorityUI.label}
                    </span>
                  ) : (
                    <span className="flex h-7 items-center text-xs text-muted-foreground">
                      —
                    </span>
                  )}
                </div>

                <div className="flex flex-col items-center gap-1">
                  {showQuantityApproval ? (
                    <>
                      <span className="text-xs leading-none text-muted-foreground select-none">
                        Solic. / Aprob.
                      </span>
                      <span className="text-sm font-semibold text-foreground tabular-nums">
                        {article.quantity} / {article.approved_quantity ?? "—"}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-xs leading-none text-muted-foreground select-none">
                        Cantidad
                      </span>
                      <span className="text-sm font-semibold text-foreground tabular-nums">
                        {article.quantity ?? "—"}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs leading-none text-muted-foreground select-none">
                    Unidad
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">
                    {unitLabel}
                  </span>
                </div>
              </div>

              {/* EXTREMO DERECHO: Imagen independiente un poco más grande */}
              <div className="flex shrink-0 items-center justify-center">
                {imageSrc ? (
                  <button
                    type="button"
                    onClick={() => onImageClick(imageSrc)}
                    aria-label={`Ampliar imagen de ${article.article_part_number ?? "artículo"}`}
                    className="relative size-20 overflow-hidden rounded-lg border border-border/50 bg-muted/20 transition hover:border-primary/40 hover:opacity-90"
                  >
                    <Image
                      src={imageSrc}
                      alt={`Imagen de ${article.article_part_number ?? "artículo"}`}
                      fill
                      className="object-contain"
                    />
                  </button>
                ) : (
                  <div className="grid size-20 place-items-center rounded-lg border border-border/50 bg-muted/15">
                    <ImageIcon className="size-5 text-muted-foreground/40" />
                  </div>
                )}
              </div>
            </div>

            {/* Móvil */}
            <div className="space-y-4 xl:hidden">
              <div className="space-y-3">
                {article.article_part_number ? (
                  <>
                    <div className="space-y-1">
                      <span className="text-xs leading-none text-muted-foreground select-none">
                        Part number
                      </span>
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 rounded border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary select-none">
                          P/N
                        </span>
                        <div className="flex-1 truncate rounded border border-border/40 bg-muted/40 px-2 py-1 text-sm">
                          {article.article_part_number}
                        </div>
                        <CopyPartNumberButton
                          value={article.article_part_number}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-xs leading-none text-muted-foreground select-none">
                        Part number alterno
                      </span>
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 rounded border border-slate-500/20 bg-slate-500/10 px-1.5 py-0.5 text-xs font-medium text-slate-600 select-none dark:text-slate-300">
                          ALT
                        </span>
                        <div className="flex-1 truncate rounded border border-dashed border-border/40 px-2 py-1 text-xs text-muted-foreground">
                          {article.article_alt_part_number || "—"}
                        </div>
                        <CopyPartNumberButton
                          value={article.article_alt_part_number}
                          label="P/N alterno"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-1">
                    <span className="text-xs leading-none text-muted-foreground select-none">
                      Descripción
                    </span>
                    <div className="rounded border border-border/40 bg-muted/40 px-2 py-1 text-sm">
                      {article.description || "—"}
                    </div>
                  </div>
                )}

                {destinationEntries.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="block text-xs text-muted-foreground">
                      Destino
                    </span>
                    <DestinationBlock entries={destinationEntries} wrap />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg bg-muted/25 p-3">
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs text-muted-foreground select-none">
                    Estado
                  </span>
                  <ArticleStatusBadge
                    status={article.status}
                    lifecycleStage={article.lifecycle_stage}
                    hasReceptionAccess={hasReceptionAccess}
                  />
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs text-muted-foreground select-none">
                    Prioridad
                  </span>
                  {article.priority ? (
                    <span className={priorityUI.className}>
                      {priorityUI.label}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs text-muted-foreground select-none">
                    {showQuantityApproval ? "Solic. / Aprob." : "Cantidad"}
                  </span>
                  <span className="text-sm font-semibold tabular-nums">
                    {showQuantityApproval
                      ? `${article.quantity} / ${article.approved_quantity ?? "—"}`
                      : (article.quantity ?? "—")}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs text-muted-foreground select-none">
                    Unidad
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">
                    {unitLabel}
                  </span>
                </div>
              </div>

              {imageSrc && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => onImageClick(imageSrc)}
                    aria-label={`Ampliar imagen de ${article.article_part_number ?? "artículo"}`}
                    className="relative size-20 overflow-hidden rounded-lg border border-border/50 bg-muted/20 transition hover:opacity-90"
                  >
                    <Image
                      src={imageSrc}
                      alt={`Imagen de ${article.article_part_number ?? "artículo"}`}
                      fill
                      className="object-contain"
                    />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showJourney && (
        <ArticleJourney
          requisitionId={requisitionId}
          lineId={article.id}
          kind="article"
          bare
          className="border-t border-border/50 bg-muted/20 px-3.5 py-1.5"
        />
      )}

      {article.added_by_purchasing && article.substitution_reason && (
        <div className="border-t border-border/50 bg-sky-500/4 px-3.5 py-1.5">
          <span className="text-xs leading-none text-muted-foreground select-none">
            {article.replaced_article_requisition_id
              ? "Motivo de sustitución"
              : "Motivo de adición"}
          </span>
          <p className="mt-0.5 text-xs text-foreground/80 wrap-anywhere">
            {article.substitution_reason}
          </p>
        </div>
      )}

      {article.justification && (
        <div className="border-t border-border/50 bg-muted/20 px-3.5 py-1.5">
          <span className="text-xs leading-none text-muted-foreground select-none">
            Justificación
          </span>
          <p className="mt-0.5 text-xs text-foreground/80 wrap-anywhere">
            {article.justification}
          </p>
        </div>
      )}
    </div>
  );
};
