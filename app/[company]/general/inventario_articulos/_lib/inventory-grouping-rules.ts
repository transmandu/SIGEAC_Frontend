import type { CompanyInventoryArticle } from "@/types/inventory";

/**
 * Reglas propias de ordenamiento y resumen de unidades agrupadas para el bloque
 * `general/inventario_articulos`, desacopladas de `lib/warehouse/statuses.ts`
 * para que cualquier ajuste futuro por gran módulo o rol no afecte a Almacén.
 */
const GENERAL_INVENTORY_STATUS_RANK: Record<string, number> = {
  STORED: 0,
  INTOOLBOX: 1,
  RESERVED: 2,

  INCOMING: 10,
  CHECKING: 11,
  RECEPTION: 12,
  WAITING_FOR_FORMAT: 13,
  WAITING_TO_LOCATE: 14,
  TO_DETERMINATE: 15,

  QUARANTINE: 20,
  PENDING_REINSPECTION: 21,

  TRANSIT: 30,
  IN_TRANSFER: 31,
  INUSE: 32,
  MAINTENANCE: 33,
  SAFEKEEPING: 34,
  SHELTERED: 35,

  DISPATCHED: 40,
  DISPOSED: 41,
  MERGED: 42,
};

const UNKNOWN_RANK = 25;

export function inventoryUnitStatusRank(status?: string | null): number {
  const key = String(status ?? "")
    .trim()
    .toUpperCase();
  return GENERAL_INVENTORY_STATUS_RANK[key] ?? UNKNOWN_RANK;
}

export function isInventoryUnitAvailable(
  unit: Pick<CompanyInventoryArticle, "status" | "available_quantity">,
): boolean {
  const status = String(unit.status ?? "")
    .trim()
    .toUpperCase();
  return status === "STORED" && Number(unit.available_quantity ?? 0) > 0;
}

/**
 * Ordena las unidades de un Part Number agrupado en `general/inventario_articulos`:
 * 1. Disponibles en stock (`STORED` con cantidad > 0) primero.
 * 2. Resto por prioridad operativa (en proceso → cuarentena → fuera → despachado).
 * 3. Desempate natural por serial / lote.
 */
export function sortGroupedInventoryUnits(
  units: readonly CompanyInventoryArticle[],
): CompanyInventoryArticle[] {
  return [...units].sort((a, b) => {
    const availDiff =
      Number(isInventoryUnitAvailable(b)) - Number(isInventoryUnitAvailable(a));
    if (availDiff !== 0) return availDiff;

    const rankDiff =
      inventoryUnitStatusRank(a.status) - inventoryUnitStatusRank(b.status);
    if (rankDiff !== 0) return rankDiff;

    const codeA = (a.serial || a.lot_number || "").trim();
    const codeB = (b.serial || b.lot_number || "").trim();
    return codeA.localeCompare(codeB, "es", {
      numeric: true,
      sensitivity: "base",
    });
  });
}

/**
 * Etiqueta limpia (siempre 1 solo badge) para la columna Disponibilidad en
 * filas agrupadas. El conteo `en stock / total` vive en el botón de unidades
 * para no saturar la columna de disponibilidad con badges extra.
 */
export function formatGroupedAvailabilityLabel(availableCount: number): {
  label: string;
  isAvailable: boolean;
} {
  const available = Math.max(0, Number(availableCount ?? 0));

  if (available > 0) {
    return {
      label: `${available} ${available === 1 ? "disponible" : "disponibles"}`,
      isAvailable: true,
    };
  }

  return {
    label: "No disponible",
    isAvailable: false,
  };
}

/**
 * Texto corto para el botón de agrupación (`Unidades`):
 * - Modo detallado (Calidad, Ingeniería, Planificación, Compras): siempre `en stock / total` (p. ej. `5 / 5`, `2 / 5`, `0 / 5`).
 * - Modo simple (Mantenimiento operativo): solo la cantidad disponible (`5`).
 */
export function formatGroupedUnitsButtonCounter(
  availableCount: number,
  totalCount: number,
  simpleOnly: boolean,
): string {
  const available = Math.max(0, Number(availableCount ?? 0));
  const total = Math.max(available, Number(totalCount ?? 0));

  if (!simpleOnly) {
    return `${available} / ${total}`;
  }

  return String(available);
}
