"use client";

import type { InventoryProfile } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { GeneralInventorySection } from "@/app/[company]/general/inventario_articulos/_shared/GeneralInventorySection";

interface OmacAdministrativeInventoryProps {
  profile: InventoryProfile;
}

/**
 * Gran módulo Administrativo en compañías OMAC (estructura reservada):
 * actualmente opera en consulta general y queda aislado para incorporar
 * reglas administrativas dedicadas sin alterar los otros grandes módulos.
 */
export function OmacAdministrativeInventory({
  profile,
}: OmacAdministrativeInventoryProps) {
  return <GeneralInventorySection capabilities={profile.capabilities} />;
}
