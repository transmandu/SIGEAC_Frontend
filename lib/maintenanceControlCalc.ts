import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { calendarDayNumber, companyNow } from "@/lib/date";
import { formatNumber } from "@/lib/formatNumber";
import {
  ComputedMaintenanceInterval,
  MaintenanceControlItemComputed,
  MaintenanceCountingMethod,
  MaintenanceItemStatus,
  MaintenanceProvider,
} from "@/types";

// Reexport: varios consumidores ya importan el tipo de estado desde acá.
// NONE = el ítem no tiene cumplimiento vigente: sin reloj, no hay estado que afirmar.
export type ItemStatus = MaintenanceItemStatus | "NONE";

export const NEVER_PERFORMED_LABEL = "A realizar";

/**
 * Las mismas 4 franjas en todos lados que muestran estado de un ítem (tabla
 * de gestión, snapshot histórico): color y qué significan en texto llano.
 * Vivía duplicado como const local de la página de detalle.
 */
export const STATUS_META: Record<
  ItemStatus,
  {
    label: string;
    dot: string;
    /** Borde del mismo color: el punto hueco de un ítem en alerta pero aún lejano. */
    ring: string;
    text: string;
    row: string;
  }
> = {
  OK: {
    label: "Vigente",
    dot: "bg-emerald-500",
    ring: "border-emerald-500",
    text: "text-emerald-700 dark:text-emerald-400",
    row: "",
  },
  WARNING: {
    label: "Alerta temprana",
    dot: "bg-amber-500",
    ring: "border-amber-500",
    text: "text-amber-700 dark:text-amber-400",
    row: "bg-amber-500/[0.04]",
  },
  CRITICAL: {
    label: "Crítico",
    dot: "bg-orange-500",
    ring: "border-orange-500",
    text: "text-orange-700 dark:text-orange-400",
    row: "bg-orange-500/[0.04]",
  },
  OVERDUE: {
    label: "Vencido",
    dot: "bg-red-600",
    ring: "border-red-600",
    text: "text-red-700 dark:text-red-400",
    row: "bg-red-600/[0.04]",
  },
  NONE: {
    label: "Sin cumplimiento vigente",
    dot: "bg-slate-400",
    ring: "border-slate-400",
    text: "text-muted-foreground",
    row: "",
  },
};

/** Cómo se llama «en alerta pero con el vencimiento aún lejos», para leyendas y tooltips. */
export const FAR_LABEL = "lejano";

export interface SingleLimitResult {
  unit: MaintenanceCountingMethod;
  frequency: string;
  applied?: string;
  next: string;
  remaining: string;
  estimate: string;
  status: ItemStatus;
}

export interface ComputedMaintenanceItem {
  frequency: string;
  applied: string;
  appliedSub?: string;
  /**
   * "Aplicada" para mostrar: si el ítem se mide por horas o ciclos, lo
   * principal es la lectura con que se aplicó (es lo que el usuario compara
   * con el contador) y la fecha va debajo; por calendario, la fecha sola.
   */
  appliedPrimary: string;
  appliedSecondary?: string;
  next: string;
  remaining: string;
  estimate: string;
  /**
   * "en 69 días" hasta el vencimiento estimado de un límite en horas o ciclos;
   * null sin estimación, ya vencido o en días (ahí el remanente ya son días).
   */
  estimateIn: string | null;
  status: ItemStatus;
  /**
   * En alerta (alerta temprana o crítico por remanente) pero con el vencimiento
   * estimado más allá de la anticipación de la compañía: todavía no hay que
   * actuar. El color no cambia; se dibuja con el punto hueco.
   */
  far: boolean;
  providerName: string;
  /** Nunca realizado ("A realizar"): `providerName` es la etiqueta, no una entidad. */
  neverPerformed?: boolean;
  /**
   * Intervalos adicionales ("lo que ocurra primero" — ej. 6000 Hrs Ó 1825
   * Días Ó 3000 Ciclos): mismas cinco piezas que el intervalo principal, uno
   * por cada intervalo extra que declaró el ítem.
   */
  extras: SingleLimitResult[];
}

const UNIT_LABEL: Record<string, string> = {
  HOURS: "Horas",
  CYCLES: "Ciclos",
  DAYS: "Días",
};
export const UNIT_SHORT: Record<string, string> = {
  HOURS: "hrs",
  CYCLES: "cic",
  DAYS: "días",
};

// Punto para los miles y coma para los decimales (17.970,81), con los ceros
// sobrantes recortados (26.739, no 26.739,00): ver lib/formatNumber.ts.
export const fmtNumber = (value: number) => formatNumber(value);
export const fmtDate = (date: Date) =>
  format(date, "dd/MM/yyyy", { locale: es });

/**
 * Traduce UN intervalo ya calculado por el backend (MaintenanceControlCalculator)
 * a las cinco piezas que muestra la tabla. Puramente presentación: la
 * aritmética (próximo/remanente/estimación/estado) ya vino resuelta —
 * antes vivía acá y duplicada a medias en
 * MaintenanceControlFormPdfService::buildRow(), con riesgo real de que
 * divergieran.
 */
function formatInterval(
  interval: ComputedMaintenanceInterval,
): SingleLimitResult {
  const unit = interval.counting_method;
  const frequency = `${fmtNumber(Number(interval.limit_value))} ${UNIT_LABEL[unit]}`;

  if (unit === "DAYS") {
    const remainingDays = interval.remaining_value;
    return {
      unit,
      frequency,
      next: interval.next_date ? fmtDate(parseISO(interval.next_date)) : "—",
      remaining:
        remainingDays === null
          ? "—"
          : remainingDays < 0
            ? `Vencido hace ${Math.abs(remainingDays)} días`
            : `${remainingDays} días`,
      estimate: "—",
      status: interval.status ?? "OK",
    };
  }

  const applied =
    interval.applied_value !== null && interval.applied_value !== undefined
      ? `${fmtNumber(Number(interval.applied_value))} ${UNIT_SHORT[unit]}`
      : undefined;

  if (interval.remaining_value === null || interval.next_value === null) {
    // No debería pasar (el formulario exige lectura inicial en horas/ciclos),
    // pero sin el dato no hay con qué mostrar próximo/remanente. El backend
    // manda status null en ese caso: no cuenta para el estado del ítem.
    return {
      unit,
      frequency,
      applied,
      next: "—",
      remaining: "Falta lectura inicial",
      estimate: "—",
      status: interval.status ?? "OK",
    };
  }

  return {
    unit,
    frequency,
    applied,
    next: `${fmtNumber(interval.next_value)} ${UNIT_SHORT[unit]}`,
    remaining:
      interval.remaining_value < 0
        ? `Vencido (${fmtNumber(Math.abs(interval.remaining_value))} ${UNIT_SHORT[unit]})`
        : `${fmtNumber(interval.remaining_value)} ${UNIT_SHORT[unit]}`,
    // Ya vencido no se estima nada hacia adelante (el backend manda
    // estimate_date null ahí), y sin vuelos recientes tampoco hay promedio
    // con qué proyectar: son dos "sin estimación" distintos.
    estimate: interval.estimate_date
      ? fmtDate(parseISO(interval.estimate_date))
      : interval.remaining_value < 0
        ? "—"
        : "Sin vuelos en los últimos 30 días",
    status: interval.status ?? "OK",
  };
}

/**
 * Traduce un certificado/servicio a lo que se muestra en el page de gestión:
 * Frecuencia, Aplicada, Próximo, Remanente y Estimación. Todo el cálculo
 * (incluido el estado combinado de varios intervalos, "lo que ocurra
 * primero") ya viene resuelto en `item.computed` desde el backend — acá solo
 * se formatea para pantalla.
 */
/**
 * Solo lo que hace falta para formatear: lo cumplen MaintenanceControlItem,
 * MaintenanceControlSnapshotItem (estado a una fecha pasada) y
 * ComponentControlItem — el `computed` es el mismo para los tres.
 */
type ComputableItem = {
  computed?: MaintenanceControlItemComputed | null;
  current_compliance?: {
    maintenance_provider?: MaintenanceProvider | null;
  } | null;
  maintenance_provider?: MaintenanceProvider | null;
};

export function computeMaintenanceItem(
  item: ComputableItem,
): ComputedMaintenanceItem {
  const computed = item.computed;
  const current = item.current_compliance;

  // Sin cumplimiento vigente el backend no calcula nada (computed null): el
  // ítem no tiene reloj hasta que se inicie uno.
  if (!computed) {
    return {
      frequency: "—",
      applied: "—",
      appliedPrimary: "—",
      next: "—",
      remaining: "Sin cumplimiento vigente",
      estimate: "—",
      estimateIn: null,
      status: "NONE",
      far: false,
      providerName:
        current?.maintenance_provider?.name ??
        item.maintenance_provider?.name ??
        "—",
      extras: [],
    };
  }

  const [primaryInterval, ...extraIntervals] = computed.intervals;
  const primary = formatInterval(primaryInterval);
  const extras = extraIntervals.map(formatInterval);

  // Sin fecha de inicio conocida (ítem por horas o ciclos) solo hay lectura.
  const appliedDate = computed.applied_date
    ? fmtDate(parseISO(computed.applied_date))
    : "—";
  const hasAppliedDate = computed.applied_date !== null;
  const appliedReading =
    computed.applied_value !== null && computed.applied_unit
      ? `${fmtNumber(computed.applied_value)} ${UNIT_SHORT[computed.applied_unit]}`
      : undefined;

  return {
    ...primary,
    applied: appliedDate,
    appliedSub: appliedReading,
    appliedPrimary: appliedReading ?? appliedDate,
    appliedSecondary:
      appliedReading && hasAppliedDate ? appliedDate : undefined,
    providerName: computed.never_performed
      ? NEVER_PERFORMED_LABEL
      : (computed.provider_name ?? "—"),
    neverPerformed: computed.never_performed ?? false,
    status: computed.status,
    estimateIn:
      primaryInterval.counting_method !== "DAYS" &&
      primaryInterval.estimate_date
        ? daysUntilLabel(primaryInterval.estimate_date)
        : null,
    far:
      (computed.status === "WARNING" || computed.status === "CRITICAL") &&
      computed.alert_status === "OK",
    extras,
  };
}

/** Alerta ahora: en alerta temprana, crítico o vencido, y no «lejano». */
export const isAlerting = (
  item: Pick<ComputedMaintenanceItem, "status" | "far">,
) =>
  !item.far &&
  (item.status === "WARNING" ||
    item.status === "CRITICAL" ||
    item.status === "OVERDUE");

/** "en 69 días" desde hoy (en la zona de la compañía) hasta un día "yyyy-MM-dd". */
function daysUntilLabel(day: string): string {
  const days =
    calendarDayNumber(day) -
    calendarDayNumber(format(companyNow(), "yyyy-MM-dd"));

  if (days <= 0) return "hoy";
  return days === 1 ? "en 1 día" : `en ${fmtNumber(days)} días`;
}
