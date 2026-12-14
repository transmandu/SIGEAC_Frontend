"use client";

import { useMemo, useState, useCallback } from "react";
import type { ColumnFiltersState, SortingState } from "@tanstack/react-table";
import { toast } from "sonner";

import { ContentLayout } from "@/components/layout/ContentLayout";

import { useAuth } from "@/contexts/AuthContext";
import { useCompanyStore } from "@/stores/CompanyStore";

import { DataTable } from "@/app/[company]/compras/data-table";
import { selectCostColumns } from "./columns";

import GroupedCostTable from "./_components/GroupedCostTable";

import CostToolbar from "./_components/CostToolbar";
import CostTypeToggle from "./_components/CostTypeToggle";
import CostSaveBar from "./_components/CostSaveBar";
import GeneralCostHistorySheet from "./_components/GeneralCostHistorySheet";

import { useCostDrafts } from "./hooks/useCostDrafts";

import { useDebounce } from "@/hooks/helpers/useDebounce";
import {
  useArticleCosts,
  useGeneralArticleCostHistory,
  useGeneralArticleCosts,
} from "@/hooks/mantenimiento/compras/gestion_costos/useCostListings";

import {
  useBulkUpdateArticleCost,
  useBulkUpdateGeneralCost,
} from "@/actions/mantenimiento/compras/gestion_costos/actions";
import type { GeneralCostRow } from "@/types/purchase";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  PurchasesHeading,
  PurchasesToolbar,
} from "@/app/[company]/compras/_components/PurchasesPageParts";

type CostType = "ARTICLE" | "GENERAL";

type Category = "all" | "COMPONENT" | "PART" | "CONSUMABLE" | "TOOL";

// Deben coincidir con los roles que la ruta exige en el servidor.
const ARTICLE_COST_ROLES = [
  "ANALISTA_COMPRAS",
  "JEFE_COMPRAS",
  "SUPERUSER",
  "JEFE_ADMINISTRACION",
  "ANALISTA_ADMINISTRACION",
];
const GENERAL_COST_ROLES = [
  "ASISTENTE_COMPRAS",
  "SUPERUSER",
  "JEFE_ADMINISTRACION",
  "ANALISTA_ADMINISTRACION",
];

const CostManagementPage = () => {
  const { user } = useAuth();
  const { selectedCompany } = useCompanyStore();

  const userRoles = useMemo(
    () => user?.roles?.map((role) => role.name) ?? [],
    [user],
  );

  const canViewArticleCosts =
    !!selectedCompany?.isOMAC &&
    ARTICLE_COST_ROLES.some((role) => userRoles.includes(role));

  const canViewGeneralCosts = GENERAL_COST_ROLES.some((role) =>
    userRoles.includes(role),
  );

  const showTypeToggle = canViewArticleCosts && canViewGeneralCosts;

  const [selectedType, setSelectedType] = useState<CostType>("ARTICLE");
  const [category, setCategory] = useState<Category>("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim(), 350);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([]);

  const [groupBy, setGroupBy] = useState<string>("NONE");

  // Con acceso a un solo tipo, ese es el que se ve: no hay nada que elegir.
  const type: CostType =
    !canViewArticleCosts && canViewGeneralCosts
      ? "GENERAL"
      : !canViewGeneralCosts && canViewArticleCosts
        ? "ARTICLE"
        : selectedType;

  // La agrupación, búsqueda, filtros y orden de un tipo no aplican al otro.
  const handleTypeChange = (next: CostType) => {
    setSelectedType(next);
    setGroupBy("NONE");
    setSearch("");
    setColumnFilters([]);
    setSorting([]);
  };

  const getColFilter = (id: string) => {
    const val = columnFilters.find((f) => f.id === id)?.value;
    return typeof val === "string" ? val.trim() : "";
  };

  const debouncedPartNumber = useDebounce(getColFilter("part_number"), 350);
  const debouncedBatchName = useDebounce(getColFilter("batch_name"), 350);
  const debouncedSerial = useDebounce(getColFilter("serial"), 350);
  const debouncedCondition = useDebounce(getColFilter("condition"), 350);
  const debouncedDescription = useDebounce(getColFilter("description"), 350);
  const debouncedBrandModel = useDebounce(getColFilter("brand_model"), 350);
  const debouncedVariantType = useDebounce(getColFilter("variant_type"), 350);

  const activeSort = sorting[0];
  const sort_by = activeSort?.id ?? undefined;
  const sort_dir: "asc" | "desc" | undefined = activeSort
    ? activeSort.desc
      ? "desc"
      : "asc"
    : undefined;

  const isFlat = groupBy === "NONE";

  // Búsqueda, filtros por columna, orden y agrupación los resuelve el servidor:
  // con cursor el cliente solo tiene la página actual. En modo agrupado los
  // filtros/orden por columna no aplican al cursor de grupos.
  const articleFilters = {
    search: debouncedSearch || undefined,
    group_by: isFlat ? undefined : groupBy,
    part_number: isFlat ? debouncedPartNumber || undefined : undefined,
    batch_name: isFlat ? debouncedBatchName || undefined : undefined,
    serial: isFlat ? debouncedSerial || undefined : undefined,
    condition: isFlat ? debouncedCondition || undefined : undefined,
    sort_by: isFlat ? sort_by : undefined,
    sort_dir: isFlat ? sort_dir : undefined,
  };

  const generalFilters = {
    search: debouncedSearch || undefined,
    group_by: isFlat ? undefined : groupBy,
    description: isFlat ? debouncedDescription || undefined : undefined,
    brand_model: isFlat ? debouncedBrandModel || undefined : undefined,
    variant_type: isFlat ? debouncedVariantType || undefined : undefined,
    sort_by: isFlat ? sort_by : undefined,
    sort_dir: isFlat ? sort_dir : undefined,
  };

  const articles = useArticleCosts(
    { ...articleFilters, category },
    type === "ARTICLE" && canViewArticleCosts,
  );

  const generals = useGeneralArticleCosts(
    generalFilters,
    type === "GENERAL" && canViewGeneralCosts,
  );

  const listing = type === "ARTICLE" ? articles : generals;
  const rows = listing.rows as Array<{
    id: number;
    cost?: number;
    group_key?: string;
  }>;

  const {
    drafts: costDrafts,
    hasChanges,
    onCostChange,
    clearDrafts,
  } = useCostDrafts(type);

  const bulkArticleMutation = useBulkUpdateArticleCost();
  const bulkGeneralMutation = useBulkUpdateGeneralCost();

  const handleSave = useCallback(() => {
    const updates = Object.entries(costDrafts).map(([id, value]) => ({
      id: Number(id),
      cost: Number(value),
    }));

    if (!updates.length) return;

    // Un borrador como "." o "1." no es un número: mandarlo como NaN lo
    // convertiría en null en el servidor.
    if (updates.some((update) => !Number.isFinite(update.cost))) {
      toast.error(
        "Hay costos con un valor no válido. Corríjalos para guardar.",
      );
      return;
    }

    const payload = {
      company: selectedCompany?.slug!,
      updates,
    };

    const mutation =
      type === "ARTICLE" ? bulkArticleMutation : bulkGeneralMutation;

    mutation.mutate(payload, { onSuccess: clearDrafts });
  }, [
    costDrafts,
    type,
    selectedCompany,
    bulkArticleMutation,
    bulkGeneralMutation,
    clearDrafts,
  ]);

  const [historyRow, setHistoryRow] = useState<GeneralCostRow | null>(null);
  const history = useGeneralArticleCostHistory(historyRow?.id ?? null);

  const columns = selectCostColumns(type, category);

  const tableMeta = {
    costDrafts,
    onCostChange,
    onViewHistory: setHistoryRow,
  };

  const groupedUnit = groupBy === "NONE" ? "artículo(s)" : "grupo(s)";
  const summary =
    listing.total !== undefined
      ? `${listing.total.toLocaleString("es-VE")} ${groupedUnit}`
      : undefined;

  const cursorPagination = { ...listing.pagination, summary };

  return (
    <ContentLayout
      title="Gestión de Costos"
      loading={
        !selectedCompany?.slug || (listing.isLoading && !listing.isError)
      }
      loadingProgress={{
        completed:
          Number(Boolean(selectedCompany?.slug)) +
          Number(!listing.isLoading || listing.isError),
        total: 2,
      }}
    >
      <div className="flex flex-col gap-6">
        <PageHeader />

        <PurchasesHeading
          heading="Gestión de Costos"
          description="Administre y actualice los costos unitarios de artículos y otros elementos del inventario aeronáutico y general."
        />

        <div className="flex justify-center">
          <CostTypeToggle
            type={type}
            setType={handleTypeChange}
            category={category}
            setCategory={setCategory}
            showTabs={showTypeToggle}
          />
        </div>

        <PurchasesToolbar>
          <CostToolbar
            search={search}
            setSearch={setSearch}
            groupBy={groupBy}
            setGroupBy={setGroupBy}
            type={type}
          />

          <span className="text-xs text-muted-foreground tabular-nums">
            {summary}
          </span>
        </PurchasesToolbar>

        {/* Los borradores se conservan al cambiar de página: se guardan todos
            juntos. */}
        <CostSaveBar
          hasChanges={hasChanges}
          modifiedCount={Object.keys(costDrafts).length}
          onSave={handleSave}
          onReset={clearDrafts}
        />

        {groupBy !== "NONE" ? (
          <GroupedCostTable
            data={rows}
            pagination={cursorPagination}
            isTransitioning={listing.isTransitioning}
            isLoading={listing.isLoading}
            isError={listing.isError}
            renderTable={(groupRows) => (
              <DataTable
                columns={columns}
                data={groupRows}
                meta={tableMeta}
                overflowVisible
                persistKey="gestion_costos"
              />
            )}
          />
        ) : (
          <DataTable
            columns={columns}
            data={rows}
            loading={listing.isLoading}
            error={listing.isError}
            meta={tableMeta}
            overflowVisible
            cursorPagination={cursorPagination}
            serverFilters={{
              value: columnFilters,
              onChange: setColumnFilters,
            }}
            serverSorting={{
              value: sorting,
              onChange: setSorting,
            }}
          />
        )}
      </div>

      <GeneralCostHistorySheet
        open={!!historyRow}
        onOpenChange={(open) => !open && setHistoryRow(null)}
        description={historyRow?.description}
        brandModel={historyRow?.brand_model ?? undefined}
        variantType={historyRow?.variant_type ?? undefined}
        history={history.data?.history}
        isLoading={history.isLoading}
      />
    </ContentLayout>
  );
};

export default CostManagementPage;
