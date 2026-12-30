import type { ArticleDocumentRequirementSummary } from "@/types";

/**
 * Contratos de las colas de trabajo de artículos por estado. Son de una
 * sede: el backend exige que el usuario opere en ella. La descripción de un
 * artículo aeronáutico es el nombre de su renglón (`batch.name`).
 */
export interface QueueArticleBase {
  id: number;
  part_number: string;
  alternative_part_number: string[];
  is_pma?: boolean;
  oem_part_number?: string | null;
  pma_part_numbers?: string[];
  serial: string | null;
  ata_code: string | null;
  status: string;
  batch: {
    id: number;
    name: string;
    category: string;
    warehouse: {
      id: number;
      name: string;
      location: {
        id: number;
        address: string | null;
        cod_iata: string | null;
      } | null;
    } | null;
  } | null;
}

/**
 * Motivo por el que un artículo no puede pasar a incoming. El backend los
 * resuelve y aquí solo se traducen: la regla es legal y no puede divergir
 * entre las dos pantallas que leen esta cola.
 */
export type IncomingBlockingReason =
  | "MISSING_PURCHASE_ORDER"
  | "MISSING_DOCUMENT_REQUIREMENTS"
  | "PENDING_DOCUMENTS"
  | "MISSING_IDENTITY"
  | "UNAVAILABLE_DOCUMENTS";

/** Lo que le falta al artículo para poder inspeccionarse. */
export interface IncomingReadiness {
  ready: boolean;
  reasons: IncomingBlockingReason[];
  /** Advertencias no bloqueantes (consumibles sin doc. o docs marcados como no disponibles). */
  warnings?: IncomingBlockingReason[];
  has_purchase_order: boolean;
  /** La orden de compra tiene factura adjunta. */
  has_invoice?: boolean;
  pending_documents: {
    id: number;
    document_type: {
      id: number;
      name: string;
      regulation: string | null;
    } | null;
  }[];
  unavailable_documents?: {
    id: number;
    document_type: {
      id: number;
      name: string;
      regulation: string | null;
    } | null;
    reason: string | null;
    registered_by: string | null;
  }[];
}

/**
 * Datos propios de la categoría, ya resueltos por el backend: viajan con la
 * fila para que la ficha los pinte sin una segunda petición, y planos para que
 * el frontend no dependa de en qué tabla vive cada columna.
 */
export interface CategoryDetails {
  label: string;
  fields: { label: string; value: string | number | boolean | null }[];
}

/**
 * Chequeo de ingeniería sobre la información del artículo. Es opcional; pero
 * una vez solicitado retiene al artículo hasta que ingeniería lo aprueba.
 */
export type EngineeringCheckStatus = "NOT_REQUESTED" | "REQUESTED" | "APPROVED";

export interface EngineeringCheck {
  status: EngineeringCheckStatus;
  requested_at: string | null;
  checked_at: string | null;
}

/** Recepción del almacén y compras · en tránsito. */
export interface TransitQueueArticle extends QueueArticleBase {
  /** Lote del consumible; con `serial` identifica la pieza física. */
  lot_number: string | null;
  /** Entrada al estado actual (ISO). */
  status_since: string | null;
  reception_date: string | null;
  condition: { id: number; name: string } | null;
  manufacturer: { id: number; name: string } | null;
  quantity: number;
  unit: string;
  order_number: string | null;
  requisition_order_number: string | null;
  has_documentation: boolean;
  document_requirements: ArticleDocumentRequirementSummary[];
  incoming_readiness: IncomingReadiness;
  engineering_check?: EngineeringCheck;
  /** Desde cuándo puede volver a avisarse que el incoming está detenido (ISO). */
  incoming_blocked_next_notification_at?: string | null;
  category_details: CategoryDetails | null;
  /** Novedades vigentes en la bitácora de tránsito. */
  transit_updates_count: number;
  /** Días en tránsito sin noticias (desde la última novedad o la entrada al estado); null fuera de tránsito. */
  transit_idle_days: number | null;
  /** Superó el umbral del servidor sin ninguna novedad: el envío se señala. */
  transit_idle: boolean;
}

/** Compras · destino indeterminado. */
export interface ToDeterminateQueueArticle extends QueueArticleBase {
  manufacturer: { id: number; name: string } | null;
  quantity: number;
  unit: string;
}

/** Almacén · por ubicar. */
export interface WaitingToLocateQueueArticle extends QueueArticleBase {
  zone: string | null;
}

/** Control de calidad · incoming, pendientes por formato y re-inspección. */
export interface InspectionQueueArticle extends QueueArticleBase {
  zone: string | null;
  /** Lote del consumible; null en lo que no es consumible. */
  lot_number: string | null;
  order_number: string | null;
  quantity: number;
  unit: string;
  /** Día de la inspección (yyyy-MM-dd); el formato imprime este, no el de emisión. */
  inspection_date: string | null;
}

export type InspectionQueueStatus =
  "INCOMING" | "WAITING_FOR_FORMAT" | "PENDING_REINSPECTION";

/** Opciones de los filtros de artículo del reporte de despacho. */
export interface DispatchReportArticleOptions {
  part_numbers: string[];
  alternative_part_numbers: string[];
  descriptions: string[];
  variant_types: string[];
  brand_models: string[];
}
