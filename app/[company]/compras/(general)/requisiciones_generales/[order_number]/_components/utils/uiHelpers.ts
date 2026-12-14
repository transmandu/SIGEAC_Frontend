import { format } from "date-fns";
import { es } from "date-fns/locale";
import { formatCalendarDate, formatInstant } from "@/lib/date";

export const priorityLabel = (priority?: string) => {
  switch (priority) {
    case "LOW":
      return "Baja";
    case "MEDIUM":
      return "Media";
    case "HIGH":
      return "Alta";
    default:
      return "—";
  }
};

export const articleStatusUI = (status?: string) => {
  switch (status) {
    case "PENDING":
      return {
        label: "Pendiente",
        className:
          "border-yellow-500/35 bg-yellow-500/10 text-yellow-700 dark:border-yellow-400/35 dark:bg-yellow-400/12 dark:text-yellow-300 font-semibold select-none",
      };

    case "APPROVED":
      return {
        label: "Aprobado",
        className:
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300 font-semibold select-none",
      };

    case "PARTIAL":
      return {
        label: "Parcial",
        className:
          "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:border-amber-400/35 dark:bg-amber-400/12 dark:text-amber-300 font-semibold select-none",
      };

    case "REJECTED":
      return {
        label: "Rechazado",
        className:
          "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:border-rose-400/35 dark:bg-rose-400/12 dark:text-rose-300 font-semibold select-none",
      };

    default:
      return {
        label: "—",
        className: "font-semibold select-none",
      };
  }
};

export const requisitionStatusLabel = (status?: string) => {
  switch (status) {
    case "CREATED":
      return "Creada";
    case "RECEIVED":
      return "Recibida";
    case "IN_PROGRESS":
      return "En proceso";
    case "QUOTED":
      return "Cotizada";
    case "APPROVED":
      return "Aprobada";
    case "REJECTED":
      return "Rechazada";
    default:
      return status ?? "—";
  }
};

export const statusBadgeCls = (status?: string) => {
  const created = status === "CREATED";
  const received = status === "RECEIVED";
  const inProgress = status === "IN_PROGRESS";
  const quoted = status === "QUOTED";
  const approved = status === "APPROVED";

  return [
    "rounded-md border h-6 px-2.5 text-xs font-semibold transition-colors duration-150 hover:scale-100 hover:translate-y-0 select-none",
    created &&
      "border-slate-500/30 bg-slate-500/10 text-slate-700 hover:bg-slate-500/15 dark:border-slate-500/35 dark:bg-slate-500/15 dark:text-slate-200",
    received &&
      "border-sky-500/30 bg-sky-500/10 text-sky-700 hover:bg-sky-500/15 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300",
    inProgress &&
      "border-yellow-500/35 bg-yellow-500/10 text-yellow-700 hover:bg-yellow-500/15 dark:border-yellow-400/35 dark:bg-yellow-400/12 dark:text-yellow-300",
    quoted &&
      "border-amber-500/35 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:border-amber-400/35 dark:bg-amber-400/12 dark:text-amber-300",
    approved &&
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300",
    !created &&
      !received &&
      !inProgress &&
      !quoted &&
      !approved &&
      "border-rose-500/30 bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 dark:border-rose-400/35 dark:bg-rose-400/12 dark:text-rose-300",
  ]
    .filter(Boolean)
    .join(" ");
};

// Priority badge for the requisition detail page — identical shape to statusBadgeCls
export const priorityPageBadgeCls = (priority?: string) => {
  const low = priority === "LOW";
  const medium = priority === "MEDIUM";
  const high = priority === "HIGH";

  return [
    "inline-flex items-center justify-center whitespace-nowrap rounded-md border h-6 px-2.5 text-xs font-semibold transition-colors duration-150 hover:scale-100 hover:translate-y-0 select-none cursor-default",
    low &&
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300",
    medium &&
      "border-orange-500/35 bg-orange-500/10 text-orange-700 dark:border-orange-400/35 dark:bg-orange-400/12 dark:text-orange-300",
    high &&
      "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:border-rose-400/35 dark:bg-rose-400/12 dark:text-rose-300",
    !low &&
      !medium &&
      !high &&
      "border-slate-500/30 bg-slate-500/10 text-muted-foreground dark:border-slate-500/35",
  ]
    .filter(Boolean)
    .join(" ");
};

// Priority badge for article cards — matches articleStatusUI className pattern
export const priorityCardBadgeCls = (
  priority?: string,
): { label: string; className: string } => {
  const base = "select-none";
  switch (priority) {
    case "LOW":
      return {
        label: "Baja",
        className: `${base} border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 dark:hover:text-emerald-200`,
      };
    case "MEDIUM":
      return {
        label: "Media",
        className: `${base} border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300 hover:bg-orange-500/15 dark:hover:text-orange-200`,
      };
    case "HIGH":
      return {
        label: "Alta",
        className: `${base} border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300 hover:bg-red-500/15 dark:hover:text-red-200`,
      };
    default:
      return {
        label: "—",
        className: `${base} border-slate-500/30 bg-slate-500/10 text-muted-foreground`,
      };
  }
};

export const requisitionTypeLabel = (type?: string) => {
  switch (type) {
    case "AERONAUTICAL":
      return "material aeronáutico";

    default:
      return "uso general";
  }
};

// `submission_date` es un instante (datetime): se lee en la zona de la compañía.
export const formatSolicitudDate = (
  date: string | Date | null | undefined,
  timeZone: string,
): string => formatInstant(date, timeZone, "dd MMM yyyy", "—");
