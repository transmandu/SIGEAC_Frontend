import { cn } from "@/lib/utils";
import { formatCalendarDate, formatInstant } from "@/lib/date";
import { format } from "date-fns";
import { es } from "date-fns/locale";

const QUOTE_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente",
  APPROVED: "Aprobada",
  REJECTED: "Rechazada",
};

export const statusLabel = (status?: string) =>
  QUOTE_STATUS_LABELS[status ?? ""] ?? status ?? "—";

export const statusBadgeCls = (status?: string) => {
  const approved = status === "APPROVED";
  const rejected = status === "REJECTED";
  const pending = status === "PENDING";

  return cn(
    "rounded-md border h-6 px-2.5 text-xs font-semibold transition-colors duration-150 cursor-default hover:scale-100 hover:translate-y-0 select-none",

    approved &&
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300",

    rejected &&
      "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:border-rose-400/35 dark:bg-rose-400/12 dark:text-rose-300",

    pending &&
      "border-yellow-500/35 bg-yellow-500/10 text-yellow-700 dark:border-yellow-400/35 dark:bg-yellow-400/12 dark:text-yellow-300",
  );
};

// `quote_date` es un instante (datetime): se lee en la zona de la compañía.
export const formatQuoteDate = (
  date: string | Date | null | undefined,
  timeZone: string,
): string => formatInstant(date, timeZone, "dd MMM yyyy", "—");
