"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  Building2,
  CalendarDays,
  Handshake,
  ImageIcon,
  ShieldCheck,
  User,
} from "lucide-react";
import ArticleJourney from "@/components/misc/ArticleJourney";
import { Badge } from "@/components/ui/badge";
import { fullName } from "@/lib/person-name";
import { cn, formatRequestedDate } from "@/lib/utils";
import { ArticleStatusBadge } from "./ArticleStatusBadge";
import { DestinationBlock, type DestinationEntry } from "./DestinationBlock";
import { PRIORITY_BADGE_META, toImageSrc } from "./requisition-detail.meta";

export const GeneralArticleCard = ({
  article,
  onImageClick,
  requisitionStatus,
  requisitionId,
  showJourney = true,
  hasReceptionAccess,
  replacedLabel,
  isSubstituted,
}: {
  article: any;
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

  const authorizedName = article.authorized_employee
    ? fullName(article.authorized_employee) ||
      article.authorized_employee.full_name?.toUpperCase() ||
      article.authorized_employee.dni_employee
    : null;

  const destinationEntries = [
    article.department && {
      key: "department",
      icon: Building2,
      label: "Departamento",
      value: article.department.acronym ?? article.department.name,
      tooltip: `Departamento: ${article.department.name}`,
    },
    article.third_party && {
      key: "third_party",
      icon: Handshake,
      label: "Tercero",
      value: article.third_party.name,
      tooltip: `Tercero: ${article.third_party.name}`,
    },
    article.employee && {
      key: "employee",
      icon: User,
      label: "Solicitante",
      value: fullName(article.employee),
      tooltip: `Solicitante: ${fullName(article.employee)}`,
    },
    authorizedName && {
      key: "authorized_employee",
      icon: ShieldCheck,
      label: "Solicitante externo",
      value: authorizedName,
      tooltip: `Solicitante externo: ${authorizedName}`,
    },
  ].filter(Boolean) as DestinationEntry[];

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
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 bg-muted/25 px-3.5 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-medium text-foreground">
                General
              </span>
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
            {article.requested_date && (
              <div className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays className="size-3 opacity-70" />
                <span>
                  Solicitado el{" "}
                  {formatRequestedDate(article.requested_date, "dd/MM/yyyy")}
                </span>
              </div>
            )}
          </div>

          <div className="px-4 py-3.5">
            {/* Escritorio */}
            <div className="hidden grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-6 xl:grid">
              <div className="min-w-0 space-y-2.5">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">
                    Descripción
                  </span>
                  <div className="w-64 truncate rounded border border-border/40 bg-muted/40 px-2 py-1 text-sm lg:w-72">
                    {article.description || "—"}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">
                    Presentación / especificación
                  </span>
                  <div className="w-64 truncate rounded border border-dashed border-border/40 px-2 py-1 text-xs text-muted-foreground lg:w-72">
                    {article.variant_type || "—"}
                  </div>
                </div>
              </div>

              {/* CENTRO: Destino */}
              <div className="flex min-w-0 flex-col items-center justify-center">
                <span className="mb-1.5 text-xs text-muted-foreground select-none">
                  Destino
                </span>
                <DestinationBlock entries={destinationEntries} />
              </div>

              {/* DERECHA: 2 filas */}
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
                    {article.unit?.label ?? "—"}
                  </span>
                </div>
              </div>

              {/* EXTREMO DERECHO: Imagen */}
              <div className="flex shrink-0 items-center justify-center">
                {imageSrc ? (
                  <button
                    type="button"
                    onClick={() => onImageClick(imageSrc)}
                    aria-label={`Ampliar imagen de ${article.description ?? "artículo general"}`}
                    className="relative size-20 overflow-hidden rounded-lg border border-border/50 bg-muted/20 transition hover:border-primary/40 hover:opacity-90"
                  >
                    <Image
                      src={imageSrc}
                      alt={`Imagen de ${article.description ?? "artículo general"}`}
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
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">
                    Descripción
                  </span>
                  <div className="rounded border border-border/40 bg-muted/40 px-2 py-1 text-sm wrap-anywhere">
                    {article.description || "—"}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">
                    Presentación / especificación
                  </span>
                  <div className="rounded border border-dashed border-border/40 px-2 py-1 text-xs text-muted-foreground wrap-anywhere">
                    {article.variant_type || "—"}
                  </div>
                </div>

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
                    {article.unit?.label ?? "—"}
                  </span>
                </div>
              </div>

              {imageSrc && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => onImageClick(imageSrc)}
                    aria-label={`Ampliar imagen de ${article.description ?? "artículo general"}`}
                    className="relative size-20 overflow-hidden rounded-lg border border-border/50 bg-muted/20 transition hover:opacity-90"
                  >
                    <Image
                      src={imageSrc}
                      alt={`Imagen de ${article.description ?? "artículo general"}`}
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
          kind="general"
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
