import { ARTICLE_CATEGORIES } from "./ArticleCategoryPicker";
import type { EditingArticle } from "./types";

export const AERONAUTICAL_CATEGORIES = ARTICLE_CATEGORIES.filter(
  (item) => item.value !== "GENERAL",
);

export const CATEGORY_LABELS: Record<string, string> = {
  COMPONENT: "Componente",
  PART: "Parte",
  CONSUMABLE: "Consumible",
  TOOL: "Herramienta",
};

const hasText = (value?: string | number | null): boolean =>
  value !== null && value !== undefined && String(value).trim() !== "";

/**
 * Construye una copia de `initialData` adaptada a la categoría destino para
 * conservar todos los datos compatibles al cambiar de tipo en el formulario
 * (incluido el traspaso bidireccional serial <-> número de lote y las fechas
 * de fabricación/caducidad entre parte/componente y consumible).
 */
export function buildConvertedInitialData(
  initialData: EditingArticle,
  fromCategory: string,
  toCategory: string,
): EditingArticle {
  const from = fromCategory.toUpperCase();
  const to = toCategory.toUpperCase();

  if (from === to) return initialData;

  const existingSerial = Array.isArray(initialData.serial)
    ? initialData.serial[0]
    : initialData.serial;
  const existingLot = initialData.consumable?.lot_number;
  const sharedIdentifier =
    from === "CONSUMABLE"
      ? (existingLot ?? existingSerial ?? "")
      : (existingSerial ?? existingLot ?? "");

  const sharedFabDate =
    from === "CONSUMABLE"
      ? (initialData.consumable?.fabrication_date ?? null)
      : (initialData.partComponent?.fabrication_date ?? null);
  const sharedExpDate =
    from === "CONSUMABLE"
      ? (initialData.consumable?.expiration_date ?? null)
      : (initialData.partComponent?.expiration_date ?? null);

  if (to === "CONSUMABLE") {
    return {
      ...initialData,
      consumable: {
        lot_number: sharedIdentifier || undefined,
        fabrication_date: sharedFabDate,
        expiration_date: sharedExpDate ?? "",
        quantity: initialData.consumable?.quantity ?? 1,
        shelf_life: null,
        primary_unit_id: initialData.consumable?.primary_unit_id ?? "",
        conversions: initialData.consumable?.conversions ?? [],
        dimension: null,
      },
    };
  }

  if (to === "COMPONENT" || to === "PART") {
    const keepPartData = from === "COMPONENT" || from === "PART";

    return {
      ...initialData,
      serial: sharedIdentifier,
      partComponent: keepPartData
        ? initialData.partComponent
        : {
            id: 0,
            article_id: String(initialData.id),
            fabrication_date: sharedFabDate,
            expiration_date: sharedExpDate,
            hour_date: null,
            cycle_date: null,
            calendary_date: null,
          },
    };
  }

  // to === "TOOL"
  return {
    ...initialData,
    serial: sharedIdentifier,
    tool: initialData.tool,
  };
}

export interface ConsumableSplitInfo {
  /** Cantidad del consumible no es entera (ej. 2.5): bloquea el paso a tipo unitario. */
  isFractional: boolean;
  /** Cantidad cruda del consumible. */
  rawQuantity: number;
  /** Cuántos artículos individuales nacerán (>= 2 exige esa cantidad de seriales). */
  splitCount: number;
}

/**
 * Evalúa si convertir un consumible a un tipo unitario (Componente, Parte o
 * Herramienta) requiere dividirlo en múltiples unidades con sus seriales o si
 * está bloqueado por tener una cantidad fraccionaria.
 */
export function getConsumableSplitInfo(
  initialData: EditingArticle,
  fromCategory: string,
  toCategory: string,
): ConsumableSplitInfo {
  const from = fromCategory.toUpperCase();
  const to = toCategory.toUpperCase();

  if (from !== "CONSUMABLE" || to === "CONSUMABLE") {
    return { isFractional: false, rawQuantity: 1, splitCount: 1 };
  }

  const rawQty = Number(initialData.consumable?.quantity ?? 1);
  if (!Number.isFinite(rawQty)) {
    return { isFractional: false, rawQuantity: 1, splitCount: 1 };
  }

  const rounded = Math.round(rawQty);
  if (Math.abs(rawQty - rounded) > 0.0001) {
    return { isFractional: true, rawQuantity: rawQty, splitCount: 1 };
  }

  return {
    isFractional: false,
    rawQuantity: rawQty,
    splitCount: Math.max(1, rounded),
  };
}

/**
 * Valida la lista de seriales cuando se divide un consumible de N >= 2 unidades.
 * Devuelve el mensaje de error si no cumple, o `null` si es válida.
 */
export function validateSplitSerials(
  serials: string[],
  requiredCount: number,
): string | null {
  const cleaned = serials.map((s) => s.trim()).filter(Boolean);

  if (cleaned.length !== requiredCount) {
    return `Debe ingresar exactamente ${requiredCount} seriales (uno por cada unidad del consumible).`;
  }

  const unique = new Set(cleaned.map((s) => s.toUpperCase()));
  if (unique.size !== requiredCount) {
    return `Los ${requiredCount} seriales deben ser distintos entre sí.`;
  }

  return null;
}

/**
 * Devuelve la lista exacta de datos exclusivos que se perderían al guardar el
 * cambio de `fromCategory` a `toCategory`. Si el artículo no tiene información
 * cargada en ninguno de esos campos, retorna un arreglo vacío (y no se muestra
 * advertencia de pérdida de datos).
 */
export function computeCategoryChangeLosses(
  initialData: EditingArticle,
  fromCategory: string,
  toCategory: string,
): string[] {
  const from = fromCategory.toUpperCase();
  const to = toCategory.toUpperCase();

  if (from === to) return [];

  const losses: string[] = [];

  if (from === "COMPONENT" || from === "PART") {
    const pc = initialData.partComponent;

    if (from === "COMPONENT") {
      if (hasText(pc?.aircraft_id)) {
        losses.push("Aeronave asignada");
      }
      if (
        hasText(pc?.life_limit_part_hours) ||
        hasText(pc?.life_limit_part_cycles) ||
        hasText(pc?.life_limit_part_calendar)
      ) {
        losses.push("Límite de vida (Life Limit)");
      }
      if (
        hasText(pc?.hard_time_hours) ||
        hasText(pc?.hard_time_cycles) ||
        hasText(pc?.hard_time_calendar)
      ) {
        losses.push("Hard Time");
      }
    }

    if (to === "CONSUMABLE" || to === "TOOL") {
      if (hasText(initialData.ata_code)) {
        losses.push("Código ATA");
      }
      if (hasText(pc?.shelf_life)) {
        losses.push("Shelf Life");
      }
    }

    if (to === "TOOL") {
      if (initialData.condition?.id) {
        losses.push("Condición");
      }
      if (hasText(pc?.fabrication_date)) {
        losses.push("Fecha de fabricación");
      }
      if (hasText(pc?.expiration_date)) {
        losses.push("Fecha de vencimiento");
      }
    }
  } else if (from === "CONSUMABLE") {
    const cons = initialData.consumable;

    if ((cons?.conversions?.length ?? 0) > 0) {
      losses.push("Equivalencias de unidad");
    }
    if (cons?.dimension) {
      losses.push("Perfil dimensional");
    }
    if (hasText(cons?.shelf_life)) {
      losses.push("Shelf Life");
    }

    if (to === "TOOL") {
      if (initialData.condition?.id) {
        losses.push("Condición");
      }
      if (hasText(cons?.fabrication_date)) {
        losses.push("Fecha de fabricación");
      }
      if (hasText(cons?.expiration_date)) {
        losses.push("Fecha de caducidad");
      }
    }
  } else if (from === "TOOL") {
    const tool = initialData.tool;

    if (hasText(tool?.model)) {
      losses.push("Modelo de herramienta");
    }
    if (tool?.needs_calibration) {
      losses.push("Configuración de calibración");
    }
    if (hasText(tool?.calibration_date)) {
      losses.push("Fecha de calibración");
    }
    if (hasText(tool?.next_calibration)) {
      losses.push("Periodo de calibración");
    }
  }

  return losses;
}
