import type {
  Unit,
  User,
  AeronauticalAircraft,
  AirlineAircraft,
  WorkOrder,
  Convertion,
  Department,
  ThirdParty,
  Employee,
} from "@/types";
import type { PurchaseOrder } from "@/types/purchase/purchase-order";
import type { Quote } from "@/types/purchase/quote";

// ── General Article relation summaries (response) ──────────────────────────
// Narrowed projections returned by the backend for general article requisitions.
export type GeneralArticleDepartment = Pick<
  Department,
  "id" | "name" | "acronym"
>;
export type GeneralArticleThirdParty = Pick<ThirdParty, "id" | "name">;
export type GeneralArticleEmployee = Pick<
  Employee,
  "id" | "first_name" | "last_name" | "middle_name" | "second_last_name" | "dni"
>;
export interface GeneralArticleAuthorizedEmployee {
  id: number;
  dni_employee: string;
  full_name?: string;
}

// ── Purchase-specific enums ────────────────────────────────────────────────
export type PurchasePriority = "LOW" | "MEDIUM" | "HIGH";

export type PurchaseStatus =
  | "PENDING"
  | "APPROVED"
  | "PARTIAL"
  | "REJECTED"
  | "CREATED"
  | "RECEIVED"
  | "IN_PROGRESS"
  | "QUOTED";

export type RequisitionType = "AERONAUTICAL" | "GENERAL";

// ── Batch Article (response / detail) ──────────────────────────────────────
export interface BatchArticleDocumentType {
  id: number;
  name: string;
  description?: string | null;
  regulation?: string | null;
}

export interface BatchArticle {
  id?: number;
  article_part_number: string;
  article_alt_part_number?: string[] | string | null;
  article_pma_part_number?: string[] | string | null;
  is_pma?: boolean;
  oem_part_number?: string | null;
  justification?: string | null;
  quantity: number;
  approved_quantity?: number;
  status?: string;
  unit?: Unit | null;
  priority?: string;
  image?: string | null;
  aircraft?: string | { acronym: string } | null;
  document_types?: BatchArticleDocumentType[];
  added_by_purchasing?: boolean;
  replaced_article_requisition_id?: number | null;
  substitution_reason?: string | null;
  lifecycle_stage?: ArticleLifecycleStage | null;
  /** Artículo físico de la línea y novedades vigentes de su bitácora de tránsito. */
  transit_article_id?: number | null;
  transit_updates_count?: number;
}

export interface RequisitionBatch {
  id: number;
  name: string;
  category?: string;
  batch_articles: BatchArticle[];
}

// ── General Article (response / detail) ────────────────────────────────────
export interface RequisitionGeneralArticle {
  id: number;
  description: string;
  requested_date?: string | null;
  variant_type?: string | null;
  quantity: string | number;
  approved_quantity?: string | number;
  unit?: Unit | null;
  priority?: string;
  status?: string;
  image?: string | null;
  justification?: string | null;
  department?: GeneralArticleDepartment | null;
  third_party?: GeneralArticleThirdParty | null;
  employee?: GeneralArticleEmployee | null;
  authorized_employee?: GeneralArticleAuthorizedEmployee | null;
  added_by_purchasing?: boolean;
  replaced_article_requisition_id?: number | null;
  substitution_reason?: string | null;
  lifecycle_stage?: ArticleLifecycleStage | null;
}

// ── Requisition Quote Reference ────────────────────────────────────────────
export interface RequisitionQuote {
  quote_number: string;
  status: string;
  vendor: {
    name: string | null;
  };
  retailer?: {
    name: string | null;
  };
  article_vendors?: string[];
  article_retailers?: string[];
  updated_at: string;
  /** Non-null when this quote complements an original (already APPROVED/paid) one. */
  parent_quote_order_id?: number | null;
}

/**
 * Segunda mitad de la vida del articulo, la que ocurre despues de que compras
 * cierra la negociacion. El `status` del articulo (PENDING/APPROVED/PARTIAL/
 * REJECTED) se congela al aprobar la cotizacion; esto cuenta lo que pasa
 * despues, que el solicitante no ve porque vive en el modulo de compras.
 *
 * - APPROVED  orden de compra aprobada, a la espera de pago por Compras
 * - PAID      pagada; el articulo aun no aparece en almacen
 * - TRANSIT   el articulo fisico existe y viene en camino
 * - RECEPTION llego a almacen y esta en proceso de recepcion
 * - RECEIVED  recepcion cerrada: ya es stock disponible
 */
export type ArticleLifecycleStage =
  "APPROVED" | "PAID" | "TRANSIT" | "RECEPTION" | "RECEIVED";

// ── Purchase Order Summary (list view) ─────────────────────────────────────
/**
 * Estado de compra de la requisicion. Null cuando todavia no existe ninguna
 * orden. Una misma requisicion puede derivar en varias ordenes, asi que los dos
 * indicadores no son excluyentes.
 */
export interface RequisitionPurchaseOrderSummary {
  /** Alguna orden ya pagada: los articulos existen y estan en transito. */
  has_paid: boolean;
  /** Alguna orden creada pero sin pagar. */
  has_pending: boolean;
  orders: {
    order_number: string;
    status: string;
  }[];
}

// ── Requisition (list view) ────────────────────────────────────────────────
export interface Requisition {
  id: number;
  order_number: string;
  status: PurchaseStatus | string;
  created_by: User | null;
  requested_by: string;
  batch: {
    name: string;
    batch_articles: {
      id?: number;
      article_part_number: string;
      quantity: number;
      unit?: Convertion;
      image: string;
      aircraft?: string;
      priority?: PurchasePriority | string;
      lifecycle_stage?: ArticleLifecycleStage | null;
      added_by_purchasing?: boolean;
      replaced_article_requisition_id?: number | null;
      substitution_reason?: string | null;
      transit_article_id?: number | null;
      transit_updates_count?: number;
    }[];
  }[];
  general_articles?: {
    id: number;
    description: string;
    requested_date?: string | null;
    variant_type?: string;
    quantity: number;
    unit?: Unit;
    image?: string;
    priority?: PurchasePriority | string;
    department?: GeneralArticleDepartment | null;
    third_party?: GeneralArticleThirdParty | null;
    employee?: GeneralArticleEmployee | null;
    authorized_employee?: GeneralArticleAuthorizedEmployee | null;
    added_by_purchasing?: boolean;
    replaced_article_requisition_id?: number | null;
    substitution_reason?: string | null;
    lifecycle_stage?: ArticleLifecycleStage | null;
  }[];
  justification: string;
  arrival_date?: string;
  submission_date: string;
  work_order?: WorkOrder;
  aircraft?: AeronauticalAircraft | AirlineAircraft | null;
  department?: Department | null;
  third_party?: ThirdParty | null;
  quotes?: RequisitionQuote[];
  purchase_order_summary?: RequisitionPurchaseOrderSummary | null;
  my_quote_draft?: MyQuoteDraftSummary | null;
  type: RequisitionType;
  priority?: PurchasePriority | string;
  observation?: string | null;
  observations_count?: number;
}

/**
 * Borrador de cotización que el usuario actual tiene abierto en esta
 * requisición, para señalarlo en el listado. Solo el propio: un borrador es
 * privado de quien lo creó hasta emitirse.
 */
export interface MyQuoteDraftSummary {
  id: number;
  total: number | string | null;
  updated_at?: string | null;
  lines_total: number;
  lines_priced: number;
  lines_pending: number;
}

// ── My Requisitions (list view) ────────────────────────────────────────────
/**
 * Fila del listado de "mis solicitudes".
 *
 * Contrato deliberadamente más estrecho que `Requisition`: esta pantalla no
 * muestra cotizaciones ni observación, y su `created_by` no lleva los roles del
 * creador porque el alcance de quién ve qué ya lo resuelve el servidor. Lo que
 * la vista no pinta, el endpoint no lo manda.
 */
export interface MyRequisitionCreator {
  id: number;
  first_name: string;
  last_name: string;
  username: string;
}

export interface MyRequisition {
  id: number;
  order_number: string;
  status: PurchaseStatus | string;
  type: RequisitionType;
  priority?: PurchasePriority | string;
  /** Null cuando la originó la alerta de stock mínimo y no un usuario. */
  created_by: MyRequisitionCreator | null;
  requested_by: string | null;
  updated_by?: string | null;
  justification: string | null;
  submission_date: string;
  work_order?: string | null;
  aircraft?: AeronauticalAircraft | AirlineAircraft | null;
  department?: Department | null;
  third_party?: ThirdParty | null;
  batch?: RequisitionBatch[];
  general_articles?: RequisitionGeneralArticle[];
  purchase_order_summary?: RequisitionPurchaseOrderSummary | null;
  observations_count?: number;
  is_external_agreement?: boolean;
  read_only?: boolean;
  source_company?: {
    slug: string;
    name: string;
  };
}

// ── General Sales Report ─────────────────────────────────────────────────
export type GeneralSalesReport = {
  requisition_order: Requisition;
  purchase_order?: PurchaseOrder;
  quote_order?: Quote[];
}[];

// ── Requisition Detail ─────────────────────────────────────────────────────
/** Último cambio de prioridad de la solicitud (no el de sus artículos). */
export interface RequisitionPriorityChange {
  id: number;
  from_priority: PurchasePriority | string;
  to_priority: PurchasePriority | string;
  /** El cambio subió la urgencia (p. ej. Media → Alta). */
  is_escalation: boolean;
  reason: string | null;
  /** Nombre de quien lo hizo. */
  changed_by: string;
  /** Instante UTC; se imprime con `formatInstant`. */
  changed_at: string;
}

/**
 * done = superada · current = donde está · partial = llegó a una parte de las
 * líneas · pending = aún no · skipped = compras se la saltó · rejected = el cierre
 * de una solicitud rechazada.
 */
export type RequisitionCycleStageState =
  "done" | "current" | "partial" | "pending" | "skipped" | "rejected";

export interface RequisitionCycleStage {
  key: string;
  /**
   * Identifica la visita, no solo la etapa: cuando el flujo se sale de lo
   * planeado una etapa puede repetirse (`IN_PROGRESS`, `IN_PROGRESS#2`).
   */
  id: string;
  label: string;
  state: RequisitionCycleStageState;
  /** ISO 8601; null si la etapa no se alcanzó o no dejó registro. */
  entered_at: string | null;
  left_at: string | null;
  /** Permanencia; en la etapa vigente, lo que lleva hasta que se pidió. */
  seconds: number | null;
  since_start_seconds: number | null;
  visits: number;
  /** Solo en etapas por línea u orden: cuántas llegaron de cuántas. */
  reached: number | null;
  total: number | null;
  /** El pago es opcional en artículos generales. */
  optional: boolean;
  /** La fecha es una cota (última modificación), no el instante exacto. */
  approximate: boolean;
  by: string | null;
  /** Por qué se llegó a esta etapa (p. ej. el motivo de un rechazo o de una vuelta atrás). */
  reason: string | null;
  /** Esta visita terminó porque la solicitud volvió a una etapa anterior. */
  reverted: boolean;
  /** Estados en que están hoy las líneas que se encuentran en esta etapa. */
  holding: Record<string, number> | never[];
}

/** Un tramo del recorrido de un artículo: tránsito, recepción, Incoming o intake. */
export interface RequisitionCycleJourneyStage {
  key: "TRANSIT" | "RECEPTION" | "INCOMING" | "INTAKE";
  label: string;
  entered_at: string;
  left_at: string | null;
  seconds: number | null;
  running: boolean;
  visits: number;
  /** Cada paso por separado (en Incoming: inspección, revisión, cuarentena…). */
  steps: {
    status: string;
    from: string;
    until: string | null;
    seconds: number;
  }[];
}

/** Cuánto estuvo un artículo en cada tramo, hasta su primer almacenamiento. */
export interface RequisitionCycleLine {
  /** Id de la línea de la solicitud (de `batch_articles` o `general_articles`). */
  requisition_line_id: number;
  kind: "article" | "general";
  article_id: number | null;
  status: string;
  journey: {
    stages: RequisitionCycleJourneyStage[];
    stored_at: string | null;
    stored: boolean;
  };
}

export interface RequisitionCycle {
  type: "AERONAUTICAL" | "GENERAL";
  status: string;
  /** `id` de la etapa vigente. */
  current_stage: string | null;
  completed: boolean;
  rejected: boolean;
  started_at: string | null;
  ended_at: string | null;
  elapsed_seconds: number | null;
  generated_at: string;
  stages: RequisitionCycleStage[];
  lines: RequisitionCycleLine[];
}

export interface RequisitionByOrderNumber {
  id: number;
  order_number: string;
  status: string;
  priority?: PurchasePriority | string;
  priority_change?: RequisitionPriorityChange | null;
  type: RequisitionType;
  created_by: User | null;
  requested_by: string;
  updated_by?: string | null;
  justification: string;
  image?: string | null;
  submission_date?: string | null;
  observation?: string | null;
  observations_count?: number;
  aircraft?: AeronauticalAircraft | AirlineAircraft | null;
  department?: Department | null;
  third_party?: ThirdParty | null;
  /** Free-text OT for this requisition (not a linked WorkOrder record). */
  work_order?: string | null;
  batch?: RequisitionBatch[] | null;
  general_articles?: RequisitionGeneralArticle[] | null;
  quotes?: RequisitionQuote[] | null;
}

// ── Create / Update Mutation Payloads ──────────────────────────────────────

/** Form payload for creating a batch article inside a requisition. */
export interface BatchArticlePayload {
  part_number?: string;
  alt_part_number?: string[];
  pma_part_number?: string[];
  quantity: number;
  unit?: string | number;
  aircraft_id?: string | number;
  priority?: "HIGH" | "MEDIUM" | "LOW";
  justification?: string;
  image?: File;
}

/** Form payload for a batch inside a requisition. */
export interface BatchPayload {
  batch: string | number;
  batch_name: string;
  batch_articles: BatchArticlePayload[];
}

/** Form payload for a general article inside a requisition. */
export interface GeneralArticlePayload {
  description?: string;
  requested_date?: string;
  variant_type?: string | null;
  /** Disambiguates catalog entries that share description + variant_type but differ by brand. Not persisted by the backend. */
  brand_model?: string | null;
  quantity: number;
  unit_id?: string | number;
  priority?: "HIGH" | "MEDIUM" | "LOW";
  justification?: string;
  image?: File;
  /** Storage path of the catalog article's existing image, sent instead of `image` to reuse it without re-uploading. */
  existing_image_path?: string;
  department_id?: string | number | null;
  third_party_id?: string | number | null;
  employee_id?: string | number | null;
  authorized_employee_id?: string | number | null;
}

// ── Form State Types ──────────────────────────────────────────────────────
// These types mirror the strict shape inferred from the Zod schemas used in
// the requisition forms. They are intentionally stricter than the API payload
// types because they represent validated in-form state rather than the
// looser API contract.

/** Form state for a batch article inside a requisition form. */
export interface RequisitionBatchArticleForm {
  part_number: string;
  alt_part_number?: string[];
  pma_part_number?: string[];
  quantity: number;
  unit?: string;
  aircraft_id?: string;
  priority?: "HIGH" | "MEDIUM" | "LOW";
  image?: File;
  /** Tipos de documento (ArticleDocumentType) que deben solicitarse al vendedor para este ítem. Requiere al menos uno. */
  document_type_ids: number[];
}

/** Form state for a batch inside a requisition form. */
export interface RequisitionBatchForm {
  batch: string;
  batch_name: string;
  /** Define la unidad por defecto de las filas que se agreguen después. */
  batch_category?: string;
  batch_articles: RequisitionBatchArticleForm[];
}

/** Form state for a general article inside a requisition form. */
export interface RequisitionGeneralArticleForm {
  description: string;
  requested_date?: string;
  variant_type?: string | null;
  /** Disambiguates catalog entries that share description + variant_type but differ by brand. Not persisted by the backend. */
  brand_model?: string | null;
  quantity: number;
  unit_id?: string;
  priority?: "HIGH" | "MEDIUM" | "LOW";
  image?: File | string;
  /** Storage path of the catalog article's existing image, sent instead of `image` to reuse it without re-uploading. */
  existing_image_path?: string;
  department_id?: string;
  third_party_id?: string;
  employee_id?: string;
  authorized_employee_id?: string;
}

/** A general article already travelling in an open requisition. */
export interface ActiveGeneralArticleRequisition {
  description: string;
  variant_type?: string | null;
  quantity: number;
  unit_label?: string | null;
  order_number: string;
  order_status: string;
  /** Requester's full name, or their DNI when no employee row matches. */
  requested_by?: string | null;
  /** 'SYSTEM' when the low-stock alert created it, rather than a person. */
  created_by?: string | null;
  created_at: string;
}

/** Mutation payload for creating / updating a requisition order. */
export interface CreateRequisitionData {
  justification?: string;
  observation?: string;
  /** Either requested_by (DNI) or requested_by_authorized_employee_id must be present. */
  requested_by?: string;
  requested_by_authorized_employee_id?: number;
  created_by: string | number;
  location_id: string | number;
  type: "AERONAUTICAL" | "GENERAL";
  priority?: "HIGH" | "MEDIUM" | "LOW";
  work_order_id?: string | number;
  /** Free-text OT when the typed work order doesn't match an existing one. Mutually exclusive with work_order_id. */
  work_order?: string;
  aircraft_id?: string | number;
  department_id?: string | number;
  third_party_id?: string | number;
  image?: File;
  articles?: BatchPayload[];
  general_articles?: GeneralArticlePayload[];
}
