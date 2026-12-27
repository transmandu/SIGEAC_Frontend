"use client";

import type { InventoryProfile } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { OmacAdministrativeInventory } from "./administrative/OmacAdministrativeInventory";
import { OmacMaintenanceInventory } from "./maintenance/OmacMaintenanceInventory";
import { OmacOperationalInventory } from "./operational/OmacOperationalInventory";
import { OmacPurchasesInventory } from "./purchases/OmacPurchasesInventory";

interface OmacInventoryViewProps {
  profile: InventoryProfile;
}

export function OmacInventoryView({ profile }: OmacInventoryViewProps) {
  switch (profile.domain) {
    case "purchases":
      return <OmacPurchasesInventory profile={profile} />;
    case "maintenance":
      return <OmacMaintenanceInventory profile={profile} />;
    case "administrative":
      return <OmacAdministrativeInventory profile={profile} />;
    default:
      return <OmacOperationalInventory profile={profile} />;
  }
}
