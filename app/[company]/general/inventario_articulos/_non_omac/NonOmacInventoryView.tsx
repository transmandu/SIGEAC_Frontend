"use client";

import type { InventoryProfile } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { NonOmacOperationalInventory } from "./operational/NonOmacOperationalInventory";
import { NonOmacPurchasesInventory } from "./purchases/NonOmacPurchasesInventory";

interface NonOmacInventoryViewProps {
  profile: InventoryProfile;
}

export function NonOmacInventoryView({ profile }: NonOmacInventoryViewProps) {
  if (profile.domain === "purchases") {
    return <NonOmacPurchasesInventory profile={profile} />;
  }

  return <NonOmacOperationalInventory profile={profile} />;
}
