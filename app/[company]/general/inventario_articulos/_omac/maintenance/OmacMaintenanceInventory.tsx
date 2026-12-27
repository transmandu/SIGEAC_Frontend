"use client";

import { useState } from "react";
import { Package, Plane } from "lucide-react";

import {
  SegmentedTabs,
  SegmentedTabsContent,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import type { InventoryProfile } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { AeronauticalInventorySection } from "@/app/[company]/general/inventario_articulos/_shared/AeronauticalInventorySection";
import { GeneralInventorySection } from "@/app/[company]/general/inventario_articulos/_shared/GeneralInventorySection";

interface OmacMaintenanceInventoryProps {
  profile: InventoryProfile;
}

/**
 * Gran módulo Mantenimiento en compañías OMAC (Calidad, Ingeniería,
 * Planificación y Mantenimiento). Cada sub-perfil recibe sus capacidades
 * exactas en la pestaña Aeronáutico y consulta simple en General / Ferretería.
 */
export function OmacMaintenanceInventory({
  profile,
}: OmacMaintenanceInventoryProps) {
  const [tab, setTab] = useState<"aeronautical" | "general">("aeronautical");

  return (
    <SegmentedTabs
      value={tab}
      onValueChange={(v) => setTab(v as "aeronautical" | "general")}
    >
      <SegmentedTabsList>
        <SegmentedTabsTrigger value="aeronautical">
          <Plane className="size-4 shrink-0" />
          <span>Aeronáutico</span>
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value="general">
          <Package className="size-4 shrink-0" />
          <span>General / Ferretería</span>
        </SegmentedTabsTrigger>
      </SegmentedTabsList>

      <SegmentedTabsContent value="aeronautical" className="mt-2.5">
        <AeronauticalInventorySection
          capabilities={profile.capabilities}
          active={tab === "aeronautical"}
        />
      </SegmentedTabsContent>

      <SegmentedTabsContent value="general" className="mt-4">
        <GeneralInventorySection
          capabilities={{
            ...profile.capabilities,
            canViewPurchaseTrail: false,
            canViewUnavailableDetails: false,
          }}
          active={tab === "general"}
        />
      </SegmentedTabsContent>
    </SegmentedTabs>
  );
}
