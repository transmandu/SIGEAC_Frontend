import type {
  InventoryCapabilities,
  InventoryProfile,
} from "./inventory-types";

const PURCHASES_AERO_ROLES = ["JEFE_COMPRAS", "ANALISTA_COMPRAS"] as const;
const PURCHASES_GENERAL_ROLES = ["ASISTENTE_COMPRAS"] as const;
const QUALITY_ROLES = ["JEFE_CONTROL_CALIDAD", "INSPECTOR"] as const;
const ENGINEERING_ROLES = ["ENGINEERING"] as const;
const PLANIFICATION_ROLES = [
  "JEFE_PLANIFICACION",
  "ANALISTA_PLANIFICACION",
] as const;
const MAINTENANCE_TECH_ROLES = ["TECNICO_MANTENIMIENTO_AERONAUTICO"] as const;
const ADMINISTRATIVE_ROLES = [
  "JEFE_ADMINISTRACION",
  "ANALISTA_ADMINISTRACION",
  "CONTADOR_ADMINISTRACION",
  "RRHH_ADMINISTRACION",
] as const;

const hasAny = (userRoles: readonly string[], targets: readonly string[]) =>
  targets.some((r) => userRoles.includes(r));

const BASE_OPERATIONAL_CAPABILITIES: InventoryCapabilities = {
  canViewAeronautical: false,
  canViewGeneral: true,
  canSearchAcrossLocations: false,
  canViewUnavailableDetails: false,
  canViewDocumentation: false,
  canViewStatusHistory: false,
  canViewQuarantineHistory: false,
  canViewPurchaseOrderInvoices: false,
  canViewPurchaseTrail: false,
  canViewTechnicalFicha: false,
  canViewWarehouseDetails: false,
  showSimpleAvailabilityOnly: true,
};

/**
 * Motor puro de resolución del inventario general.
 *
 * Separa estrictamente OMAC vs. No-OMAC y, dentro de cada tipo de empresa,
 * determina el gran módulo (`purchases`, `maintenance`, `administrative`,
 * `operational`), el sub-perfil interno por rol y el mapa exacto de
 * capacidades de solo lectura.
 */
export function resolveInventoryProfile(
  isOMAC: boolean,
  userRoles: readonly string[],
): InventoryProfile {
  // ── 1. Compañías NO-OMAC (solo inventario general / ferretería) ───────────
  if (!isOMAC) {
    if (
      hasAny(userRoles, [
        ...PURCHASES_AERO_ROLES,
        ...PURCHASES_GENERAL_ROLES,
      ])
    ) {
      return {
        scope: "non_omac",
        domain: "purchases",
        subProfile: "purchases_general",
        badgeLabel: "Compras · General",
        description:
          "Consulte el inventario general junto con la ficha y el hilo de compras de cada artículo.",
        capabilities: {
          ...BASE_OPERATIONAL_CAPABILITIES,
          canViewUnavailableDetails: true,
          canViewPurchaseOrderInvoices: true,
          canViewPurchaseTrail: true,
          showSimpleAvailabilityOnly: false,
        },
      };
    }

    if (hasAny(userRoles, ADMINISTRATIVE_ROLES)) {
      return {
        scope: "non_omac",
        domain: "administrative",
        subProfile: "administrative",
        badgeLabel: "Administración · Consulta",
        description:
          "Consulte la disponibilidad actual y el detalle de los artículos generales en esta sede.",
        capabilities: BASE_OPERATIONAL_CAPABILITIES,
      };
    }

    return {
      scope: "non_omac",
      domain: "operational",
      subProfile: "operational",
      badgeLabel: "Consulta general",
      description:
        "Consulte la disponibilidad y los detalles de los artículos generales en esta sede.",
      capabilities: BASE_OPERATIONAL_CAPABILITIES,
    };
  }

  // ── 2. Compañías OMAC — Gran módulo Compras ──────────────────────────────
  if (hasAny(userRoles, PURCHASES_AERO_ROLES)) {
    return {
      scope: "omac",
      domain: "purchases",
      subProfile: "purchases_aeronautical",
      badgeLabel: "Compras · Aeronáutico",
      description:
        "Consulte el inventario aeronáutico con ficha técnica e hilo completo de origen, órdenes, facturas y tránsito.",
      capabilities: {
        canViewAeronautical: true,
        canViewGeneral: false,
        canSearchAcrossLocations: true,
        canViewUnavailableDetails: true,
        canViewDocumentation: true,
        canViewStatusHistory: false,
        canViewQuarantineHistory: false,
        canViewPurchaseOrderInvoices: true,
        canViewPurchaseTrail: true,
        canViewTechnicalFicha: true,
        canViewWarehouseDetails: false,
        showSimpleAvailabilityOnly: false,
      },
    };
  }

  if (hasAny(userRoles, PURCHASES_GENERAL_ROLES)) {
    return {
      scope: "omac",
      domain: "purchases",
      subProfile: "purchases_general",
      badgeLabel: "Compras · General",
      description:
        "Consulte el inventario general con ficha e hilo de compras, ingresos y costos históricos.",
      capabilities: {
        ...BASE_OPERATIONAL_CAPABILITIES,
        canViewUnavailableDetails: true,
        canViewPurchaseOrderInvoices: true,
        canViewPurchaseTrail: true,
        showSimpleAvailabilityOnly: false,
      },
    };
  }

  // ── 3. Compañías OMAC — Gran módulo Mantenimiento ────────────────────────
  if (hasAny(userRoles, QUALITY_ROLES)) {
    return {
      scope: "omac",
      domain: "maintenance",
      subProfile: "quality_control",
      badgeLabel: "Control de Calidad",
      description:
        "Consulte artículos aeronáuticos con su documentación, facturas de orden de compra, cuarentena y reinspecciones.",
      capabilities: {
        canViewAeronautical: true,
        canViewGeneral: true,
        canSearchAcrossLocations: true,
        canViewUnavailableDetails: true,
        canViewDocumentation: true,
        canViewStatusHistory: true,
        canViewQuarantineHistory: true,
        canViewPurchaseOrderInvoices: true,
        canViewPurchaseTrail: false,
        canViewTechnicalFicha: true,
        canViewWarehouseDetails: true,
        showSimpleAvailabilityOnly: false,
      },
    };
  }

  if (hasAny(userRoles, ENGINEERING_ROLES)) {
    return {
      scope: "omac",
      domain: "maintenance",
      subProfile: "engineering",
      badgeLabel: "Ingeniería",
      description:
        "Consulte el inventario aeronáutico con ficha técnica, documentación, historial de estados y disponibilidad detallada.",
      capabilities: {
        canViewAeronautical: true,
        canViewGeneral: true,
        canSearchAcrossLocations: true,
        canViewUnavailableDetails: true,
        canViewDocumentation: true,
        canViewStatusHistory: true,
        canViewQuarantineHistory: false,
        canViewPurchaseOrderInvoices: false,
        canViewPurchaseTrail: false,
        canViewTechnicalFicha: true,
        canViewWarehouseDetails: true,
        showSimpleAvailabilityOnly: false,
      },
    };
  }

  if (hasAny(userRoles, PLANIFICATION_ROLES)) {
    return {
      scope: "omac",
      domain: "maintenance",
      subProfile: "planification",
      badgeLabel: "Planificación",
      description:
        "Consulte el inventario aeronáutico con ficha técnica, historial de estados y disponibilidad detallada.",
      capabilities: {
        canViewAeronautical: true,
        canViewGeneral: true,
        canSearchAcrossLocations: true,
        canViewUnavailableDetails: true,
        canViewDocumentation: false,
        canViewStatusHistory: true,
        canViewQuarantineHistory: false,
        canViewPurchaseOrderInvoices: false,
        canViewPurchaseTrail: false,
        canViewTechnicalFicha: true,
        canViewWarehouseDetails: false,
        showSimpleAvailabilityOnly: false,
      },
    };
  }

  if (hasAny(userRoles, MAINTENANCE_TECH_ROLES)) {
    return {
      scope: "omac",
      domain: "maintenance",
      subProfile: "maintenance_tech",
      badgeLabel: "Mantenimiento",
      description:
        "Verifique la disponibilidad inmediata de artículos aeronáuticos, consumibles, herramientas y ferretería.",
      capabilities: {
        canViewAeronautical: true,
        canViewGeneral: true,
        canSearchAcrossLocations: true,
        canViewUnavailableDetails: false,
        canViewDocumentation: false,
        canViewStatusHistory: false,
        canViewQuarantineHistory: false,
        canViewPurchaseOrderInvoices: false,
        canViewPurchaseTrail: false,
        canViewTechnicalFicha: true,
        canViewWarehouseDetails: false,
        showSimpleAvailabilityOnly: true,
      },
    };
  }

  // ── 4. Compañías OMAC — Gran módulo Administrativo (reservado → general) ─
  if (hasAny(userRoles, ADMINISTRATIVE_ROLES)) {
    return {
      scope: "omac",
      domain: "administrative",
      subProfile: "administrative",
      badgeLabel: "Administración · Consulta",
      description:
        "Consulte la disponibilidad y los detalles del inventario general en esta sede.",
      capabilities: BASE_OPERATIONAL_CAPABILITIES,
    };
  }

  // ── 5. Compañías OMAC — Gran módulo Operacional (resto de roles) ─────────
  return {
    scope: "omac",
    domain: "operational",
    subProfile: "operational",
    badgeLabel: "Consulta general",
    description:
      "Consulte la disponibilidad y los detalles del inventario general en esta sede.",
    capabilities: BASE_OPERATIONAL_CAPABILITIES,
  };
}
