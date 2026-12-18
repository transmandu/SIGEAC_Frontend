"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  FileBadge,
  FileDown,
  FileText,
  Handshake,
  ImageIcon,
  MapPin,
  MessageSquare,
  NotebookPen,
  PackageCheck,
  PackageOpen,
  Plane,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
  User,
  UserCheck,
  UserPlus,
} from "lucide-react";

import { useDeleteRequisition } from "@/actions/mantenimiento/compras/requisiciones/actions";
import { canDeleteGeneralRequisition } from "@/app/[company]/general/requisiciones/_components/GeneralRequisitionRowActions";
import { SubstitutionFlowItem } from "@/app/[company]/compras/_components/SubstitutionFlowItem";
import { TransitUpdatesReadOnlyDialog } from "@/components/dialogs/mantenimiento/almacen/TransitUpdatesReadOnlyDialog";
import { RequisitionObservationsTrigger } from "@/components/misc/RequisitionObservationsTrigger";
import DownloadRequisitionPdfDialog from "@/components/dialogs/mantenimiento/compras/DownloadRequisitionPdfDialog";
import UpdateRequisitionPriorityDialog from "@/components/dialogs/mantenimiento/compras/UpdateRequisitionPriorityDialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import ArticleJourney from "@/components/misc/ArticleJourney";
import CopyPartNumberButton from "@/components/misc/CopyPartNumberButton";
import DetailLoadError from "@/components/misc/DetailLoadError";
import { DialogButton } from "@/components/misc/DialogButton";
import ImageViewer from "@/components/misc/ImageViewer";
import LinkifiedText from "@/components/misc/LinkifiedText";
import PriorityChangeNotice from "@/components/misc/PriorityChangeNotice";
import RequisitionCycle from "@/components/misc/RequisitionCycle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { useGetRequisitionByOrderNumber } from "@/hooks/mantenimiento/compras/useGetRequisitionByOrderNumber";
import { formatInstant } from "@/lib/date";
import { fullName } from "@/lib/person-name";
import {
  isUnitaryCategory,
  UNITARY_UNIT_LABEL,
} from "@/lib/purchases/requisition-measure";
import { cn, formatRequestedDate } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { ArticleLifecycleStage } from "@/types/purchase";

/* -------------------- ESTILOS Y ETIQUETAS -------------------- */

const RECEPTION_ROLES = ["SUPERUSER", "JEFE_ALMACEN", "ANALISTA_ALMACEN"];
const HOVER_OPEN_DELAY_MS = 180;
const HOVER_CLOSE_DELAY_MS = 160;

const REQUISITION_STATUS_META: Record<
  string,
  { label: string; badgeCls: string }
> = {
  CREATED: {
    label: "Solicitud creada",
    badgeCls:
      "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  },
  RECEIVED: {
    label: "Solicitud recibida",
    badgeCls: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  IN_PROGRESS: {
    label: "Solicitud en proceso",
    badgeCls:
      "border-yellow-500/30 bg-yellow-500/10 text-yellow-800 dark:text-yellow-300",
  },
  QUOTED: {
    label: "Solicitud cotizada",
    badgeCls:
      "border-amber-600/30 bg-amber-600/15 text-amber-800 dark:text-amber-300",
  },
  APPROVED: {
    label: "Solicitud aprobada",
    badgeCls:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  REJECTED: {
    label: "Solicitud no aprobada",
    badgeCls:
      "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
};

const ARTICLE_STATUS_META: Record<string, { label: string; cls: string }> = {
  PENDING: {
    label: "Pendiente",
    cls: "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  },
  APPROVED: {
    label: "Aprobado",
    cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  PARTIAL: {
    label: "Parcial",
    cls: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  REJECTED: {
    label: "No cotizado",
    cls: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
};

const LIFECYCLE_META: Record<
  ArticleLifecycleStage,
  {
    Icon: typeof Truck;
    title: string;
    sealCls: string;
    headerIconCls: string;
    text: (hasReceptionAccess: boolean) => string;
  }
> = {
  APPROVED: {
    Icon: CreditCard,
    title: "Pendiente de pago",
    sealCls:
      "bg-amber-500/20 text-amber-700 ring-1 ring-amber-500/40 dark:bg-amber-400/20 dark:text-amber-300",
    headerIconCls: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    text: () =>
      "La orden de compra ya fue aprobada y está a la espera de pago por parte de Compras.",
  },
  PAID: {
    Icon: PackageCheck,
    title: "Compra pagada",
    // Sobre el badge verde "Aprobado", las etapas ya pagadas armonizan en
    // esmeralda para no chocar con tonos azules/índigo dentro del mismo badge.
    sealCls:
      "bg-emerald-500/20 text-emerald-700 ring-1 ring-emerald-500/40 dark:bg-emerald-400/20 dark:text-emerald-200",
    headerIconCls: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    text: (hasReception) =>
      hasReception
        ? "La compra ya fue pagada. El artículo está pendiente de registrarse en la recepción de almacén."
        : "La compra ya fue pagada y el artículo está pendiente de despacho o ingreso.",
  },
  TRANSIT: {
    Icon: Truck,
    title: "En tránsito",
    sealCls:
      "bg-emerald-500/20 text-emerald-700 ring-1 ring-emerald-500/40 dark:bg-emerald-400/20 dark:text-emerald-200",
    headerIconCls: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
    text: (hasReception) =>
      hasReception
        ? "El artículo ya fue comprado y viene en camino. Puede seguirlo en Recepción de Artículos."
        : "El artículo ya fue comprado y actualmente viene en camino.",
  },
  RECEPTION: {
    Icon: PackageOpen,
    title: "En recepción",
    sealCls:
      "bg-emerald-500/20 text-emerald-700 ring-1 ring-emerald-500/40 dark:bg-emerald-400/20 dark:text-emerald-200",
    headerIconCls: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
    text: () =>
      "El artículo ya llegó a almacén y está en proceso de recepción. Aún no es stock disponible.",
  },
  RECEIVED: {
    Icon: CheckCircle2,
    title: "Llegó a almacén",
    sealCls:
      "bg-emerald-500/25 text-emerald-700 ring-1 ring-emerald-500/40 dark:bg-emerald-400/20 dark:text-emerald-200",
    headerIconCls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    text: () => "El artículo ya llegó a almacén y cerró su ciclo de compra.",
  },
};

const PRIORITY_BADGE_META: Record<
  string,
  { label: string; className: string }
> = {
  HIGH: {
    label: "Alta",
    className:
      "inline-flex items-center justify-center whitespace-nowrap rounded-md border h-7 w-24 text-xs font-medium border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 select-none",
  },
  MEDIUM: {
    label: "Media",
    className:
      "inline-flex items-center justify-center whitespace-nowrap rounded-md border h-7 w-24 text-xs font-medium border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 select-none",
  },
  LOW: {
    label: "Baja",
    className:
      "inline-flex items-center justify-center whitespace-nowrap rounded-md border h-7 w-24 text-xs font-medium border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 select-none",
  },
};

const TYPE_SUBTITLE: Record<string, string> = {
  AERONAUTICAL: "Aeronáutica",
  GENERAL: "General",
};

const toImageSrc = (raw?: string | null) => {
  if (!raw) return null;
  return raw.startsWith("data:image") ? raw : `data:image/jpeg;base64,${raw}`;
};

const getBatchArticles = <T,>(
  batch: { batch_articles?: T[] | T | null } | null | undefined,
): T[] => {
  if (Array.isArray(batch?.batch_articles)) return batch.batch_articles;
  return batch?.batch_articles ? [batch.batch_articles] : [];
};

/* -------------------- BADGE DE ESTADO DEL ARTÍCULO (CON SELLO INTEGRADO) -------------------- */

const ArticleStatusBadge = ({
  status,
  lifecycleStage,
  hasReceptionAccess,
}: {
  status?: string | null;
  lifecycleStage?: ArticleLifecycleStage | null;
  hasReceptionAccess: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => clearTimers, []);

  const statusUI = ARTICLE_STATUS_META[status?.toUpperCase() ?? ""] ?? {
    label: status || "Pendiente",
    cls: ARTICLE_STATUS_META.PENDING.cls,
  };

  const lifecycle = lifecycleStage ? LIFECYCLE_META[lifecycleStage] : null;
  const baseCls =
    "relative inline-grid h-7 w-28 shrink-0 place-items-center rounded-md border px-2 text-xs font-semibold select-none";

  if (!lifecycle) {
    return (
      <span className={cn(baseCls, "cursor-default", statusUI.cls)}>
        <span className="whitespace-nowrap">{statusUI.label}</span>
      </span>
    );
  }

  const scheduleOpen = () => {
    clearTimers();
    openTimerRef.current = setTimeout(() => setOpen(true), HOVER_OPEN_DELAY_MS);
  };

  const scheduleClose = () => {
    clearTimers();
    closeTimerRef.current = setTimeout(
      () => setOpen(false),
      HOVER_CLOSE_DELAY_MS,
    );
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        clearTimers();
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Estado ${statusUI.label}. ${lifecycle.title}. Pulse para ver el detalle.`}
          onClick={() => clearTimers()}
          onPointerEnter={(e) => {
            if (e.pointerType !== "mouse") return;
            if (open) {
              clearTimers();
              return;
            }
            scheduleOpen();
          }}
          onPointerLeave={(e) => {
            if (e.pointerType !== "mouse") return;
            scheduleClose();
          }}
          className={cn(
            baseCls,
            "group cursor-pointer pr-6 transition-all hover:ring-2 hover:ring-current/20 active:scale-[0.98]",
            statusUI.cls,
          )}
        >
          <span className="whitespace-nowrap">{statusUI.label}</span>

          <span
            aria-hidden
            className={cn(
              "absolute top-1/2 right-1.5 grid size-4 -translate-y-1/2 place-items-center rounded-full transition-transform duration-150 group-hover:scale-110",
              lifecycle.sealCls,
            )}
          >
            <lifecycle.Icon className="size-2.5" />
          </span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="center"
        sideOffset={8}
        collisionPadding={12}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") clearTimers();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") scheduleClose();
        }}
        className="w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 p-3 text-left shadow-lg dark:border-slate-700/60"
      >
        <div className="flex items-start gap-2.5">
          <span
            className={cn(
              "mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg",
              lifecycle.headerIconCls,
            )}
          >
            <lifecycle.Icon className="size-4" />
          </span>

          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-semibold text-foreground">
              {lifecycle.title}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {lifecycle.text(hasReceptionAccess)}
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

/* -------------------- BOTONES DE CABECERA DEL ARTÍCULO (ICON BUTTONS) -------------------- */

const ArticleTransitButton = ({
  articleId,
  stage,
  count = 0,
  description,
}: {
  articleId?: number | null;
  stage?: ArticleLifecycleStage | null;
  count?: number;
  description?: string | null;
}) => {
  const [open, setOpen] = useState(false);

  if (!articleId || (stage !== "TRANSIT" && count === 0)) return null;

  const label =
    count > 0
      ? `Seguimiento del envío (${count} ${count === 1 ? "novedad" : "novedades"})`
      : "Ver seguimiento del envío";

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={label}
            onClick={() => setOpen(true)}
            className="relative grid size-7 place-items-center rounded-md border border-slate-200/80 bg-background/80 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-95 dark:border-slate-700/60 dark:bg-slate-900/60"
          >
            <NotebookPen className="size-3.5" aria-hidden />
            {count > 0 && (
              <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground tabular-nums">
                {count}
              </span>
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          {label}
        </TooltipContent>
      </Tooltip>

      {open && (
        <TransitUpdatesReadOnlyDialog
          articleId={articleId}
          open={open}
          onOpenChange={setOpen}
          description={description}
        />
      )}
    </>
  );
};

const ArticleDocumentsPopover = ({
  partNumber,
  documentTypes,
}: {
  partNumber?: string | null;
  documentTypes?: {
    id: number;
    name: string;
    regulation?: string | null;
  }[];
}) => {
  const count = documentTypes?.length ?? 0;
  const hasDocs = count > 0;
  const label = hasDocs
    ? `Documentos requeridos (${count})`
    : "Sin documentos requeridos";

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={!hasDocs}
              aria-label={label}
              className={cn(
                "relative grid size-7 place-items-center rounded-md border transition-colors",
                hasDocs
                  ? "border-slate-200/80 bg-background/80 text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-95 data-[state=open]:border-primary/40 data-[state=open]:bg-primary/10 data-[state=open]:text-primary dark:border-slate-700/60 dark:bg-slate-900/60"
                  : "cursor-not-allowed border-border/40 bg-muted/20 text-muted-foreground/35",
              )}
            >
              <FileBadge className="size-3.5" aria-hidden />
              {hasDocs && (
                <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-muted text-[10px] font-semibold text-foreground ring-1 ring-border tabular-nums">
                  {count}
                </span>
              )}
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          {label}
        </TooltipContent>
      </Tooltip>

      {hasDocs && (
        <PopoverContent
          align="end"
          sideOffset={8}
          collisionPadding={12}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 p-0 shadow-lg dark:border-slate-700/60"
        >
          <div className="flex items-center justify-between gap-2 border-b bg-linear-to-b from-slate-50 to-background px-3.5 py-2.5 dark:from-slate-900/60">
            <div className="min-w-0 leading-tight">
              <p className="text-xs font-semibold text-foreground">
                Documentos requeridos
              </p>
              {partNumber && (
                <p className="truncate text-xs text-muted-foreground">
                  P/N: {partNumber}
                </p>
              )}
            </div>
            <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
              {count}
            </span>
          </div>

          <ul className="max-h-60 divide-y divide-border/60 overflow-y-auto p-2.5">
            {documentTypes!.map((doc) => (
              <li key={doc.id} className="py-1.5 first:pt-0 last:pb-0">
                <p className="text-xs font-medium text-foreground wrap-anywhere">
                  {doc.name}
                </p>
                {doc.regulation && (
                  <p className="mt-0.5 text-xs text-muted-foreground wrap-anywhere">
                    {doc.regulation}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </PopoverContent>
      )}
    </Popover>
  );
};

/* -------------------- TARJETA DE CONTEXTO (JUSTIFICACIÓN / OBSERVACIÓN) -------------------- */

const ContextSection = ({
  title,
  icon: Icon,
  content,
  emptyMessage,
  action,
}: {
  title: string;
  icon: typeof FileText;
  content?: string | null;
  emptyMessage: string;
  action?: React.ReactNode;
}) => (
  <div className="relative flex h-full min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-700/60 dark:bg-slate-900/60">
    <div className="mb-3 flex shrink-0 items-center gap-3 select-none">
      <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">
        {title}
      </span>
      <div className="h-px flex-1 bg-border/50" />
      {action}
    </div>

    <div className="flex h-25 items-center justify-center overflow-y-auto sm:h-30">
      {content?.trim() ? (
        <p className="w-full min-w-0 indent-5 whitespace-pre-wrap text-sm leading-relaxed text-foreground/80 wrap-anywhere">
          <LinkifiedText text={content} />
        </p>
      ) : (
        <div className="flex flex-col items-center gap-1.5 text-muted-foreground select-none">
          <Icon className="size-4 opacity-60" />
          <span className="text-xs">{emptyMessage}</span>
        </div>
      )}
    </div>
  </div>
);

/* -------------------- IMAGEN ADJUNTA -------------------- */

const ImageAttachment = ({
  image,
  onImageClick,
}: {
  image: string;
  onImageClick: (image: string) => void;
}) => {
  const src = toImageSrc(image);
  if (!src) return null;

  return (
    <div className="relative flex w-full items-center justify-center">
      <div className="mr-4 hidden h-px flex-1 bg-border/50 md:flex" />

      <div className="relative w-fit max-w-75 shrink-0 space-y-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="flex items-center gap-2 select-none">
          <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">
            Imagen adjunta
          </span>
          <div className="hidden h-px flex-1 bg-border/50 md:block" />
        </div>

        <button
          type="button"
          onClick={() => onImageClick(image)}
          aria-label="Ampliar imagen adjunta"
          className="flex items-center justify-center"
        >
          <div className="max-h-40 max-w-65">
            <Image
              src={src}
              alt="Imagen adjunta de la solicitud"
              width={260}
              height={160}
              className="h-auto max-h-40 w-auto max-w-full cursor-pointer object-contain transition hover:opacity-90"
            />
          </div>
        </button>
      </div>

      <div className="ml-4 hidden h-px flex-1 bg-border/50 md:flex" />
    </div>
  );
};

/* -------------------- CHIPS DE DESTINO (CENTRADOS Y MEJOR MOSTRADOS) -------------------- */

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

const DestinationBlock = ({
  entries,
}: {
  entries: DestinationEntry[];
  wrap?: boolean;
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
      <div className="flex max-w-64 flex-wrap items-center justify-center gap-1.5">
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

/* -------------------- TARJETA DE ARTÍCULO AERONÁUTICO -------------------- */

const AeronauticalArticleCard = ({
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

/* -------------------- TARJETA DE ARTÍCULO GENERAL -------------------- */

const GeneralArticleCard = ({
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

/* -------------------- PÁGINA DE DETALLE -------------------- */

const RequisitionPage = () => {
  const [openDelete, setOpenDelete] = useState(false);
  const [openPdf, setOpenPdf] = useState(false);
  const [openPriority, setOpenPriority] = useState(false);
  const [confirmOrderNumber, setConfirmOrderNumber] = useState("");
  const [viewerImage, setViewerImage] = useState<string | null>(null);

  const { user } = useAuth();
  const { selectedCompany } = useCompanyStore();
  const timeZone = useCompanyTimezone();
  const router = useRouter();
  const { order_number } = useParams<{ order_number: string }>();
  const searchParams = useSearchParams();
  const sourceCompany = searchParams.get("source");

  const { data, isLoading, isPending, isError, refetch } =
    useGetRequisitionByOrderNumber({
      company: selectedCompany?.slug,
      order_number,
      sourceCompany,
    });

  const { deleteRequisition } = useDeleteRequisition();

  // Al recargar (F5) `selectedCompany` tarda un tick en hidratar desde el store
  // y la query nace deshabilitada (`isLoading === false`, `isPending === true`).
  // Sin comprobar esto, pintaba `DetailLoadError` antes de lanzar la petición.
  if (!selectedCompany?.slug || isLoading || (isPending && !isError)) {
    return (
      <ContentLayout title="Solicitud de Compra" loading>
        <div />
      </ContentLayout>
    );
  }

  if (isError || !data) {
    return (
      <DetailLoadError
        title="Solicitud de Compra"
        subject="La solicitud de compra"
        label={order_number}
        onRetry={() => refetch()}
      />
    );
  }

  const isExternalReadOnly = Boolean(
    data.read_only || data.is_external_agreement || sourceCompany,
  );

  const userRoles = user?.roles?.map((r) => r.name) ?? [];
  const hasReceptionAccess = userRoles.some((r) => RECEPTION_ROLES.includes(r));
  const isWarehouseOrSuperuser = userRoles.some((r) =>
    ["SUPERUSER", "JEFE_ALMACEN", "ANALISTA_ALMACEN"].includes(r),
  );
  const isCreator =
    data.created_by?.id != null &&
    user?.id != null &&
    data.created_by.id === user.id;
  // Si el usuario no es SUPERUSER ni de almacén y tampoco creó la solicitud,
  // llegó a ella porque otro usuario lo registró como solicitante.
  const isRequesterOnly =
    !isExternalReadOnly &&
    !isWarehouseOrSuperuser &&
    user?.id != null &&
    !isCreator;
  const canChangePriority =
    !isExternalReadOnly &&
    userRoles.some((r) => ["JEFE_ALMACEN", "SUPERUSER"].includes(r)) &&
    data.status !== "APPROVED" &&
    data.status !== "REJECTED";

  const canDelete = canDeleteGeneralRequisition(
    {
      status: data.status,
      created_by: data.created_by,
      is_external_agreement: data.is_external_agreement,
      read_only: data.read_only || Boolean(sourceCompany),
    },
    user,
  );

  const batches = data.batch ?? [];
  const generalArticles = data.general_articles ?? [];

  const batchArticleCount = batches.reduce(
    (acc, batch) => acc + getBatchArticles(batch).length,
    0,
  );
  const generalArticleCount = generalArticles.length;
  const totalArticleCount = batchArticleCount + generalArticleCount;

  const canConfirmDelete =
    confirmOrderNumber.trim().toUpperCase() === order_number.toUpperCase();

  const handleDelete = async () => {
    if (!canConfirmDelete || !selectedCompany?.slug) return;

    try {
      await deleteRequisition.mutateAsync({
        id: data.id,
        company: selectedCompany.slug,
      });
      setOpenDelete(false);
      router.push(`/${selectedCompany.slug}/general/requisiciones`);
    } catch {
      // `useDeleteRequisition` ya muestra el aviso con notifyError.
    }
  };

  const statusMeta = REQUISITION_STATUS_META[data.status?.toUpperCase()] ?? {
    label: data.status || "—",
    badgeCls: REQUISITION_STATUS_META.CREATED.badgeCls,
  };
  const priorityMeta = data.priority
    ? PRIORITY_BADGE_META[data.priority.toUpperCase()]
    : undefined;
  const typeLabel = TYPE_SUBTITLE[data.type?.toUpperCase() ?? ""] ?? data.type;

  const overviewItems = [
    {
      label: "Creado por",
      value: data.created_by ? fullName(data.created_by) : "SISTEMA",
      icon: UserCheck,
    },
    {
      label: "Solicitado por",
      value: data.requested_by?.toUpperCase() || "—",
      icon: UserPlus,
    },
    {
      label: "Fecha de solicitud",
      value: formatInstant(data.submission_date, timeZone, "date"),
      icon: CalendarDays,
    },
    ...(data.aircraft?.acronym
      ? [
          {
            label: "Aeronave",
            value: data.aircraft.acronym,
            icon: Plane,
          },
        ]
      : []),
    ...(data.work_order
      ? [
          {
            label: "Orden de trabajo",
            value: data.work_order,
            icon: FileText,
          },
        ]
      : []),
    ...(data.department?.name
      ? [
          {
            label: "Departamento",
            value: data.department.name,
            icon: Building2,
          },
        ]
      : []),
    ...(data.third_party?.name
      ? [
          {
            label: "Tercero",
            value: data.third_party.name,
            icon: Handshake,
          },
        ]
      : []),
  ];

  const actionToolbar = !isExternalReadOnly ? (
    <TooltipProvider delayDuration={120}>
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/40 bg-muted/30 px-2 py-1 shadow-xs backdrop-blur-md sm:flex-nowrap">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Descargar PDF"
              onClick={() => setOpenPdf(true)}
              className="group size-11 rounded-xl border border-transparent text-blue-600 transition-all duration-200 hover:border-border/40 hover:bg-muted/60 hover:text-blue-700 hover:shadow-xs active:scale-95 dark:text-blue-400"
            >
              <FileDown className="size-5 transition-transform duration-200 group-hover:scale-110" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">
            Descargar PDF
          </TooltipContent>
        </Tooltip>

        {canChangePriority && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Cambiar prioridad"
                onClick={() => setOpenPriority(true)}
                className="group size-11 rounded-xl border border-transparent text-amber-600 transition-all duration-200 hover:border-border/40 hover:bg-muted/60 hover:text-amber-700 hover:shadow-xs active:scale-95 dark:text-amber-400"
              >
                <Tag className="size-5 transition-transform duration-200 group-hover:scale-110" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Cambiar prioridad
            </TooltipContent>
          </Tooltip>
        )}

        {canDelete && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Eliminar solicitud"
                onClick={() => setOpenDelete(true)}
                className="group size-11 rounded-xl border border-transparent text-red-600 transition-all duration-200 hover:border-border/40 hover:bg-muted/60 hover:text-red-700 hover:shadow-xs active:scale-95 dark:text-red-400"
              >
                <Trash2 className="size-5 transition-transform duration-200 group-hover:scale-110" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Eliminar solicitud
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </TooltipProvider>
  ) : null;

  return (
    <TooltipProvider delayDuration={120}>
      <ContentLayout title="Solicitud de Compra">
        <div className="flex flex-col gap-4 sm:gap-6">
          {/* ── Migas ────────────────────────────────────────────── */}
          <PageHeader currentLabel={order_number} />

          {/* ── Cabecera ─────────────────────────────────────────── */}
          <div className="flex flex-col gap-2 border-b border-border/60 pb-3 sm:pb-4">
            <div className="flex flex-col gap-3 sm:gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex w-full min-w-0 flex-col">
                <div className="flex flex-wrap items-end gap-3 sm:gap-4 max-sm:justify-center max-sm:gap-y-2">
                  <h1 className="min-w-0 text-2xl font-semibold tracking-tight tabular-nums wrap-break-word sm:text-3xl max-sm:w-full max-sm:text-center">
                    {order_number}
                  </h1>

                  <div className="flex min-w-17.5 flex-col items-center justify-start gap-1 sm:min-w-20">
                    <span className="text-xs leading-none text-muted-foreground select-none">
                      Estado
                    </span>
                    <Badge
                      className={cn(
                        "h-6 cursor-default whitespace-nowrap rounded-md border px-2.5 text-xs font-medium",
                        statusMeta.badgeCls,
                      )}
                    >
                      {statusMeta.label}
                    </Badge>
                  </div>

                  {priorityMeta && (
                    <div className="flex min-w-17.5 flex-col items-center justify-start gap-1 sm:min-w-20">
                      <span className="text-xs leading-none text-muted-foreground select-none">
                        Prioridad
                      </span>
                      <span
                        className={cn(
                          priorityMeta.className,
                          "h-6 w-auto px-2.5",
                        )}
                      >
                        {priorityMeta.label}
                      </span>
                    </div>
                  )}
                </div>

                <p className="mt-1 text-xs text-muted-foreground sm:text-sm max-sm:text-center">
                  Solicitud de compra{typeLabel ? ` · ${typeLabel}` : ""}
                </p>

                {actionToolbar && (
                  <div className="mt-3 flex justify-center md:hidden">
                    {actionToolbar}
                  </div>
                )}
              </div>

              {actionToolbar && (
                <div className="hidden shrink-0 items-center gap-1.5 md:flex">
                  {actionToolbar}
                </div>
              )}
            </div>
          </div>

          {isExternalReadOnly && (
            <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/8 px-4 py-3 text-sm text-blue-900 dark:text-blue-100">
              <Building2 className="mt-0.5 size-5 shrink-0 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="font-semibold">
                  Solicitud registrada en{" "}
                  {data.source_company?.name ?? sourceCompany ?? "otra empresa"}{" "}
                  (empresa vinculada)
                </p>
                <p className="text-xs text-blue-800/80 dark:text-blue-200/80">
                  Esta solicitud pertenece a otra empresa asociada donde usted
                  figura como solicitante. Vista únicamente de consulta; no
                  puede editarla ni eliminarla desde aquí.
                </p>
              </div>
            </div>
          )}

          {isRequesterOnly && (
            <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/8 px-4 py-3 text-sm text-blue-900 dark:text-blue-100">
              <UserPlus className="mt-0.5 size-5 shrink-0 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="font-semibold">
                  Vista de consulta — usted figura como solicitante
                </p>
                <p className="text-xs text-blue-800/80 dark:text-blue-200/80">
                  Esta solicitud fue registrada por{" "}
                  <span className="font-medium">
                    {data.created_by
                      ? fullName(data.created_by)
                      : "otro usuario"}
                  </span>
                  , a quien corresponde su gestión. Desde aquí puede consultar
                  su detalle y seguimiento, sin permisos de modificación ni
                  eliminación.
                </p>
              </div>
            </div>
          )}

          <PriorityChangeNotice requisition={data} variant="section" />

          {/* ── Información de la solicitud + Ciclo ──────────────── */}
          <div className="@container w-full">
            <div
              className={cn(
                "grid gap-4",
                !isExternalReadOnly &&
                  "@min-[1150px]:grid-cols-[24rem_minmax(0,1fr)]",
              )}
            >
              <section className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-700/60 dark:bg-slate-900/60">
                <div className="mb-4 flex shrink-0 items-center gap-3 select-none">
                  <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">
                    Información de la solicitud
                  </span>
                  <div className="h-px flex-1 bg-border/50" />
                </div>

                <dl
                  className={cn(
                    "grid w-full grid-cols-2 gap-x-4 gap-y-3",
                    isExternalReadOnly
                      ? cn(
                          "sm:justify-items-center sm:gap-x-6 sm:gap-y-4",
                          overviewItems.length === 1
                            ? "sm:grid-cols-1"
                            : overviewItems.length === 2
                              ? "sm:grid-cols-2"
                              : overviewItems.length === 3
                                ? "sm:grid-cols-3"
                                : overviewItems.length === 4
                                  ? "sm:grid-cols-4"
                                  : overviewItems.length === 5
                                    ? "sm:grid-cols-5"
                                    : "sm:grid-cols-3 lg:grid-cols-6",
                        )
                      : cn(
                          "@min-[1150px]:grid-cols-2 @min-[1150px]:gap-y-4",
                          overviewItems.length === 3
                            ? "sm:grid-cols-3"
                            : "sm:grid-cols-4",
                        ),
                  )}
                >
                  {overviewItems.map(({ label, value, icon: Icon }) => (
                    <div
                      key={label}
                      className={cn(
                        "flex min-w-0 flex-col gap-0.5",
                        isExternalReadOnly && "sm:items-center sm:text-center",
                      )}
                    >
                      <dt className="text-xs font-medium text-muted-foreground select-none">
                        {label}
                      </dt>
                      <dd
                        className={cn(
                          "flex items-center gap-1.5 text-sm font-medium wrap-anywhere",
                          isExternalReadOnly && "sm:justify-center",
                        )}
                      >
                        <Icon className="size-3.5 shrink-0 text-muted-foreground/50" />
                        {value ?? "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              {!isExternalReadOnly && (
                <RequisitionCycle requisitionId={data.id} variant="section" />
              )}
            </div>
          </div>

          {/* ── Contexto: solo Justificación y Observaciones de Compras, centrados ─ */}
          <div className="w-full space-y-4 sm:space-y-6">
            <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-stretch gap-4 sm:gap-5 md:grid-cols-2">
              <ContextSection
                title="Justificación de la solicitud"
                icon={FileText}
                content={data.justification}
                emptyMessage="Sin justificación"
              />

              <ContextSection
                title="Observaciones de Compras"
                icon={MessageSquare}
                content={data.observation}
                emptyMessage="Sin observaciones"
                action={
                  <RequisitionObservationsTrigger
                    requisitionId={data.id}
                    orderNumber={data.order_number}
                    currentStatus={data.status}
                    sourceCompany={sourceCompany}
                    count={data.observations_count}
                    mode="readonly"
                  />
                }
              />
            </div>

            {data.image && (
              <ImageAttachment
                image={data.image}
                onImageClick={setViewerImage}
              />
            )}
          </div>

          {/* ── Artículos solicitados ────────────────────────────── */}
          <div className="space-y-3 sm:space-y-4">
            <div className="flex items-end justify-between border-b border-border/60 pb-2 select-none">
              <h2 className="text-lg font-semibold tracking-tight text-foreground/90 sm:text-xl">
                Artículos solicitados
              </h2>

              <div className="flex items-center gap-2 rounded-md border border-border/50 bg-muted/30 px-2.5 py-1 select-none">
                <span className="text-xs text-muted-foreground">Total</span>
                <span className="text-sm font-semibold tabular-nums">
                  {totalArticleCount}
                </span>
              </div>
            </div>

            {(() => {
              const flatAero = batches.flatMap((batch) =>
                getBatchArticles(batch).map((article) => ({
                  article,
                  batchId: batch.id,
                  batchName: batch.name,
                  batchCategory: batch.category,
                })),
              );
              const aeroById = new Map<
                number,
                { article: any; batchName?: string; batchCategory?: string }
              >();
              const aeroSubIds = new Set<number>();
              for (const entry of flatAero) {
                if (entry.article.id) {
                  aeroById.set(Number(entry.article.id), entry);
                }
                if (entry.article.replaced_article_requisition_id) {
                  aeroSubIds.add(
                    Number(entry.article.replaced_article_requisition_id),
                  );
                }
              }

              const genById = new Map<number, any>();
              const genSubIds = new Set<number>();
              for (const item of generalArticles) {
                if (item.id) genById.set(Number(item.id), item);
                if (item.replaced_article_requisition_id) {
                  genSubIds.add(Number(item.replaced_article_requisition_id));
                }
              }

              return (
                <div className="w-full space-y-2.5 md:px-6 lg:px-8">
                  {flatAero
                    .filter(
                      ({ article }) =>
                        !article.id || !aeroSubIds.has(Number(article.id)),
                    )
                    .map(({ article, batchId, batchName, batchCategory }, idx) => {
                      const replacedEntry =
                        article.replaced_article_requisition_id
                          ? aeroById.get(
                              Number(article.replaced_article_requisition_id),
                            )
                          : undefined;

                      const card = (
                        <AeronauticalArticleCard
                          key={`batch-${batchId ?? idx}-${article.id ?? idx}`}
                          article={article}
                          batchName={batchName}
                          batchCategory={batchCategory}
                          onImageClick={setViewerImage}
                          requisitionStatus={data.status}
                          requisitionId={data.id}
                          showJourney={!isExternalReadOnly}
                          hasReceptionAccess={hasReceptionAccess}
                          replacedLabel={
                            replacedEntry?.article.article_part_number ?? null
                          }
                        />
                      );

                      if (replacedEntry) {
                        const orig = replacedEntry.article;
                        return (
                          <SubstitutionFlowItem
                            key={`aero-sub-${article.id ?? idx}`}
                            className="mx-0"
                            title={replacedEntry.batchName || "Artículo"}
                            category={replacedEntry.batchCategory}
                            partNumber={orig.article_part_number}
                            altPartNumber={orig.article_alt_part_number}
                            quantity={orig.quantity}
                            unitLabel={
                              isUnitaryCategory(replacedEntry.batchCategory)
                                ? UNITARY_UNIT_LABEL
                                : orig.unit?.label
                            }
                            priority={orig.priority}
                          >
                            {card}
                          </SubstitutionFlowItem>
                        );
                      }

                      return card;
                    })}

                  {generalArticles
                    .filter(
                      (article) =>
                        !article.id || !genSubIds.has(Number(article.id)),
                    )
                    .map((article) => {
                      const replaced = article.replaced_article_requisition_id
                        ? genById.get(
                            Number(article.replaced_article_requisition_id),
                          )
                        : undefined;

                      const card = (
                        <GeneralArticleCard
                          key={article.id}
                          article={article}
                          onImageClick={setViewerImage}
                          requisitionStatus={data.status}
                          requisitionId={data.id}
                          showJourney={!isExternalReadOnly}
                          hasReceptionAccess={hasReceptionAccess}
                          replacedLabel={replaced?.description ?? null}
                        />
                      );

                      if (replaced) {
                        return (
                          <SubstitutionFlowItem
                            key={`gen-sub-${article.id}`}
                            className="mx-0"
                            title={replaced.description || "Artículo"}
                            category="General / Ferreteria"
                            variant={replaced.variant_type}
                            quantity={replaced.quantity}
                            unitLabel={replaced.unit?.label}
                            priority={replaced.priority}
                          >
                            {card}
                          </SubstitutionFlowItem>
                        );
                      }

                      return card;
                    })}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Diálogo PDF */}
        {openPdf && (
          <DownloadRequisitionPdfDialog
            req={{ id: data.id, order_number: data.order_number }}
            open={openPdf}
            onOpenChange={setOpenPdf}
          />
        )}

        {/* Diálogo prioridad */}
        {openPriority && (
          <UpdateRequisitionPriorityDialog
            req={{
              ...data,
              submission_date: data.submission_date ?? "",
              batch: data.batch ?? undefined,
              general_articles: data.general_articles ?? undefined,
            }}
            open={openPriority}
            setOpen={setOpenPriority}
            onSuccess={() => {
              void refetch();
            }}
          />
        )}

        {/* Confirmación de eliminación */}
        <Dialog
          open={openDelete}
          onOpenChange={(next) => {
            if (!deleteRequisition.isPending) {
              setOpenDelete(next);
              if (!next) setConfirmOrderNumber("");
            }
          }}
        >
          <FormDialogContent
            className="sm:max-w-md"
            tone="rose"
            icon={Trash2}
            title={`Eliminar solicitud #${order_number}`}
            description="Esta acción es irreversible y retirará la solicitud del sistema."
            footer={
              <>
                <DialogButton
                  tone="cancel"
                  disabled={deleteRequisition.isPending}
                  onClick={() => {
                    setOpenDelete(false);
                    setConfirmOrderNumber("");
                  }}
                >
                  Cancelar
                </DialogButton>
                <DialogButton
                  tone="danger"
                  icon={<Trash2 />}
                  busy={deleteRequisition.isPending}
                  disabled={!canConfirmDelete}
                  onClick={handleDelete}
                >
                  Eliminar definitivamente
                </DialogButton>
              </>
            }
          >
            <div className="space-y-4">
              {totalArticleCount > 0 && (
                <p className="text-sm text-muted-foreground">
                  Se eliminarán{" "}
                  <strong className="text-foreground">
                    {totalArticleCount}
                  </strong>{" "}
                  {totalArticleCount === 1
                    ? "artículo asociado"
                    : "artículos asociados"}
                  {batchArticleCount > 0 && generalArticleCount > 0 && (
                    <>
                      {" "}
                      ({batchArticleCount} por lote y {generalArticleCount}{" "}
                      generales)
                    </>
                  )}
                  , junto con su justificación, observaciones e imágenes
                  adjuntas.
                </p>
              )}

              <div className="flex gap-2.5 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3 text-sm text-rose-700 dark:text-rose-300">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>
                  Esta operación no se puede deshacer. Verifique que realmente
                  desea eliminar este registro antes de continuar.
                </span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-order-number" className="text-sm">
                  Escriba <strong>{order_number}</strong> para confirmar
                </Label>
                <Input
                  id="confirm-order-number"
                  value={confirmOrderNumber}
                  onChange={(event) =>
                    setConfirmOrderNumber(event.target.value.toUpperCase())
                  }
                  placeholder={order_number}
                  autoComplete="off"
                  className={cn(fieldClass, "uppercase")}
                />
              </div>
            </div>
          </FormDialogContent>
        </Dialog>

        <ImageViewer
          openImage={viewerImage}
          onClose={() => setViewerImage(null)}
        />
      </ContentLayout>
    </TooltipProvider>
  );
};

export default RequisitionPage;
