"use client";

import { useCallback } from "react";

import type { CompanyInventoryGeneralArticle } from "@/types/inventory";
import type { InventoryProfile } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { GeneralInventorySection } from "@/app/[company]/general/inventario_articulos/_shared/GeneralInventorySection";
import { usePurchaseTrail } from "@/app/[company]/general/inventario_articulos/_shared/PurchaseTrailSplitView";

interface NonOmacPurchasesInventoryProps {
  profile: InventoryProfile;
}

/**
 * Gran módulo Compras en compañías No-OMAC: inventario general con doble acción
 * (ficha general y panel lateral de trazabilidad de compras, ingresos y costos).
 */
export function NonOmacPurchasesInventory({
  profile,
}: NonOmacPurchasesInventoryProps) {
  const trail = usePurchaseTrail();

  const handleSelectGeneral = useCallback(
    (article: CompanyInventoryGeneralArticle) => {
      trail?.toggleTarget({
        kind: "general",
        id: article.id,
        title: article.description,
      });
    },
    [trail],
  );

  return (
    <GeneralInventorySection
      capabilities={profile.capabilities}
      selectedTrailArticleId={
        trail?.target?.kind === "general" ? trail.target.id : null
      }
      onSelectForPurchaseTrail={handleSelectGeneral}
      getRowMark={(article) => trail?.getRowMark("general", article.id)}
    />
  );
}
