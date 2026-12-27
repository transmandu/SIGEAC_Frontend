"use client";

import Image from "next/image";
import {
  AlertTriangle,
  Drill,
  Layers,
  MapPin,
  Package,
  PaintBucket,
  Puzzle,
} from "lucide-react";

import { TagBadge } from "@/components/misc/TagBadge";
import { formatCondition } from "@/lib/warehouse/conditions";
import { statusDisplay, toolStatusLabelEs } from "@/lib/warehouse/statuses";
import { formatQuantity } from "@/lib/utils";
import type {
  AeronauticalArticleFicha,
  InventoryCapabilities,
} from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";

interface AeronauticalFichaHeroProps {
  data: AeronauticalArticleFicha;
  category: string | null;
  isAvailable: boolean;
  capabilities: InventoryCapabilities;
}

const CATEGORY_ICON_MAP = {
  COMPONENT: Puzzle,
  PART: Layers,
  CONSUMABLE: PaintBucket,
  TOOL: Drill,
} as const;

function SpecTile({
  label,
  value,
  subValue,
}: {
  label: string;
  value: React.ReactNode;
  subValue?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-slate-200/80 bg-white/90 px-3 py-2 dark:border-slate-700/60 dark:bg-slate-900/70">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-0.5 text-sm font-semibold text-foreground wrap-anywhere">
        {value || "—"}
      </div>
      {subValue && (
        <p className="text-xs text-muted-foreground wrap-anywhere">{subValue}</p>
      )}
    </div>
  );
}

export function AeronauticalFichaHero({
  data,
  category,
  isAvailable,
  capabilities,
}: AeronauticalFichaHeroProps) {
  const CategoryIcon =
    (category && CATEGORY_ICON_MAP[category as keyof typeof CATEGORY_ICON_MAP]) ||
    Package;

  const condition = formatCondition(data.condition?.name);
  const conditionHasTranslation =
    condition && condition.es.toLowerCase() !== condition.en.toLowerCase();

  const locationText = [data.batch?.warehouse?.name, data.zone]
    .filter(Boolean)
    .join(" · ");

  const consumableUnit =
    data.consumable?.baseUnit?.label ??
    data.consumable?.base_unit?.label ??
    data.batch?.unit?.label ??
    "u";

  return (
    <div className="rounded-xl border border-slate-200 bg-linear-to-br from-slate-50/90 via-white to-white p-4 dark:border-slate-700/60 dark:from-slate-900/90 dark:via-slate-900/65 dark:to-slate-900/50">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* Miniatura o recuadro identificativo por categoría */}
        <div className="mx-auto shrink-0 sm:mx-0">
          {data.image ? (
            <div className="relative size-24 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs sm:size-28 dark:border-slate-700/70">
              <Image
                src={data.image}
                alt={data.part_number}
                fill
                unoptimized
                className="object-contain p-1"
              />
            </div>
          ) : (
            <div className="grid size-24 place-items-center rounded-xl border border-primary/15 bg-primary/5 text-primary sm:size-28 dark:border-primary/25 dark:bg-primary/10">
              <CategoryIcon className="size-9 opacity-80" />
            </div>
          )}
        </div>

        {/* Estado + descripción + resumen rápido */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {isAvailable ? (
              <TagBadge tone="emerald">Disponible</TagBadge>
            ) : (
              <>
                <TagBadge tone="rose">No disponible</TagBadge>
                {!capabilities.showSimpleAvailabilityOnly &&
                  data.status &&
                  data.status !== "STORED" && (
                    <TagBadge tone="slate">
                      {statusDisplay(data.status)}
                    </TagBadge>
                  )}
              </>
            )}

            {data.batch?.is_hazardous && (
              <TagBadge tone="amber" icon={AlertTriangle}>
                Mercancía peligrosa
              </TagBadge>
            )}

            {category === "TOOL" && data.tool?.status && (
              <TagBadge
                tone={
                  data.tool.status === "CALIBRATED"
                    ? "emerald"
                    : data.tool.status === "IN_CALIBRATION"
                      ? "amber"
                      : "rose"
                }
              >
                {toolStatusLabelEs(data.tool.status)}
              </TagBadge>
            )}
          </div>

          {(data.batch?.name || data.description) && (
            <p className="text-sm font-medium leading-snug text-slate-700 dark:text-slate-200">
              {data.batch?.name || data.description}
            </p>
          )}

          <div
            className={
              capabilities.showSimpleAvailabilityOnly
                ? "grid grid-cols-2 gap-2 sm:grid-cols-3"
                : "grid grid-cols-2 gap-2 lg:grid-cols-4"
            }
          >
            <SpecTile
              label={category === "CONSUMABLE" ? "Nro. de lote" : "Serial"}
              value={
                <span className="tabular-nums">
                  {category === "CONSUMABLE"
                    ? data.consumable?.lot_number || data.serial || "—"
                    : data.serial || "—"}
                </span>
              }
            />

            <SpecTile
              label="Condición"
              value={condition ? condition.en : "—"}
              subValue={conditionHasTranslation ? `(${condition.es})` : undefined}
            />

            {!capabilities.showSimpleAvailabilityOnly && (
              <SpecTile
                label="Ubicación"
                value={
                  locationText ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
                      <span>{locationText}</span>
                    </span>
                  ) : (
                    "—"
                  )
                }
              />
            )}

            {category === "CONSUMABLE" && data.consumable ? (
              <SpecTile
                label="Stock disponible"
                value={
                  <span
                    className={
                      isAvailable
                        ? "tabular-nums text-emerald-700 dark:text-emerald-400"
                        : "tabular-nums text-rose-700 dark:text-rose-400"
                    }
                  >
                    {formatQuantity(Number(data.consumable.quantity ?? 0))}{" "}
                    {consumableUnit}
                  </span>
                }
              />
            ) : (
              <SpecTile
                label="Fabricante"
                value={data.manufacturer?.name || "—"}
                subValue={
                  category === "TOOL" && data.tool?.model
                    ? `Modelo: ${data.tool.model}`
                    : undefined
                }
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
