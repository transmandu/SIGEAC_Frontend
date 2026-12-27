"use client";

import type { InventoryProfile } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { GeneralInventorySection } from "@/app/[company]/general/inventario_articulos/_shared/GeneralInventorySection";

interface NonOmacOperationalInventoryProps {
  profile: InventoryProfile;
}

/**
 * Consulta general de inventario para compañías No-OMAC (operacional y
 * administrativo mientras se definen reglas específicas).
 */
export function NonOmacOperationalInventory({
  profile,
}: NonOmacOperationalInventoryProps) {
  return <GeneralInventorySection capabilities={profile.capabilities} />;
}
