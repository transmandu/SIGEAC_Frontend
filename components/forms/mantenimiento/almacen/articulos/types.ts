import { z, type RefinementCtx } from "zod";

import type { Article, ArticleDimension, Batch, Convertion } from "@/types";

/**
 * Quién compró el artículo. Dos valores a propósito: la pregunta que el almacén
 * responde con certeza al registrar es binaria. El caso concreto detrás de
 * `OTHER` —sacado de una aeronave, de un tercero en custodia— se escribe en la
 * justificación.
 */
export const ARTICLE_SOURCES = ["COMPANY_PURCHASE", "OTHER"] as const;

export const sourceLabel = (source?: string) =>
  ({
    COMPANY_PURCHASE: "Compra de la empresa",
    OTHER: "Otra procedencia",
  })[source ?? ""] ?? "Sin declarar";

/**
 * Exige la justificación cuando el artículo no lo compró la empresa: es el
 * único lugar donde queda escrito de dónde vino.
 *
 * Vive aquí porque las cuatro categorías comparten la regla, y el backend la
 * valida igual (`required_if:source,OTHER`).
 */
export const requireSourceJustification = (
  values: { source?: string; justification?: string },
  ctx: RefinementCtx,
) => {
  if (values.source === "OTHER" && !values.justification?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["justification"],
      message: "Indica de dónde viene el artículo si no lo compró la empresa.",
    });
  }
};

/**
 * Nombre con que se cita cada campo en el aviso de "datos por corregir" y al
 * marcar un rechazo del servidor. Cada categoría aporta el rótulo de su
 * descripción y los campos que solo ella tiene.
 */
export const articleFieldLabels = (
  batchLabel: string,
  extra: Record<string, string> = {},
): Record<string, string> => ({
  part_number: "Nro. de parte",
  alternative_part_number: "Nros. de parte alternos",
  batch_id: batchLabel,
  manufacturer_id: "Fabricante",
  serial: "Serial",
  source: "Procedencia",
  justification: "¿De dónde viene?",
  image: "Imagen",
  ...extra,
});

/**
 * Destino del artículo recién recepcionado, elegido con casillas del propio
 * formulario. Antes cada destino tenía su ruta y su copia del formulario.
 */
export interface ArticleDestination {
  /** Compras confirmará si el artículo pertenece a la empresa. */
  destination_unknown?: boolean;
  /** Salta la inspección y entra directo al inventario. */
  goes_to_inventory?: boolean;
}

/**
 * Artículo en edición.
 *
 * Unifica las dos definiciones que convivían (una por carpeta de formularios);
 * diferían en campos sueltos —`aircraft_id`, `model`, `purchase_order_*`— según
 * cuál se hubiera tocado por última vez.
 */
export interface EditingArticle extends Article {
  batch: Batch;
  tool?: {
    id: number;
    serial: string;
    isSpecial: boolean;
    needs_calibration: boolean;
    calibration_date?: string;
    next_calibration?: string | number;
    article_id: number;
    model?: string;
  };
  partComponent?: {
    id: number;
    article_id: string;
    aircraft_id?: string;
    expiration_date?: string | null;
    fabrication_date: string | null;
    hour_date: string | null;
    cycle_date: string | null;
    calendary_date: string | null;
    life_limit_part_calendar?: string;
    life_limit_part_hours?: string | number;
    life_limit_part_cycles?: string | number;
    hard_time_calendar?: string;
    hard_time_hours?: string | number;
    hard_time_cycles?: string | number;
    shelf_life?: number;
    shelf_life_unit?: string;
  };
  consumable?: {
    lot_number?: string;
    expiration_date: string;
    fabrication_date: string | null;
    quantity?: number;
    is_managed?: boolean | string | number;
    shelf_life?: string | null;
    primary_unit_id: string;
    conversions: Convertion[];
    /** Presente si el consumible se mide por dimensiones. */
    dimension?: ArticleDimension | null;
  };
  has_documentation?: boolean;
  reception_date?: string | null;
  purchase_order_id?: number | null;
  purchase_order_number?: string | null;
  /** Número de la requisición de origen: purchase_order -> quote_order -> requisition_order. */
  requisition_order_number?: string | null;
  /** Datos de recepción/procedencia (ArticleDetail) expuestos planos por GET /article/{id}. */
  source?: (typeof ARTICLE_SOURCES)[number] | null;
  sender?: string | null;
  origin?: string | null;
  destination?: string | null;
  justification?: string | null;
  /** Elegibilidad para cambiar el tipo/categoría del artículo en edición. */
  category_change?: {
    allowed: boolean;
    can_manage: boolean;
    blocked_reason: string | null;
    split_blocked_reason?: string | null;
    batch_other_articles_count: number;
  } | null;
}

/**
 * Props que comparten los formularios de artículo por lote.
 *
 * No llevan título: el encabezado lo pone la página o el diálogo que los monta,
 * que es quien sabe en qué flujo está el usuario.
 */
export interface ArticleFormProps {
  initialData?: EditingArticle;
  isEditing?: boolean;
  /** Al editar: reemplaza la redirección post-guardado (útil dentro de diálogos). */
  onEditSuccess?: () => void;
  /**
   * Reemplaza el comportamiento del botón Cancelar, que por defecto retrocede
   * en el historial. Dentro de un diálogo eso es incorrecto: no hay página que
   * abandonar y el retroceso saca al usuario de su módulo —compras acababa en
   * una ruta de almacén a la que no tiene acceso—, así que quien lo monta pasa
   * el cierre del diálogo.
   */
  onCancel?: () => void;
  /** Rótulo del botón de guardado, para flujos que no son ingresar al almacén. */
  submitLabel?: string;
  /**
   * Oculta el bloque de acciones y notifica el estado del formulario. Lo usan
   * los flujos que lo embeben en un diálogo y montan el botón en el footer,
   * fuera del área desplazable, disparando el submit por `requestSubmit()`.
   */
  onStateChange?: (state: { busy: boolean; canSave: boolean }) => void;
  /**
   * Pide confirmar en una vista previa antes de guardar.
   *
   * Solo lo activan los dos flujos que son el alta y la edición formales del
   * artículo —recepción administrativa y gestión de inventario—. Los demás
   * (cuarentena, tránsito, confirmación de ingeniería) editan un aspecto
   * puntual dentro de un flujo que ya tiene su propia confirmación, y ahí el
   * paso extra solo estorba.
   */
  showPreview?: boolean;
  /**
   * Nueva categoría destino cuando el usuario cambia el tipo de artículo en
   * edición. Viaja como `target_category` en el update y habilita el guardado
   * incluso si no se tocaron otros campos.
   */
  targetCategory?: string;
  /**
   * Cuando un consumible con cantidad entera N >= 2 cambia a un tipo unitario,
   * exige capturar exactamente N seriales distintos para dividirlo en N unidades.
   */
  requiredSerialCount?: number;
  /** Bloquea el guardado cuando la conversión elegida no es válida (p. ej. cantidad fraccionaria). */
  categoryChangeBlocked?: boolean;
}

/**
 * Estado con que nace el artículo, según lo que marque el usuario.
 *
 * Sin casillas sigue el camino normal: recepción y luego inspección. Las dos
 * casillas son excluyentes entre sí y desvían ese camino; indeterminado gana,
 * porque mientras no se sepa de quién es el artículo no puede almacenarse.
 *
 * Antes esto vivía repartido en ocho copias y tres lo resolvían mal: el
 * ingreso directo de parte ignoraba la casilla, la recepción de herramienta
 * mandaba a CHECKING y la de parte a INCOMING.
 */
export const statusForDestination = ({
  destination_unknown,
  goes_to_inventory,
}: ArticleDestination): string => {
  if (destination_unknown) return "TO_DETERMINATE";
  // Provisional: pasará a STORED cuando el ingreso quede validado. No es
  // WAITING_TO_LOCATE porque el formulario ya captura la ubicación.
  if (goes_to_inventory) return "CHECKING";

  return "RECEPTION";
};
