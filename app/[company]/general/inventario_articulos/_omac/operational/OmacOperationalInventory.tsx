"use client";

import type { InventoryProfile } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { GeneralInventorySection } from "@/app/[company]/general/inventario_articulos/_shared/GeneralInventorySection";

interface OmacOperationalInventoryProps {
  profile: InventoryProfile;
}

/**
 * Gran módulo Operacional en compañías OMAC: consulta limpia del inventario
 * general / ferretería para el resto de áreas y roles.
 */
export function OmacOperationalInventory({
  profile,
}: OmacOperationalInventoryProps) {
  return <GeneralInventorySection capabilities={profile.capabilities} />;
}
