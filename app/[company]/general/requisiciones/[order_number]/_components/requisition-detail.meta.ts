import {
  CheckCircle2,
  CreditCard,
  PackageCheck,
  PackageOpen,
  Truck,
} from "lucide-react";
import type { ArticleLifecycleStage } from "@/types/purchase";

export const RECEPTION_ROLES = [
  "SUPERUSER",
  "JEFE_ALMACEN",
  "ANALISTA_ALMACEN",
];
export const HOVER_OPEN_DELAY_MS = 180;
export const HOVER_CLOSE_DELAY_MS = 160;

export const REQUISITION_STATUS_META: Record<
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

export const ARTICLE_STATUS_META: Record<
  string,
  { label: string; cls: string }
> = {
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

export const LIFECYCLE_META: Record<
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

export const PRIORITY_BADGE_META: Record<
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

export const TYPE_SUBTITLE: Record<string, string> = {
  AERONAUTICAL: "Aeronáutica",
  GENERAL: "General",
};

export const toImageSrc = (raw?: string | null) => {
  if (!raw) return null;
  return raw.startsWith("data:image") ? raw : `data:image/jpeg;base64,${raw}`;
};

export const getBatchArticles = <T,>(
  batch: { batch_articles?: T[] | T | null } | null | undefined,
): T[] => {
  if (Array.isArray(batch?.batch_articles)) return batch.batch_articles;
  return batch?.batch_articles ? [batch.batch_articles] : [];
};
