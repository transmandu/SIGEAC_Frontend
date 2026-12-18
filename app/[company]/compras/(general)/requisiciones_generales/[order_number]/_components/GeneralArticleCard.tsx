"use client";

import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn, formatRequestedDate } from "@/lib/utils";
import {
  Building2,
  CalendarDays,
  Handshake,
  ImageIcon,
  MapPin,
  ShieldCheck,
  User,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import ArticleJourney from "@/components/misc/ArticleJourney";
import { articleStatusUI, priorityCardBadgeCls } from "./utils/uiHelpers";
import { fullName } from "@/lib/person-name";

interface GeneralArticleCardProps {
  article: any;
  onImageClick: (image: string) => void;
  requisitionStatus?: string;
  /** Solicitud a la que pertenece: de ahí sale el recorrido del artículo. */
  requisitionId?: number;
  replacedLabel?: string | null;
  isSubstituted?: boolean;
}

interface DestinationEntry {
  key: string;
  icon: typeof Building2;
  label: string;
  value: string;
  tooltip: string;
}

const DestinationChip = ({ icon: Icon, value, tooltip }: DestinationEntry) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <span className="inline-flex max-w-44 cursor-default items-center gap-1.5 rounded-md border border-border/50 bg-muted/35 px-2.5 py-1 text-xs transition-colors hover:bg-muted/60 dark:bg-slate-800/60">
        <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        <span className="truncate font-medium text-foreground">{value}</span>
      </span>
    </TooltipTrigger>
    <TooltipContent side="top" className="text-xs">
      {tooltip}
    </TooltipContent>
  </Tooltip>
);

// Con hasta 2 destinos se muestran ambos chips directamente. Con más,
// agruparlos todos detrás de un solo chip resumen ("N destinos") que abre
// un popover con la lista completa evita que la card crezca o se desborde.
const DestinationChips = ({
  entries,
  alignStart = false,
}: {
  entries: DestinationEntry[];
  alignStart?: boolean;
}) => {
  if (entries.length === 0) {
    return (
      <span className="text-xs text-muted-foreground/60 select-none">
        Sin destino específico
      </span>
    );
  }

  if (entries.length <= 2) {
    return (
      <div
        className={cn(
          "flex max-w-64 flex-wrap items-center gap-1.5",
          alignStart ? "justify-start" : "justify-center",
        )}
      >
        {entries.map((entry) => (
          <DestinationChip {...entry} key={entry.key} />
        ))}
      </div>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/35 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
        >
          <MapPin className="size-3.5 shrink-0 opacity-75" />
          <span>{entries.length} destinos</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="center"
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-64 max-w-[calc(100vw-2rem)] space-y-2 rounded-xl p-3"
      >
        {entries.map((entry) => (
          <div key={entry.key} className="flex items-start gap-2 text-xs">
            <entry.icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <span className="block text-muted-foreground">{entry.label}</span>
              <span className="block font-medium text-foreground wrap-anywhere">
                {entry.value}
              </span>
            </div>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
};

const GeneralArticleCard = ({
  article,
  onImageClick,
  requisitionStatus,
  requisitionId,
  replacedLabel,
  isSubstituted,
}: GeneralArticleCardProps) => {
  const showApprovalDetails = (status?: string) => {
    return status && status !== "PENDING" && status !== "REJECTED";
  };

  const showQuantityApproval =
    showApprovalDetails(article.status) &&
    Number(article.approved_quantity) !== Number(article.quantity);

  const getImageSrc = () => {
    if (!article.image) return null;
    return article.image.startsWith("data:image")
      ? article.image
      : `data:image/jpeg;base64,${article.image}`;
  };

  const imageSrc = getImageSrc();
  const isRejected =
    article.status === "REJECTED" && requisitionStatus !== "REJECTED";

  // Usually at most 1-2 of these are populated, so only the ones present render.
  const destinationEntries = [
    article.department && {
      key: "department",
      icon: Building2,
      label: "Departamento",
      value: article.department.acronym ?? article.department.name,
      tooltip: article.department.acronym
        ? `Departamento: ${article.department.name}`
        : `Departamento: ${article.department.name} (sin acrónimo)`,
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
    article.authorized_employee && {
      key: "authorized_employee",
      icon: ShieldCheck,
      label: "Solicitante externo",
      value:
        article.authorized_employee.full_name ??
        article.authorized_employee.dni_employee,
      tooltip: `Solicitante externo: ${article.authorized_employee.full_name ?? article.authorized_employee.dni_employee}`,
    },
  ].filter(Boolean) as DestinationEntry[];

  const statusUI = articleStatusUI(article.status);
  const priorityUI = priorityCardBadgeCls(article.priority);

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
                className="select-none whitespace-nowrap rounded border-2 border-red-500/50 px-4 py-1 text-xl font-extrabold uppercase tracking-widest text-red-500/50"
              >
                {isSubstituted ? "Sustituido" : "No Cotizado"}
              </motion.span>
            </div>
          )}
        </AnimatePresence>

        <div className={cn(isRejected && "opacity-40")}>
          {/* HEADER GENERAL */}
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

          {/* BODY */}
          <div className="px-4 py-3.5">
            {/* Escritorio: Izquierda (Descripción) · Centro (Destino) · Derecha 2 filas · Imagen */}
            <div className="hidden grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-6 xl:grid">
              {/* IZQUIERDA */}
              <div className="min-w-0 space-y-2.5">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">
                    Descripción
                  </span>
                  <div className="w-64 truncate rounded border border-border/40 bg-muted/40 px-2 py-1 text-sm lg:w-72">
                    {article.description}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">
                    Presentación / especificación
                  </span>
                  <div className="w-64 truncate rounded border border-dashed border-border/40 px-2 py-1 text-xs text-muted-foreground lg:w-72">
                    {article.variant_type ?? "N/A"}
                  </div>
                </div>
              </div>

              {/* CENTRO: Destino */}
              <div className="flex min-w-0 flex-col items-center justify-center">
                <span className="mb-1.5 text-xs text-muted-foreground select-none">
                  Destino
                </span>
                <DestinationChips entries={destinationEntries} />
              </div>

              {/* DERECHA: 2 filas (arriba Estado + Prioridad; abajo Cantidad + Unidad) */}
              <div className="grid shrink-0 grid-cols-2 gap-x-4 gap-y-3">
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs leading-none text-muted-foreground select-none">
                    Estado
                  </span>
                  <Badge
                    className={cn(
                      "inline-grid h-7 w-28 place-items-center rounded-md px-2 text-xs font-medium",
                      statusUI.className,
                    )}
                  >
                    {statusUI.label}
                  </Badge>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs leading-none text-muted-foreground select-none">
                    Prioridad
                  </span>
                  <Badge
                    className={cn(
                      "inline-grid h-7 min-w-20 place-items-center rounded-md px-2 text-xs font-medium",
                      priorityUI.className,
                    )}
                  >
                    {priorityUI.label}
                  </Badge>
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

              {/* EXTREMO DERECHO: Imagen independiente */}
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
                      alt="Imagen artículo general"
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

            {/* Mobile: stacked layout */}
            <div className="space-y-4 xl:hidden">
              {/* Info section */}
              <div className="space-y-3">
                {/* DESCRIPCIÓN */}
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">
                    Descripción
                  </span>
                  <div className="rounded border border-border/40 bg-muted/40 px-2 py-1 text-sm wrap-anywhere">
                    {article.description}
                  </div>
                </div>

                {/* PRESENT. / ESPECIF. */}
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">
                    Presentación / especificación
                  </span>
                  <div className="rounded border border-dashed border-border/40 px-2 py-1 text-xs text-muted-foreground wrap-anywhere">
                    {article.variant_type ?? "N/A"}
                  </div>
                </div>

                {destinationEntries.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="block text-xs text-muted-foreground">
                      Destino
                    </span>
                    <DestinationChips entries={destinationEntries} alignStart />
                  </div>
                )}
              </div>

              {/* Attributes grid */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg bg-muted/25 p-3">
                {/* ESTADO */}
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs text-muted-foreground select-none">
                    Estado
                  </span>
                  <Badge
                    className={cn(
                      "inline-grid h-7 w-28 place-items-center rounded-md px-2 text-xs font-medium",
                      statusUI.className,
                    )}
                  >
                    {statusUI.label}
                  </Badge>
                </div>

                {/* PRIORIDAD */}
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs text-muted-foreground select-none">
                    Prioridad
                  </span>
                  <Badge
                    className={cn(
                      "inline-grid h-7 min-w-20 place-items-center rounded-md px-2 text-xs font-medium",
                      priorityUI.className,
                    )}
                  >
                    {priorityUI.label}
                  </Badge>
                </div>

                {/* CANTIDAD */}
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

                {/* UNIDAD */}
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs text-muted-foreground select-none">
                    Unidad
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">
                    {article.unit?.label ?? "—"}
                  </span>
                </div>
              </div>

              {/* Image */}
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
                      alt="Imagen artículo general"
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

      {/* RECORRIDO */}
      <ArticleJourney
        requisitionId={requisitionId}
        lineId={article.id}
        kind="general"
        bare
        className="border-t border-border/50 bg-muted/20 px-3.5 py-1.5"
      />

      {/* MOTIVO DE SUSTITUCIÓN / ADICIÓN */}
      {article.added_by_purchasing && article.substitution_reason && (
        <div className="border-t border-border/50 bg-sky-500/4 px-3.5 py-1.5">
          <span className="select-none text-xs leading-none text-muted-foreground">
            {article.replaced_article_requisition_id
              ? "Motivo de sustitución"
              : "Motivo de adición"}
          </span>
          <p className="mt-0.5 text-xs text-foreground/80 wrap-anywhere">
            {article.substitution_reason}
          </p>
        </div>
      )}

      {/* JUSTIFICACIÓN */}
      {article.justification && (
        <div className="border-t border-border/50 bg-muted/20 px-3.5 py-1.5">
          <span className="select-none text-xs leading-none text-muted-foreground">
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

export default GeneralArticleCard;
