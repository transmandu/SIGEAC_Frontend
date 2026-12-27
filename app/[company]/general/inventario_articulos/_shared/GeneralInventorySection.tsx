"use client";

import { useMemo, useState } from "react";
import type { ColumnFiltersState, SortingState } from "@tanstack/react-table";
import { Eye } from "lucide-react";

import { DataTableColumnHeader } from "@/components/tables/DataTableHeader";
import { groupedConsulta } from "@/components/tables/GeneralArticleConsultaColumns";
import { useDebounce } from "@/hooks/helpers/useDebounce";
import { useCompanyInventoryGeneralArticles } from "@/hooks/mantenimiento/almacen/inventario/useCompanyInventoryGeneralArticles";
import type { AppColumnDef } from "@/lib/table";
import type { CompanyInventoryGeneralArticle } from "@/types/inventory";
import type { InventoryCapabilities } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import { AvailabilityDisplay } from "./AvailabilityDisplay";
import { GeneralArticleFichaDialog } from "./GeneralArticleFichaDialog";
import { GeneralIndividualsDialog } from "./GeneralIndividualsDialog";
import { InventoryDataTable } from "./InventoryDataTable";
import { InventoryRowActionButton } from "./InventoryRowActionButton";
import { InventoryToolbar } from "./InventoryToolbar";

interface GeneralInventorySectionProps {
  capabilities: InventoryCapabilities;
  active?: boolean;
  selectedTrailArticleId?: number | null;
  onSelectForPurchaseTrail?: (article: CompanyInventoryGeneralArticle) => void;
  getRowMark?: (
    article: CompanyInventoryGeneralArticle,
  ) => "active" | "recent" | "fading" | undefined;
}

export function GeneralInventorySection({
  capabilities,
  active = true,
  selectedTrailArticleId = null,
  onSelectForPurchaseTrail,
  getRowMark,
}: GeneralInventorySectionProps) {
  const [search, setSearch] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const debouncedSearch = useDebounce(search, 350);

  const [fichaModal, setFichaModal] = useState<{
    open: boolean;
    articleId: number | null;
  }>({ open: false, articleId: null });
  const [individualsModal, setIndividualsModal] = useState<{
    open: boolean;
    id: number | null;
    title: string;
  }>({ open: false, id: null, title: "" });

  const colFilterValue = (id: string) => {
    const found = columnFilters.find((f) => f.id === id);
    return typeof found?.value === "string" && found.value.trim()
      ? found.value.trim()
      : undefined;
  };

  const descriptionCol = useDebounce(colFilterValue("description") ?? "", 300);
  const brandModelCol = useDebounce(colFilterValue("brand_model") ?? "", 300);
  const variantTypeCol = useDebounce(colFilterValue("variant_type") ?? "", 300);

  const sortBy = sorting[0]?.id;
  const sortDir: "asc" | "desc" | undefined = sorting[0]
    ? sorting[0].desc
      ? "desc"
      : "asc"
    : undefined;

  const { rows, total, isLoading, isFetching, pagination } =
    useCompanyInventoryGeneralArticles(
      {
        search: debouncedSearch || undefined,
        description_col: descriptionCol || undefined,
        brand_model_col: brandModelCol || undefined,
        variant_type_col: variantTypeCol || undefined,
        sort_by:
          sortBy === "availability"
            ? "quantity"
            : sortBy || undefined,
        sort_dir: sortDir,
      },
      active,
    );

  const isPurchasesMode =
    capabilities.canViewPurchaseTrail && Boolean(onSelectForPurchaseTrail);

  const columns = useMemo<AppColumnDef<CompanyInventoryGeneralArticle>[]>(
    () => [
      {
        accessorKey: "description",
        meta: { title: "Descripción", mobileTitle: true, filterable: true },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Descripción" filter />
        ),
        cell: ({ row }) => (
          <div className="mx-auto max-w-sm text-center">
            <p className="text-sm font-semibold text-slate-700 wrap-anywhere dark:text-slate-200">
              {row.original.description?.trim() || "—"}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "brand_model",
        meta: { title: "Marca / Modelo", filterable: true },
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="Marca / Modelo"
            filter
          />
        ),
        cell: ({ row }) => (
          <div className="mx-auto max-w-56 text-center text-sm text-slate-600 wrap-anywhere dark:text-slate-300">
            {row.original.brand_model?.trim() || "—"}
          </div>
        ),
      },
      {
        accessorKey: "variant_type",
        meta: { title: "Presentación", filterable: true },
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="Presentación / Especificación"
            filter
          />
        ),
        cell: ({ row }) => (
          <div className="mx-auto max-w-52 text-center text-sm text-slate-600 wrap-anywhere dark:text-slate-300">
            {row.original.variant_type?.trim() || "—"}
          </div>
        ),
      },
      {
        id: "availability",
        accessorKey: "available_quantity",
        meta: { title: "Disponibilidad" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Disponibilidad" />
        ),
        cell: ({ row }) => {
          const grouped = groupedConsulta(row.original);
          if (grouped) {
            return (
              <AvailabilityDisplay
                quantity={grouped.stock}
                groupedCount={grouped.stock}
              />
            );
          }

          return (
            <AvailabilityDisplay
              quantity={row.original.available_quantity}
              unit={row.original.unit?.value ?? row.original.unit?.label}
            />
          );
        },
      },
      {
        id: "actions",
        enableSorting: false,
        meta: { title: isPurchasesMode ? "Acciones" : "Ficha" },
        header: () => <span className="sr-only">Acciones</span>,
        cell: ({ row }) => {
          const article = row.original;

          if (isPurchasesMode) {
            return (
              <div className="flex items-center justify-center gap-1.5">
                <InventoryRowActionButton
                  mode="ficha"
                  icon={Eye}
                  tooltip="Ver ficha del artículo"
                  onClick={() =>
                    setFichaModal({ open: true, articleId: article.id })
                  }
                />
                <InventoryRowActionButton
                  mode="preview"
                  active={selectedTrailArticleId === article.id}
                  tooltip="Abrir trazabilidad de compras"
                  onClick={() => onSelectForPurchaseTrail?.(article)}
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
                onClick={() =>
                  setFichaModal({ open: true, articleId: article.id })
                }
              />
            </div>
          );
        },
      },
    ],
    [isPurchasesMode, onSelectForPurchaseTrail, selectedTrailArticleId],
  );

  return (
    <div className="space-y-4">
      <InventoryToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por descripción, marca, presentación o serial..."
        count={total}
        countLabel="artículos generales"
        isLoadingCount={isLoading}
      />

      <InventoryDataTable
        columns={columns}
        data={rows}
        isLoading={isLoading}
        isFetching={isFetching}
        isFiltered={Boolean(debouncedSearch.trim() || columnFilters.length > 0)}
        columnFilters={columnFilters}
        onColumnFiltersChange={setColumnFilters}
        sorting={sorting}
        onSortingChange={setSorting}
        onClearFilters={() => {
          setSearch("");
          setColumnFilters([]);
          setSorting([]);
        }}
        emptyTitle="No hay artículos generales en esta sede"
        emptyDescription="Cuando existan artículos generales registrados aparecerán aquí para consulta."
        pagination={pagination}
        onRowClick={(article) => {
          setFichaModal({ open: true, articleId: article.id });
        }}
        getRowMark={(article) =>
          getRowMark
            ? getRowMark(article)
            : selectedTrailArticleId === article.id
              ? "active"
              : undefined
        }
      />

      <GeneralArticleFichaDialog
        articleId={fichaModal.articleId}
        open={fichaModal.open}
        onOpenChange={(open) =>
          setFichaModal((prev) => ({ ...prev, open }))
        }
        onViewIndividuals={(id) => {
          const matched = rows.find((r) => r.id === id);
          setFichaModal((prev) => ({ ...prev, open: false }));
          setIndividualsModal({
            open: true,
            id,
            title: matched?.description ?? "Unidades identificadas",
          });
        }}
      />

      <GeneralIndividualsDialog
        articleId={individualsModal.id}
        articleTitle={individualsModal.title}
        open={individualsModal.open}
        onOpenChange={(open) =>
          setIndividualsModal((prev) => ({ ...prev, open }))
        }
      />
    </div>
  );
}
