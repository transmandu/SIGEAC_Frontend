"use client";

import { useMemo, useState } from "react";
import type { ColumnFiltersState, SortingState } from "@tanstack/react-table";
import { addDays, format, parseISO } from "date-fns";
import {
  AlertTriangle,
  Drill,
  Eye,
  Layers,
  Package2,
  PaintBucket,
  Puzzle,
} from "lucide-react";

import {
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { TagBadge } from "@/components/misc/TagBadge";
import { DataTableColumnHeader } from "@/components/tables/DataTableHeader";
import { useDebounce } from "@/hooks/helpers/useDebounce";
import { useGetConditions } from "@/hooks/general/condiciones/useGetConditions";
import {
  useCompanyInventoryArticles,
  type CompanyInventoryFilters,
} from "@/hooks/mantenimiento/almacen/inventario/useCompanyInventoryArticles";
import type { InventoryCategory } from "@/hooks/mantenimiento/almacen/inventario/useWarehouseInventoryArticles";
import { parseCalendarDate } from "@/lib/date";
import type { AppColumnDef } from "@/lib/table";
import { cn, toAltPartNumbers } from "@/lib/utils";
import { formatCondition } from "@/lib/warehouse/conditions";
import { toolStatusLabelEs } from "@/lib/warehouse/statuses";
import type { CompanyInventoryArticle } from "@/types/inventory";
import type { InventoryCapabilities } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { formatGroupedUnitsButtonCounter } from "@/app/[company]/general/inventario_articulos/_lib/inventory-grouping-rules";
import { AeronauticalArticleFichaDialog } from "./AeronauticalArticleFichaDialog";
import { AvailabilityDisplay } from "./AvailabilityDisplay";
import { ConditionDisplay } from "./ConditionDisplay";
import { InventoryDataTable } from "./InventoryDataTable";
import { InventoryRowActionButton } from "./InventoryRowActionButton";
import { InventoryToolbar } from "./InventoryToolbar";
import { PartNumberUnitsDialog } from "./PartNumberUnitsDialog";

const parseDateLocal = (dateString: string): Date =>
  parseCalendarDate(dateString) ?? parseISO(dateString);

interface AeronauticalInventorySectionProps {
  capabilities: InventoryCapabilities;
  active?: boolean;
  selectedTrailArticleId?: number | null;
  onSelectForPurchaseTrail?: (article: CompanyInventoryArticle) => void;
  getRowMark?: (
    article: CompanyInventoryArticle,
  ) => "active" | "recent" | "fading" | undefined;
}

export function AeronauticalInventorySection({
  capabilities,
  active = true,
  selectedTrailArticleId = null,
  onSelectForPurchaseTrail,
  getRowMark,
}: AeronauticalInventorySectionProps) {
  const [category, setCategory] = useState<InventoryCategory>("all");
  const [hazardousOnly, setHazardousOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const debouncedSearch = useDebounce(search, 350);

  const [unitsModal, setUnitsModal] = useState<{
    open: boolean;
    partNumber: string;
  }>({ open: false, partNumber: "" });
  const [fichaModal, setFichaModal] = useState<{
    open: boolean;
    articleId: number | null;
  }>({ open: false, articleId: null });

  const { data: conditions } = useGetConditions();

  const colFilterValue = (id: string) => {
    const found = columnFilters.find((f) => f.id === id);
    return typeof found?.value === "string" && found.value.trim()
      ? found.value.trim()
      : undefined;
  };

  const partNumberCol = useDebounce(colFilterValue("part_number") ?? "", 300);
  const altPartNumberCol = useDebounce(
    colFilterValue("alternative_part_number") ?? "",
    300,
  );
  const serialCol = useDebounce(colFilterValue("serial") ?? "", 300);
  const descriptionCol = useDebounce(colFilterValue("description") ?? "", 300);
  const conditionCol = colFilterValue("condition");
  const toolStatusCol = colFilterValue("tool_status");

  const sortBy = sorting[0]?.id;
  const sortDir: "asc" | "desc" | undefined = sorting[0]
    ? sorting[0].desc
      ? "desc"
      : "asc"
    : undefined;

  const filters: CompanyInventoryFilters = useMemo(
    () => ({
      category,
      search: debouncedSearch || undefined,
      condition: conditionCol,
      is_hazardous: category === "CONSUMABLE" && hazardousOnly,
      part_number_col: partNumberCol || undefined,
      alt_part_number_col: altPartNumberCol || undefined,
      serial_col: serialCol || undefined,
      description_col: descriptionCol || undefined,
      tool_status: category === "TOOL" ? toolStatusCol : undefined,
      sort_by:
        sortBy === "description"
          ? "batch_name"
          : sortBy || undefined,
      sort_dir: sortDir,
    }),
    [
      altPartNumberCol,
      category,
      conditionCol,
      debouncedSearch,
      descriptionCol,
      hazardousOnly,
      partNumberCol,
      serialCol,
      sortBy,
      sortDir,
      toolStatusCol,
    ],
  );

  const conditionFilterOptions = useMemo(
    () =>
      (conditions ?? []).map((c) => {
        const formatted = formatCondition(c.name);
        if (!formatted) return { value: c.name, label: c.name };
        const hasTranslation =
          formatted.es.toLowerCase() !== formatted.en.toLowerCase();
        return {
          value: c.name,
          label: hasTranslation
            ? `${formatted.en} (${formatted.es})`
            : formatted.en,
        };
      }),
    [conditions],
  );

  const { rows, total, isLoading, isFetching, pagination, groupedBy } =
    useCompanyInventoryArticles(filters, active);

  const isPurchasesMode =
    capabilities.canViewPurchaseTrail && Boolean(onSelectForPurchaseTrail);

  const handleCategoryChange = (value: string) => {
    setCategory(value as InventoryCategory);
    setHazardousOnly(false);
    setColumnFilters([]);
    setSorting([]);
  };

  const handleRowOpen = (article: CompanyInventoryArticle) => {
    const isGroupedRow =
      groupedBy === "part_number" && article.serial_count > 1;

    if (isGroupedRow) {
      const hasStock = (article.stored_count ?? article.serial_count) > 0;
      if (hasStock || capabilities.canViewUnavailableDetails) {
        setUnitsModal({ open: true, partNumber: article.part_number });
      }
      return;
    }

    setFichaModal({ open: true, articleId: article.id });
  };

  const columns = useMemo<AppColumnDef<CompanyInventoryArticle>[]>(() => {
    const base: AppColumnDef<CompanyInventoryArticle>[] = [
      {
        accessorKey: "part_number",
        meta: { title: "Part Number", mobileTitle: true, filterable: true },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Part Number" filter />
        ),
        cell: ({ row }) => (
          <div className="text-center text-sm font-semibold text-slate-700 tabular-nums md:whitespace-nowrap max-md:wrap-anywhere dark:text-slate-200">
            {row.original.part_number}
          </div>
        ),
      },
      {
        accessorKey: "alternative_part_number",
        meta: { title: "Alt. Part Number", filterable: true },
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="Alt. Part Number"
            filter
          />
        ),
        cell: ({ row }) => {
          const alts = toAltPartNumbers(row.original.alternative_part_number);
          return (
            <div className="mx-auto max-w-44 text-center text-sm text-slate-600 tabular-nums wrap-anywhere dark:text-slate-300">
              {alts.length > 0 ? alts.join(" / ") : "—"}
            </div>
          );
        },
      },
      {
        accessorKey: "serial",
        meta: { title: "Serial / Lote", filterable: true },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Serial / Lote" filter />
        ),
        cell: ({ row }) => {
          const { serial, lot_number, serial_count } = row.original;
          return (
            <div className="text-center text-sm text-slate-600 tabular-nums dark:text-slate-300">
              {serial_count > 1 ? "—" : serial || lot_number || "—"}
            </div>
          );
        },
      },
      {
        accessorKey: "description",
        meta: { title: "Descripción", filterable: true },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Descripción" filter />
        ),
        cell: ({ row }) => (
          <div className="mx-auto max-w-xs text-center text-sm text-slate-600 line-clamp-2 wrap-anywhere dark:text-slate-300">
            {row.original.description || "Sin descripción"}
          </div>
        ),
      },
      {
        accessorKey: "condition",
        meta: { title: "Condición", filterable: true },
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="Condición"
            filterOptions={conditionFilterOptions}
          />
        ),
        cell: ({ row }) => {
          if (row.original.serial_count > 1) {
            return (
              <div className="text-center text-sm text-muted-foreground">—</div>
            );
          }

          return <ConditionDisplay condition={row.original.condition} />;
        },
      },
      {
        id: "availability",
        enableSorting: false,
        meta: { title: "Disponibilidad" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Disponibilidad" />
        ),
        cell: ({ row }) => {
          const art = row.original;
          if (art.serial_count > 1) {
            return (
              <AvailabilityDisplay
                quantity={art.stored_count ?? art.serial_count}
                groupedCount={art.stored_count ?? art.serial_count}
              />
            );
          }

          return (
            <AvailabilityDisplay
              quantity={art.available_quantity}
              unit={art.unit?.value ?? art.unit?.label}
              status={art.status}
              category={art.category}
              simpleOnly={capabilities.showSimpleAvailabilityOnly}
            />
          );
        },
      },
    ];

    if (category === "TOOL") {
      base.push({
        id: "tool_status",
        enableSorting: false,
        meta: { title: "Estado cal.", filterable: true },
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="Calibración"
            filterOptions={[
              { value: "CALIBRATED", label: "Calibrada" },
              { value: "IN_CALIBRATION", label: "En calibración" },
              { value: "EXPIRED", label: "Vencida" },
            ]}
          />
        ),
        cell: ({ row }) => {
          const toolStatus = row.original.tool?.status;
          if (!toolStatus) {
            return (
              <div className="text-center text-sm text-muted-foreground">—</div>
            );
          }
          return (
            <div className="flex justify-center">
              <TagBadge
                tone={
                  toolStatus === "CALIBRATED"
                    ? "emerald"
                    : toolStatus === "IN_CALIBRATION"
                      ? "amber"
                      : "rose"
                }
              >
                {toolStatusLabelEs(toolStatus)}
              </TagBadge>
            </div>
          );
        },
      });

      if (!capabilities.showSimpleAvailabilityOnly) {
        base.push(
          {
            id: "calibration_date",
            enableSorting: false,
            meta: { title: "Última cal." },
            header: ({ column }) => (
              <DataTableColumnHeader column={column} title="Última cal." />
            ),
            cell: ({ row }) => (
              <div className="text-center text-sm text-slate-600 tabular-nums dark:text-slate-300">
                {row.original.tool?.calibration_date
                  ? format(
                      parseDateLocal(row.original.tool.calibration_date),
                      "dd/MM/yyyy",
                    )
                  : "—"}
              </div>
            ),
          },
          {
            id: "next_calibration",
            enableSorting: false,
            meta: { title: "Próx. cal." },
            header: ({ column }) => (
              <DataTableColumnHeader column={column} title="Próxima cal." />
            ),
            cell: ({ row }) => {
              const tool = row.original.tool;
              return (
                <div className="text-center text-sm text-slate-600 tabular-nums dark:text-slate-300">
                  {tool?.next_calibration && tool.calibration_date
                    ? format(
                        addDays(
                          parseDateLocal(tool.calibration_date),
                          Number(tool.next_calibration),
                        ),
                        "dd/MM/yyyy",
                      )
                    : "—"}
                </div>
              );
            },
          },
        );
      }
    }

    base.push({
      id: "actions",
      enableSorting: false,
      meta: { title: isPurchasesMode ? "Acciones" : "Ficha" },
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const art = row.original;
        const isGroupedRow =
          groupedBy === "part_number" && art.serial_count > 1;

        if (isGroupedRow) {
          const hasStock = (art.stored_count ?? art.serial_count) > 0;
          const canOpenUnits =
            hasStock || capabilities.canViewUnavailableDetails;

          if (!canOpenUnits) {
            return (
              <div className="text-center text-xs text-muted-foreground">—</div>
            );
          }

          const storedCount = art.stored_count ?? art.serial_count;
          const unitsCounter = formatGroupedUnitsButtonCounter(
            storedCount,
            art.serial_count,
            capabilities.showSimpleAvailabilityOnly,
          );
          const unitsTooltip = !capabilities.showSimpleAvailabilityOnly
            ? `Ver unidades de ${art.part_number} (${storedCount} disponibles de ${art.serial_count} registradas)`
            : `Ver las ${storedCount} unidades disponibles de ${art.part_number}`;

          return (
            <div className="flex items-center justify-center">
              <InventoryRowActionButton
                mode="units"
                icon={Layers}
                count={unitsCounter}
                tooltip={unitsTooltip}
                onClick={() =>
                  setUnitsModal({ open: true, partNumber: art.part_number })
                }
              />
            </div>
          );
        }

        if (isPurchasesMode) {
          return (
            <div className="flex items-center justify-center gap-1.5">
              <InventoryRowActionButton
                mode="ficha"
                icon={Eye}
                tooltip="Ver ficha técnica y documentación"
                onClick={() => setFichaModal({ open: true, articleId: art.id })}
              />
              <InventoryRowActionButton
                mode="preview"
                active={selectedTrailArticleId === art.id}
                tooltip="Abrir trazabilidad de compras"
                onClick={() => onSelectForPurchaseTrail?.(art)}
              />
            </div>
          );
        }

        return (
          <div className="flex items-center justify-center">
            <InventoryRowActionButton
              mode="ficha"
              icon={Eye}
              tooltip="Ver ficha del artículo"
              onClick={() => setFichaModal({ open: true, articleId: art.id })}
            />
          </div>
        );
      },
    });

    return base;
  }, [
    capabilities.canViewUnavailableDetails,
    capabilities.showSimpleAvailabilityOnly,
    category,
    conditionFilterOptions,
    groupedBy,
    isPurchasesMode,
    onSelectForPurchaseTrail,
    selectedTrailArticleId,
  ]);

  const isFiltered = Boolean(
    debouncedSearch.trim() ||
      hazardousOnly ||
      category !== "all" ||
      columnFilters.length > 0,
  );

  return (
    <div className="space-y-4">
      <SegmentedTabs value={category} onValueChange={handleCategoryChange}>
        <SegmentedTabsList size="sm">
          <SegmentedTabsTrigger value="all">
            <Package2 className="size-3.5 shrink-0" />
            <span>Todos</span>
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value="COMPONENT">
            <Puzzle className="size-3.5 shrink-0" />
            <span>Componentes</span>
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value="PART">
            <Layers className="size-3.5 shrink-0" />
            <span>Partes</span>
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value="CONSUMABLE">
            <PaintBucket className="size-3.5 shrink-0" />
            <span>Consumibles</span>
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value="TOOL">
            <Drill className="size-3.5 shrink-0" />
            <span>Herramientas</span>
          </SegmentedTabsTrigger>
        </SegmentedTabsList>
      </SegmentedTabs>

      <InventoryToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por Part Number, alterno, serial, lote o descripción..."
        count={total}
        countLabel="artículos"
        isLoadingCount={isLoading}
        filters={
          category === "CONSUMABLE" ? (
            <button
              type="button"
              aria-pressed={hazardousOnly}
              onClick={() => setHazardousOnly((prev) => !prev)}
              className={cn(
                "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors max-sm:h-10 max-sm:w-full",
                hazardousOnly
                  ? "border-amber-500/45 bg-amber-500/12 text-amber-700 dark:border-amber-400/45 dark:bg-amber-400/15 dark:text-amber-300"
                  : "border-slate-200/60 bg-white/80 text-slate-600 hover:border-amber-400/50 hover:text-foreground dark:border-slate-700/60 dark:bg-slate-900/60 dark:text-slate-300",
              )}
            >
              <AlertTriangle className="size-3.5 shrink-0" />
              <span>Mercancía peligrosa</span>
            </button>
          ) : undefined
        }
      />

      <InventoryDataTable
        columns={columns}
        data={rows}
        isLoading={isLoading}
        isFetching={isFetching}
        isFiltered={isFiltered}
        columnFilters={columnFilters}
        onColumnFiltersChange={setColumnFilters}
        sorting={sorting}
        onSortingChange={setSorting}
        onClearFilters={() => {
          setSearch("");
          setCategory("all");
          setHazardousOnly(false);
          setColumnFilters([]);
          setSorting([]);
        }}
        emptyTitle="No hay artículos aeronáuticos en esta sede"
        emptyDescription="No se encontraron artículos aeronáuticos disponibles para los criterios actuales."
        pagination={pagination}
        onRowClick={handleRowOpen}
        isRowClickable={(article) => {
          const isGroupedRow =
            groupedBy === "part_number" && article.serial_count > 1;
          if (!isGroupedRow) return true;
          const hasStock = (article.stored_count ?? article.serial_count) > 0;
          return hasStock || capabilities.canViewUnavailableDetails;
        }}
        getRowMark={(article) =>
          getRowMark
            ? getRowMark(article)
            : selectedTrailArticleId === article.id
              ? "active"
              : undefined
        }
      />

      <PartNumberUnitsDialog
        partNumber={unitsModal.partNumber}
        filters={filters}
        open={unitsModal.open}
        onOpenChange={(open) => setUnitsModal((prev) => ({ ...prev, open }))}
        simpleAvailabilityOnly={capabilities.showSimpleAvailabilityOnly}
        isPurchasesMode={isPurchasesMode}
        onSelectUnit={(unit) => {
          // Conservamos el diálogo agrupado abierto debajo para que al cerrar
          // la ficha el usuario pueda revisar otra unidad sin volver a abrirlo.
          setFichaModal({ open: true, articleId: unit.id });
        }}
        onSelectUnitTrail={
          isPurchasesMode
            ? (unit) => {
                setUnitsModal((prev) => ({ ...prev, open: false }));
                onSelectForPurchaseTrail?.(unit);
              }
            : undefined
        }
      />

      <AeronauticalArticleFichaDialog
        articleId={fichaModal.articleId}
        open={fichaModal.open}
        onOpenChange={(open) =>
          setFichaModal((prev) => ({ ...prev, open }))
        }
        capabilities={capabilities}
      />
    </div>
  );
}
