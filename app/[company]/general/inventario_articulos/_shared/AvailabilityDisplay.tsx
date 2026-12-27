"use client";

import { TagBadge } from "@/components/misc/TagBadge";
import { statusDisplay } from "@/lib/warehouse/statuses";
import { formatQuantity } from "@/lib/utils";
import { formatGroupedAvailabilityLabel } from "@/app/[company]/general/inventario_articulos/_lib/inventory-grouping-rules";

interface AvailabilityDisplayProps {
  /** Cantidad disponible en stock. */
  quantity: number;
  /** Unidad de medida (relevante para consumibles y generales). */
  unit?: string | null;
  /** Estado interno del artículo (motivo de indisponibilidad cuando stock <= 0). */
  status?: string | null;
  /** Categoría aeronáutica (`CONSUMABLE`, `COMPONENT`, `PART`, `TOOL`). */
  category?: string | null;
  /** Cuando es true (Mantenimiento operativo), oculta el motivo y muestra solo Disponible / No disponible. */
  simpleOnly?: boolean;
  /** Para filas agrupadas: cantidad disponible en stock dentro del grupo. */
  groupedCount?: number | null;
}

/**
 * Disponibilidad uniforme según la Guía Maestra:
 * - Un único componente de etiqueta (`TagBadge`) con ancho mínimo simétrico
 *   (`min-w-28 justify-center`) para alinear toda la columna.
 * - Solo dos tonos semánticos (`emerald` disponible, `rose` no disponible) y,
 *   cuando aplica mostrar el motivo (`!simpleOnly`), un segundo `TagBadge`
 *   neutro en `slate` (gris) con el estado del artículo en inglés y mayúsculas
 *   (excepción normativa de almacén/inventario), sin mezclar estilos ni colores.
 */
export function AvailabilityDisplay({
  quantity,
  unit,
  status,
  category,
  simpleOnly = false,
  groupedCount = null,
}: AvailabilityDisplayProps) {
  if (groupedCount !== null) {
    const grouped = formatGroupedAvailabilityLabel(groupedCount);

    return (
      <div className="flex justify-center">
        <TagBadge
          tone={grouped.isAvailable ? "emerald" : "rose"}
          className="min-w-28 justify-center tabular-nums"
        >
          {grouped.label}
        </TagBadge>
      </div>
    );
  }

  const available = Number(quantity ?? 0);
  const isEntity =
    category === "COMPONENT" || category === "PART" || category === "TOOL";

  if (available > 0) {
    return (
      <div className="flex justify-center">
        <TagBadge tone="emerald" className="min-w-28 justify-center tabular-nums">
          {isEntity
            ? "Disponible"
            : `${formatQuantity(available)} ${unit || "u"}`}
        </TagBadge>
      </div>
    );
  }

  const normalizedStatus = status?.trim().toUpperCase();
  const reasonLabel =
    !simpleOnly && normalizedStatus && normalizedStatus !== "STORED"
      ? statusDisplay(normalizedStatus)
      : null;

  return (
    <div className="flex flex-col items-center gap-1">
      <TagBadge tone="rose" className="min-w-28 justify-center">
        No disponible
      </TagBadge>
      {reasonLabel && (
        <TagBadge tone="slate" className="min-w-28 justify-center">
          {reasonLabel}
        </TagBadge>
      )}
    </div>
  );
}
