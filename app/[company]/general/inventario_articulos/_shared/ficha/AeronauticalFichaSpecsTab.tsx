"use client";

import {
  AlertTriangle,
  CalendarDays,
  FileText,
  Gauge,
  Hash,
  Package,
  Timer,
} from "lucide-react";

import { PanelSection } from "@/components/forms/PanelSection";
import { TagBadge } from "@/components/misc/TagBadge";
import { formatCalendarDate } from "@/lib/date";
import { formatCondition } from "@/lib/warehouse/conditions";
import { toolStatusLabelEs } from "@/lib/warehouse/statuses";
import { cn, formatQuantity } from "@/lib/utils";
import type { AeronauticalArticleFicha } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";

interface AeronauticalFichaSpecsTabProps {
  data: AeronauticalArticleFicha;
  category: string | null;
  simpleOnly?: boolean;
}

const SHELF_LIFE_UNIT_LABEL: Record<string, string> = {
  DAYS: "días",
  MONTHS: "meses",
  YEARS: "años",
};

/**
 * Celda fija de ficha técnica: conserva estructura y ritmo visual uniforme
 * tanto cuando todos los campos tienen valor como cuando alguno está vacío.
 */
function FichaCell({
  label,
  value,
  subValue,
  muted = false,
  className,
}: {
  label: string;
  value: React.ReactNode;
  subValue?: React.ReactNode;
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
      {subValue && (
        <p className="mt-0.5 text-xs text-muted-foreground wrap-anywhere">
          {subValue}
        </p>
      )}
    </div>
  );
}

function LifeLimitBlock({
  title,
  hint,
  hours,
  cycles,
  calendar,
}: {
  title: string;
  hint: string;
  hours?: number | null;
  cycles?: number | null;
  calendar?: string | null;
}) {
  return (
    <div className="space-y-2 rounded-lg border border-border/60 bg-muted/15 p-3 dark:bg-slate-900/40">
      <div>
        <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <FichaCell
          label="Horas"
          value={hours ? `${hours} h` : "No aplica"}
          muted={!hours}
          className="bg-background dark:bg-slate-900/80"
        />
        <FichaCell
          label="Ciclos"
          value={cycles ? `${cycles} ciclos` : "No aplica"}
          muted={!cycles}
          className="bg-background dark:bg-slate-900/80"
        />
        <FichaCell
          label="Fecha tope"
          value={
            calendar ? (
              <span className="tabular-nums">
                {formatCalendarDate(calendar)}
              </span>
            ) : (
              "No aplica"
            )
          }
          muted={!calendar}
          className="bg-background dark:bg-slate-900/80"
        />
      </div>
    </div>
  );
}

export function AeronauticalFichaSpecsTab({
  data,
  category,
  simpleOnly = false,
}: AeronauticalFichaSpecsTabProps) {
  const altPartNumbers = (data.alternative_part_number ?? []).filter(Boolean);
  const ataCode = data.ata_code || data.batch?.ata_code;
  const condition = formatCondition(data.condition?.name);
  const conditionHasTranslation =
    condition && condition.es.toLowerCase() !== condition.en.toLowerCase();

  const locationValue = [data.batch?.warehouse?.name, data.zone]
    .filter(Boolean)
    .join(" · ");

  const consumableUnit =
    data.consumable?.baseUnit?.label ??
    data.consumable?.base_unit?.label ??
    data.batch?.unit?.label ??
    "u";

  const observations =
    data.description && data.description.trim() !== data.batch?.name?.trim()
      ? data.description.trim()
      : null;

  const isConsumable = category === "CONSUMABLE";
  const isTool = category === "TOOL";
  const isPartOrComponent = category === "COMPONENT" || category === "PART";

  const partComp = data.partComponent;
  const hasHardTime = Boolean(
    partComp?.hard_time_hours ||
      partComp?.hard_time_cycles ||
      partComp?.hard_time_calendar,
  );

  const shelfLifeText = (() => {
    if (!partComp?.shelf_life) return null;
    const rawUnit = partComp.shelf_life_unit?.toUpperCase();
    const unitLabel = rawUnit
      ? (SHELF_LIFE_UNIT_LABEL[rawUnit] ?? partComp.shelf_life_unit)
      : null;
    return unitLabel
      ? `${partComp.shelf_life} ${unitLabel}`
      : String(partComp.shelf_life);
  })();

  const calibrationPeriodLabel = (() => {
    const days = data.tool?.next_calibration;
    if (!days) return null;
    return Number(days) === 365 ? "Anual (365 días)" : `${days} días`;
  })();

  return (
    <div className="space-y-4">
      {/* Bloque 1: Identificación (estructura fija de 3 columnas según los formularios) */}
      <PanelSection icon={Hash} title="Identificación" compact>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <FichaCell
            label="Nro. de parte"
            value={<span className="tabular-nums">{data.part_number}</span>}
          />

          <FichaCell
            label={isConsumable ? "Nro. de lote" : "Serial"}
            value={
              <span className="tabular-nums">
                {isConsumable
                  ? data.consumable?.lot_number || data.serial || "—"
                  : data.serial || "—"}
              </span>
            }
            muted={
              isConsumable
                ? !(data.consumable?.lot_number || data.serial)
                : !data.serial
            }
          />

          {isTool ? (
            <FichaCell
              label="Modelo"
              value={data.tool?.model || "—"}
              muted={!data.tool?.model}
            />
          ) : isPartOrComponent ? (
            <FichaCell
              label="Código ATA"
              value={
                ataCode ? (
                  <span className="tabular-nums">{ataCode}</span>
                ) : (
                  "—"
                )
              }
              muted={!ataCode}
            />
          ) : (
            <FichaCell
              label="Fabricante"
              value={data.manufacturer?.name || "—"}
              muted={!data.manufacturer?.name}
            />
          )}

          {!isConsumable && (
            <FichaCell
              label="Fabricante"
              value={data.manufacturer?.name || "—"}
              muted={!data.manufacturer?.name}
            />
          )}

          {!isTool && (
            <FichaCell
              label="Condición"
              value={condition ? condition.en : "—"}
              subValue={
                conditionHasTranslation ? `(${condition.es})` : undefined
              }
              muted={!condition}
            />
          )}

          {!simpleOnly && (
            <>
              <FichaCell
                label="Ubicación interna"
                value={locationValue || "—"}
                muted={!locationValue}
              />

              <FichaCell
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
            </>
          )}

          {altPartNumbers.length > 0 && (
            <FichaCell
              label="Nros. de parte alternos"
              className="sm:col-span-2 lg:col-span-3"
              value={
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {altPartNumbers.map((alt) => (
                    <TagBadge key={alt} tone="slate" className="tabular-nums">
                      {alt}
                    </TagBadge>
                  ))}
                </div>
              }
            />
          )}

          {data.is_pma && (
            <FichaCell
              label="Aprobación PMA"
              className="sm:col-span-2 lg:col-span-3"
              value={
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <TagBadge tone="blue">PMA</TagBadge>
                  {data.oem_part_number && (
                    <span className="text-xs text-muted-foreground">
                      Reemplaza a OEM:{" "}
                      <span className="font-medium text-foreground">
                        {data.oem_part_number}
                      </span>
                    </span>
                  )}
                </div>
              }
            />
          )}

          {!data.is_pma && (data.pma_part_numbers?.length ?? 0) > 0 && (
            <FichaCell
              label="Nros. de parte PMA equivalentes"
              className="sm:col-span-2 lg:col-span-3"
              value={
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {data.pma_part_numbers!.map((pma) => (
                    <TagBadge key={pma} tone="blue" className="tabular-nums">
                      {pma}
                    </TagBadge>
                  ))}
                </div>
              }
            />
          )}
        </div>
      </PanelSection>

      {/* Bloque 2A: Componente / Parte — Fechas + Límites de vida */}
      {isPartOrComponent && (
        <>
          <PanelSection
            icon={CalendarDays}
            title={
              category === "COMPONENT"
                ? "Fechas del componente"
                : "Fechas de la parte"
            }
            compact
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <FichaCell
                label="Fecha de fabricación"
                value={
                  partComp?.fabrication_date ? (
                    <span className="tabular-nums">
                      {formatCalendarDate(partComp.fabrication_date)}
                    </span>
                  ) : (
                    "No aplica"
                  )
                }
                muted={!partComp?.fabrication_date}
              />
              <FichaCell
                label="Próximo vencimiento"
                value={
                  partComp?.expiration_date ? (
                    <span className="tabular-nums">
                      {formatCalendarDate(partComp.expiration_date)}
                    </span>
                  ) : (
                    "No aplica"
                  )
                }
                muted={!partComp?.expiration_date}
              />
              <FichaCell
                label="Shelf Life"
                value={shelfLifeText || "No aplica"}
                muted={!shelfLifeText}
              />
            </div>
          </PanelSection>

          <PanelSection
            icon={Timer}
            title="Límites de vida"
            hint="Tiempo máximo de servicio y mantenimiento programado."
            compact
          >
            <div className="space-y-3">
              <LifeLimitBlock
                title="Life Limit"
                hint="Vida total del artículo antes de su retiro definitivo."
                hours={partComp?.life_limit_part_hours}
                cycles={partComp?.life_limit_part_cycles}
                calendar={partComp?.life_limit_part_calendar}
              />

              {hasHardTime && (
                <LifeLimitBlock
                  title="Hard Time"
                  hint="Intervalo entre overhauls o revisiones mayores."
                  hours={partComp?.hard_time_hours}
                  cycles={partComp?.hard_time_cycles}
                  calendar={partComp?.hard_time_calendar}
                />
              )}
            </div>
          </PanelSection>
        </>
      )}

      {/* Bloque 2B: Consumible — Cantidad/unidad base + Fechas del consumible */}
      {isConsumable && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <PanelSection
            icon={Package}
            title="Cantidad y unidad base"
            compact
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <FichaCell
                label="Cantidad disponible"
                value={
                  <span className="tabular-nums">
                    {formatQuantity(Number(data.consumable?.quantity ?? 0))}{" "}
                    {consumableUnit}
                  </span>
                }
              />
              <FichaCell
                label="Unidad base"
                value={consumableUnit}
              />
              <FichaCell
                label="Mercancía peligrosa"
                className="sm:col-span-2"
                value={
                  data.batch?.is_hazardous ? (
                    <TagBadge tone="amber" icon={AlertTriangle}>
                      Sí, mercancía peligrosa
                    </TagBadge>
                  ) : (
                    "No"
                  )
                }
                muted={!data.batch?.is_hazardous}
              />
            </div>
          </PanelSection>

          <PanelSection
            icon={CalendarDays}
            title="Fechas del consumible"
            compact
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <FichaCell
                label="Fecha de fabricación"
                value={
                  data.consumable?.fabrication_date ? (
                    <span className="tabular-nums">
                      {formatCalendarDate(data.consumable.fabrication_date)}
                    </span>
                  ) : (
                    "No aplica"
                  )
                }
                muted={!data.consumable?.fabrication_date}
              />
              <FichaCell
                label="Fecha de caducidad"
                value={
                  data.consumable?.expiration_date ? (
                    <span className="tabular-nums">
                      {formatCalendarDate(data.consumable.expiration_date)}
                    </span>
                  ) : (
                    "No aplica"
                  )
                }
                muted={!data.consumable?.expiration_date}
              />
              <FichaCell
                label="Shelf Life"
                className="sm:col-span-2"
                value={
                  data.consumable?.shelf_life ? (
                    <span className="tabular-nums">
                      {formatCalendarDate(data.consumable.shelf_life)}
                    </span>
                  ) : (
                    "No aplica"
                  )
                }
                muted={!data.consumable?.shelf_life}
              />
            </div>
          </PanelSection>
        </div>
      )}

      {/* Bloque 2C: Herramienta — Calibración */}
      {isTool && (
        <PanelSection
          icon={Gauge}
          title="Calibración"
          hint={
            simpleOnly
              ? "Estado actual de calibración de la herramienta."
              : "Control y ciclo de calibración de la herramienta."
          }
          compact
        >
          <div
            className={cn(
              "grid grid-cols-1 gap-2.5",
              !simpleOnly && "sm:grid-cols-2 lg:grid-cols-4",
            )}
          >
            <FichaCell
              label="Estado de calibración"
              value={
                data.tool?.status ? (
                  <TagBadge
                    tone={
                      data.tool.status === "CALIBRATED"
                        ? "emerald"
                        : data.tool.status === "IN_CALIBRATION"
                          ? "amber"
                          : data.tool.status === "NOT_APPLICABLE"
                            ? "slate"
                            : "rose"
                    }
                  >
                    {toolStatusLabelEs(data.tool.status)}
                  </TagBadge>
                ) : (
                  "No aplica"
                )
              }
              muted={!data.tool?.status}
            />
            {!simpleOnly && (
              <>
                <FichaCell
                  label="¿Requiere calibración?"
                  value={data.tool?.needs_calibration ? "Sí" : "No"}
                />
                <FichaCell
                  label="Última calibración"
                  value={
                    data.tool?.calibration_date ? (
                      <span className="tabular-nums">
                        {formatCalendarDate(data.tool.calibration_date)}
                      </span>
                    ) : (
                      "No aplica"
                    )
                  }
                  muted={!data.tool?.calibration_date}
                />
                <FichaCell
                  label="Periodo de calibración"
                  value={calibrationPeriodLabel || "No aplica"}
                  muted={!calibrationPeriodLabel}
                />
              </>
            )}
          </div>
        </PanelSection>
      )}

      {/* Bloque 3 (dinámico): Observaciones, solo si fueron registradas (oculto para Mantenimiento operativo) */}
      {!simpleOnly && observations && (
        <PanelSection icon={FileText} title="Observaciones" compact>
          <p className="text-sm leading-relaxed text-slate-700 wrap-anywhere dark:text-slate-200">
            {observations}
          </p>
        </PanelSection>
      )}
    </div>
  );
}
