export type InventoryCompanyScope = "omac" | "non_omac";

export type InventoryDomain =
  "purchases" | "maintenance" | "administrative" | "operational";

export type InventorySubProfile =
  | "purchases_aeronautical"
  | "purchases_general"
  | "quality_control"
  | "engineering"
  | "planification"
  | "maintenance_tech"
  | "administrative"
  | "operational";

export interface InventoryCapabilities {
  /** Puede consultar el inventario aeronáutico (solo OMAC). */
  canViewAeronautical: boolean;
  /** Puede consultar el inventario general / ferretería. */
  canViewGeneral: boolean;
  /** Puede consultar disponibilidad de aeronáuticos en otras sedes. */
  canSearchAcrossLocations: boolean;
  /** Puede inspeccionar ítems/grupos sin stock y ver el motivo de indisponibilidad. */
  canViewUnavailableDetails: boolean;
  /** Puede ver documentación y certificados adjuntos del artículo aeronáutico. */
  canViewDocumentation: boolean;
  /** Puede ver historial de estados del artículo aeronáutico. */
  canViewStatusHistory: boolean;
  /** Puede ver historial de cuarentena y ciclos de reinspección (solo Calidad). */
  canViewQuarantineHistory: boolean;
  /** Puede ver facturas ligadas a la OC de un artículo aeronáutico (Calidad y Compras). */
  canViewPurchaseOrderInvoices: boolean;
  /** Acceso al split-view lateral de Compras con hilo completo y costos. */
  canViewPurchaseTrail: boolean;
  /** Muestra la ficha técnica completa en aeronáuticos. */
  canViewTechnicalFicha: boolean;
  /** Muestra la pestaña de detalles de almacén (procedencia, remitente, origen, destino y justificación). */
  canViewWarehouseDetails: boolean;
  /** Modo operativo simple: muestra si está disponible o no sin entrar en causas internas. */
  showSimpleAvailabilityOnly: boolean;
}

export interface InventoryProfile {
  scope: InventoryCompanyScope;
  domain: InventoryDomain;
  subProfile: InventorySubProfile;
  /** Etiqueta legible del perfil para subtítulo/insignia contextual. */
  badgeLabel: string;
  /** Descripción breve de lo que puede consultar el usuario. */
  description: string;
  capabilities: InventoryCapabilities;
}

export interface QuarantineCycleItem {
  id: number;
  cycle_number: number;
  reason: string | null;
  reported_by: string | null;
  reported_at: string | null;
  resolution_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  outcome: "APPROVED" | "REJECTED" | string | null;
  outcome_notes: string | null;
  outcome_by: string | null;
  outcome_at: string | null;
}

export interface QuarantineHistoryItem {
  id: number;
  status: string;
  reason: string | null;
  disposition: string | null;
  quarantine_entry_date: string | null;
  quarantine_exit_date: string | null;
  days_in_quarantine: number | null;
  inspector: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  resolution_notes: string | null;
  cycles: QuarantineCycleItem[];
}

export interface PurchaseOrderInvoiceItem {
  id: number;
  invoice_number?: string | null;
  file_path?: string | null;
  created_at?: string | null;
}

export interface DocumentRequirementSummary {
  id?: number;
  document_type?: { id: number; name: string } | null;
  status?: string;
  is_unavailable?: boolean;
  unavailable_reason?: string | null;
  documents?: {
    id: number;
    file_path: string | null;
    file_url?: string | null;
    original_name?: string | null;
    is_physical?: boolean;
    is_unavailable?: boolean;
    unavailable_reason?: string | null;
  }[];
}

export interface AeronauticalArticleFicha {
  id: number;
  part_number: string;
  alternative_part_number?: string[];
  is_pma?: boolean;
  oem_part_number?: string | null;
  pma_part_numbers?: string[];
  serial: string | null;
  description: string | null;
  brand?: string | null;
  ata_code?: string | null;
  image?: string | null;
  reception_date?: string | null;
  inspect_date?: string | null;
  inspector?: string | null;
  engineering_check_status?: string | null;
  engineering_checked_at?: string | null;
  engineering_checked_by?: string | null;
  category: string | null;
  batch?: {
    id: number;
    name: string;
    category: string;
    is_hazardous?: boolean;
    ata_code?: string | null;
    unit?: { id: number; label: string; value: string } | null;
    warehouse?: { id: number; name: string; type?: string | null } | null;
  } | null;
  zone?: string | null;
  status: string;
  has_documentation?: boolean;
  certificates?: string[];
  document_requirements?: DocumentRequirementSummary[];
  purchase_order_id?: number | null;
  article_purchase_order_id?: number | null;
  purchase_order_number?: string | null;
  purchase_order_invoices?: PurchaseOrderInvoiceItem[];
  source?: string | null;
  sender?: string | null;
  origin?: string | null;
  destination?: string | null;
  justification?: string | null;
  requisition_order_number?: string | null;
  condition?: { id: number; name: string } | null;
  manufacturer?: { id: number; name: string } | null;
  tool?: {
    id: number;
    serial?: string | null;
    model?: string | null;
    is_special?: boolean;
    needs_calibration?: boolean;
    calibration_date?: string | null;
    next_calibration?: number | null;
    status?: string | null;
  } | null;
  consumable?: {
    id: number;
    lot_number?: string | null;
    quantity?: number | string | null;
    fabrication_date?: string | null;
    expiration_date?: string | null;
    shelf_life?: string | null;
    is_managed?: boolean;
    is_hazardous?: boolean;
    base_unit?: { id: number; label: string; value: string } | null;
    baseUnit?: { id: number; label: string; value: string } | null;
    unit_conversions?: {
      id: number;
      base_per_unit?: number;
      factor?: number;
      unit?: { id: number; label: string; value: string } | null;
    }[];
  } | null;
  partComponent?: {
    id: number;
    expiration_date?: string | null;
    fabrication_date?: string | null;
    shelf_life?: string | number | null;
    shelf_life_unit?: string | null;
    life_limit_part_hours?: number | null;
    life_limit_part_cycles?: number | null;
    life_limit_part_calendar?: string | null;
    hard_time_hours?: number | null;
    hard_time_cycles?: number | null;
    hard_time_calendar?: string | null;
  } | null;
  quarantine_history?: QuarantineHistoryItem[];
}

export interface GeneralArticleFicha {
  id: number;
  description: string;
  brand_model: string | null;
  variant_type: string | null;
  quantity: number;
  minimum_quantity: number | null;
  maximum_quantity: number | null;
  image: string | null;
  warehouse: { id: number; name: string; type?: string | null } | null;
  unit: {
    id: number;
    label: string;
    value: string;
    is_dimensional?: boolean;
  } | null;
  unit_conversions: {
    id: number;
    factor: number;
    unit: { id: number; label: string; value: string } | null;
  }[];
  dimension_profile: {
    axes?: number | null;
    length?: number | null;
    width?: number | null;
    piece_magnitude?: number | null;
    unit_label?: string | null;
  } | null;
  individuals_summary: {
    total: number;
    stocked: number;
    anonymous: number;
    by_status: Record<string, number>;
  };
}

export interface AeronauticalPurchaseTrail {
  article: {
    id: number;
    part_number: string;
    alternative_part_number: string[];
    serial: string | null;
    description: string | null;
    category: string | null;
    status: string;
    cost: number | null;
    reception_date: string | null;
    source: string | null;
    purchase_order_number: string | null;
    condition: string | null;
    manufacturer: string | null;
    warehouse: string | null;
    unit: string | null;
    origin: string | null;
    destination: string | null;
    justification: string | null;
  };
  requisition: {
    id: number;
    order_number: string;
    status: string;
    priority: string | null;
    submission_date: string | null;
    requested_by: string | null;
    justification: string | null;
  } | null;
  quote: {
    id: number | null;
    quote_number: string | null;
    quote_date: string | null;
    status: string | null;
    unit_price: number | null;
    quantity: number | null;
    total: number | null;
    lead_time: string | null;
    reference: string | null;
    vendor: string | null;
    unit: string | null;
  } | null;
  purchase_order: {
    id: number;
    order_number: string;
    purchase_date: string | null;
    status: string;
    sub_total: number | null;
    tax: number | null;
    total: number | null;
    shipping_fee: number | null;
    international_shipping: number | null;
    wire_fee: number | null;
    handling_fee: number | null;
    line_total: number | null;
    vendor: {
      id: number;
      name: string;
      email: string | null;
      phone: string | null;
    } | null;
    shipping_agency: string | null;
    tracking: {
      national: string | null;
      international: string | null;
    };
    invoices: PurchaseOrderInvoiceItem[];
  } | null;
  transit_updates: {
    id: number;
    note: string;
    occurred_at: string | null;
    registered_by: string | null;
    edited_at: string | null;
    edited_by: string | null;
  }[];
  sibling_articles?: {
    id: number;
    part_number: string;
    serial: string | null;
    description: string | null;
    category: string | null;
    status: string;
    warehouse: string | null;
    cost: number | null;
  }[];
  sibling_articles_total?: number;
  same_pn_summary?: {
    total: number;
    stored: number;
    in_transit: number;
    quarantine: number;
    by_warehouse: {
      warehouse: string;
      total: number;
      stored: number;
    }[];
  };
  documents_summary?: {
    total: number;
    consigned: number;
    pending: number;
    unavailable: number;
  };
}

export interface GeneralArticlePurchaseTrail {
  general_article: {
    id: number;
    description: string;
    brand_model: string | null;
    variant_type: string | null;
    quantity: number;
    unit: string | null;
    warehouse: string | null;
    image: string | null;
  };
  intakes: {
    id: number;
    entry_type: string;
    status: string;
    quantity: number | null;
    converted_quantity: number | null;
    unit: string | null;
    cost: number | null;
    arrived_at: string | null;
    confirmed_at: string | null;
    registered_by: string | null;
    confirmed_by: string | null;
    observation: string | null;
    purchase_order: {
      id: number;
      order_number: string;
      purchase_date: string | null;
      status: string;
      total: number | null;
      vendor: string | null;
      retailer: string | null;
      tracking: {
        national: string | null;
        international: string | null;
      };
      invoices: PurchaseOrderInvoiceItem[];
    } | null;
    quote: {
      quote_number: string | null;
      quote_date: string | null;
      unit_price: number | null;
      quantity: number | null;
      total: number | null;
      lead_time: string | null;
    } | null;
    requisition: {
      order_number: string;
      priority?: string | null;
      submission_date: string | null;
      requested_by: string | null;
      justification?: string | null;
    } | null;
  }[];
  cost_changes: {
    id: number;
    old_cost: number | null;
    new_cost: number | null;
    reason: string | null;
    changed_by: string | null;
    created_at: string | null;
  }[];
}
