"use client";

import { useMemo, useState } from "react";
import { Eye, Layers, Search, SearchX, X } from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCompanyPartNumberArticles } from "@/hooks/mantenimiento/almacen/inventario/useCompanyPartNumberArticles";
import type { CompanyInventoryFilters } from "@/hooks/mantenimiento/almacen/inventario/useCompanyInventoryArticles";
import type { CompanyInventoryArticle } from "@/types/inventory";
import { cn } from "@/lib/utils";
import {
  isInventoryUnitAvailable,
  sortGroupedInventoryUnits,
} from "@/app/[company]/general/inventario_articulos/_lib/inventory-grouping-rules";
import { AvailabilityDisplay } from "./AvailabilityDisplay";
import { ConditionDisplay } from "./ConditionDisplay";
import { InventoryRowActionButton } from "./InventoryRowActionButton";

interface PartNumberUnitsDialogProps {
  partNumber: string;
  filters: CompanyInventoryFilters;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  simpleAvailabilityOnly?: boolean;
  isPurchasesMode?: boolean;
  onSelectUnit: (article: CompanyInventoryArticle) => void;
  onSelectUnitTrail?: (article: CompanyInventoryArticle) => void;
}

export function PartNumberUnitsDialog({
  partNumber,
  filters,
  open,
  onOpenChange,
  simpleAvailabilityOnly = false,
  isPurchasesMode = false,
  onSelectUnit,
  onSelectUnitTrail,
}: PartNumberUnitsDialogProps) {
  const [serialFilter, setSerialFilter] = useState("");
  const { data, isLoading } = useCompanyPartNumberArticles(
    partNumber,
    filters,
    open,
  );
  const total = data?.total;

  const sortedAllUnits = useMemo(
    () => sortGroupedInventoryUnits(data?.rows ?? []),
    [data?.rows],
  );

  const availableCount = useMemo(
    () => sortedAllUnits.filter(isInventoryUnitAvailable).length,
    [sortedAllUnits],
  );

  const units = useMemo(() => {
    const term = serialFilter.trim().toLowerCase();
    if (!term) return sortedAllUnits;

    return sortedAllUnits.filter((item) => {
      const code = (item.serial ?? item.lot_number ?? "").toLowerCase();
      return code.includes(term);
    });
  }, [sortedAllUnits, serialFilter]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setSerialFilter("");
        onOpenChange(next);
      }}
    >
      <FormDialogContent
        lockOutside={false}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="sm:max-w-3xl"
        icon={Layers}
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums">{partNumber}</span>
            {total !== undefined && (
              <TagBadge
                tone={availableCount > 0 ? "emerald" : "rose"}
                className="tabular-nums"
              >
                {simpleAvailabilityOnly
                  ? `${availableCount} ${availableCount === 1 ? "disponible" : "disponibles"}`
                  : availableCount < total
                    ? `${availableCount} de ${total} disponibles`
                    : `${total} ${total === 1 ? "disponible" : "disponibles"}`}
              </TagBadge>
            )}
          </span>
        }
        description="Seleccione cualquier unidad para abrir su ficha detallada."
      >

        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={serialFilter}
              onChange={(e) => setSerialFilter(e.target.value)}
              placeholder="Filtrar por serial o lote..."
              aria-label="Filtrar por serial o lote"
              className={cn(fieldClass, "pr-9 pl-9")}
            />
            {serialFilter && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setSerialFilter("")}
                className="absolute top-1/2 right-2.5 z-10 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
            {isLoading ? (
              <div className="space-y-2.5 p-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-10 w-full rounded-lg" />
                ))}
              </div>
            ) : units.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={SearchX}
                  title="Sin unidades coincidentes"
                  description="No se encontraron unidades con ese serial o lote."
                />
              </div>
            ) : (
              <>
                {/* Escritorio (sm+) */}
                <div className="hidden overflow-x-auto sm:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50 hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-800">
                        <TableHead className="py-3 text-center text-[13px] font-medium">
                          Serial / Lote
                        </TableHead>
                        <TableHead className="py-3 text-center text-[13px] font-medium">
                          Condición
                        </TableHead>
                        <TableHead className="py-3 text-center text-[13px] font-medium">
                          Disponibilidad
                        </TableHead>
                        <TableHead className="py-3 text-center text-[13px] font-medium">
                          Acciones
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-border/60">
                      {units.map((unit) => (
                        <TableRow
                          key={unit.id}
                          className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                        >
                          <TableCell className="text-center text-sm font-semibold tabular-nums wrap-anywhere">
                            {unit.serial || unit.lot_number || "—"}
                          </TableCell>
                          <TableCell className="text-center">
                            <ConditionDisplay condition={unit.condition} />
                          </TableCell>
                          <TableCell className="text-center">
                            <AvailabilityDisplay
                              quantity={unit.available_quantity}
                              unit={unit.unit?.value ?? unit.unit?.label}
                              status={unit.status}
                              category={unit.category}
                              simpleOnly={simpleAvailabilityOnly}
                            />
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <InventoryRowActionButton
                                mode="ficha"
                                icon={Eye}
                                tooltip="Ver ficha del artículo"
                                onClick={() => onSelectUnit(unit)}
                              />
                              {isPurchasesMode && onSelectUnitTrail && (
                                <InventoryRowActionButton
                                  mode="preview"
                                  tooltip="Abrir trazabilidad de compras"
                                  onClick={() => onSelectUnitTrail(unit)}
                                />
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Móvil (< sm) */}
                <div className="divide-y divide-border/60 sm:hidden">
                  {units.map((unit) => (
                    <div key={unit.id} className="space-y-2.5 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                            Serial / Lote
                          </p>
                          <p className="text-sm font-semibold tabular-nums wrap-anywhere">
                            {unit.serial || unit.lot_number || "—"}
                          </p>
                        </div>
                        <div className="shrink-0 [&>div.items-center]:items-end [&>div.justify-center]:justify-end">
                          <AvailabilityDisplay
                            quantity={unit.available_quantity}
                            unit={unit.unit?.value ?? unit.unit?.label}
                            status={unit.status}
                            category={unit.category}
                            simpleOnly={simpleAvailabilityOnly}
                          />
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                          Condición
                        </p>
                        <div className="[&>div]:items-start">
                          <ConditionDisplay condition={unit.condition} />
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 border-t border-border/50 pt-2.5">
                        <InventoryRowActionButton
                          mode="ficha"
                          icon={Eye}
                          tooltip="Ver ficha del artículo"
                          onClick={() => onSelectUnit(unit)}
                        />
                        {isPurchasesMode && onSelectUnitTrail && (
                          <InventoryRowActionButton
                            mode="preview"
                            tooltip="Abrir trazabilidad de compras"
                            onClick={() => onSelectUnitTrail(unit)}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </FormDialogContent>
    </Dialog>
  );
}
