"use client";

import { Warehouse } from "lucide-react";

import { PanelSection } from "@/components/forms/PanelSection";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { formatCalendarDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { AeronauticalArticleFicha } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";

interface AeronauticalFichaWarehouseTabProps {
  data: AeronauticalArticleFicha;
}

function WarehouseCell({
  label,
  value,
  muted = false,
  className,
}: {
  label: string;
  value: React.ReactNode;
  muted?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border/60 bg-muted/20 px-3 py-2.5 dark:bg-slate-900/50",
        className,
      )}
    >
      <p className="text-xs text-muted-foreground">{label}</p>
      <div
        className={cn(
          "mt-1 text-sm font-medium wrap-anywhere",
          muted ? "text-muted-foreground" : "text-foreground",
        )}
      >
        {value}
      </div>
    </div>
  );
}

function renderSource(source?: string | null) {
  if (source === "COMPANY_PURCHASE") {
    return <TagBadge tone="blue">Compra de la empresa</TagBadge>;
  }
  if (source === "OTHER") {
    return <TagBadge tone="amber">Otra procedencia</TagBadge>;
  }
  return "Sin declarar";
}

export function AeronauticalFichaWarehouseTab({
  data,
}: AeronauticalFichaWarehouseTabProps) {
  const hasAnyDetail = Boolean(
    data.source ||
      data.sender ||
      data.origin ||
      data.destination ||
      data.justification ||
      data.reception_date ||
      data.purchase_order_number,
  );

  if (!hasAnyDetail) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-700/60 dark:bg-slate-900/60">
        <EmptyState
          icon={Warehouse}
          title="Sin detalles de almacén"
          description="No se registraron datos de procedencia, recepción ni destino para este artículo."
        />
      </div>
    );
  }

  const isOtherSource = data.source === "OTHER";

  return (
    <PanelSection
      icon={Warehouse}
      title="Detalles de almacén"
      hint="Procedencia, recepción y destino registrados para este artículo."
      compact
    >
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        <WarehouseCell
          label="Procedencia"
          value={renderSource(data.source)}
          muted={!data.source}
        />

        <WarehouseCell
          label="Fecha de recepción"
          value={
            data.reception_date ? (
              <span className="tabular-nums">
                {formatCalendarDate(data.reception_date)}
              </span>
            ) : (
              "No aplica"
            )
          }
          muted={!data.reception_date}
        />

        <WarehouseCell
          label="Nro. de orden de compra"
          value={
            data.purchase_order_number ? (
              <span className="tabular-nums">{data.purchase_order_number}</span>
            ) : (
              "—"
            )
          }
          muted={!data.purchase_order_number}
        />

        <WarehouseCell
          label="Remitente"
          value={data.sender || "—"}
          muted={!data.sender}
        />

        <WarehouseCell
          label="Origen"
          value={data.origin || "—"}
          muted={!data.origin}
        />

        <WarehouseCell
          label="Destino"
          value={data.destination || "—"}
          muted={!data.destination}
        />

        <WarehouseCell
          label={isOtherSource ? "¿De dónde viene?" : "Justificación"}
          value={data.justification || "—"}
          muted={!data.justification}
          className="sm:col-span-2 lg:col-span-3"
        />
      </div>
    </PanelSection>
  );
}
