"use client";

import { useCallback } from "react";

import type {
  CompanyInventoryArticle,
  CompanyInventoryGeneralArticle,
} from "@/types/inventory";
import type { InventoryProfile } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { AeronauticalInventorySection } from "@/app/[company]/general/inventario_articulos/_shared/AeronauticalInventorySection";
import { GeneralInventorySection } from "@/app/[company]/general/inventario_articulos/_shared/GeneralInventorySection";
import { usePurchaseTrail } from "@/app/[company]/general/inventario_articulos/_shared/PurchaseTrailSplitView";

interface OmacPurchasesInventoryProps {
  profile: InventoryProfile;
}

/**
 * Gran módulo Compras en compañías OMAC:
 * - JEFE_COMPRAS / ANALISTA_COMPRAS: inventario aeronáutico con doble acción
 *   (ficha técnica + documentación, y panel lateral de trazabilidad de compras).
 * - ASISTENTE_COMPRAS: inventario general con doble acción (ficha general y
 *   panel lateral de trazabilidad de compras).
 */
export function OmacPurchasesInventory({
  profile,
}: OmacPurchasesInventoryProps) {
  const trail = usePurchaseTrail();
  const isAeronautical = profile.subProfile === "purchases_aeronautical";

  const handleSelectAeronautical = useCallback(
    (article: CompanyInventoryArticle) => {
      trail?.toggleTarget({
        kind: "aeronautical",
        id: article.id,
        title: article.part_number,
      });
    },
    [trail],
  );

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

  if (isAeronautical) {
    return (
      <AeronauticalInventorySection
        capabilities={profile.capabilities}
        selectedTrailArticleId={
          trail?.target?.kind === "aeronautical" ? trail.target.id : null
        }
        onSelectForPurchaseTrail={handleSelectAeronautical}
        getRowMark={(article) => trail?.getRowMark("aeronautical", article.id)}
      />
    );
  }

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
