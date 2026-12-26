"use client";

import { Fragment, type ReactNode, useMemo, useState } from "react";
import {
  type ColumnFiltersState,
  type ExpandedState,
  flexRender,
  type PaginationState,
  type RowData,
  type SortingState,
  useTable,
} from "@tanstack/react-table";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Inbox,
  SearchX,
} from "lucide-react";

import { EmptyState } from "@/components/misc/EmptyState";
import { DataTablePagination } from "@/components/tables/DataTablePagination";
import {
  MobileSortControl,
  type SortOption,
} from "@/components/tables/MobileSortControl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { appTableFeatures, type AppColumnDef, type AppRow } from "@/lib/table";
import { cn } from "@/lib/utils";

const SKELETON_ROWS = 5;

interface CoursesDataTableProps<TData extends RowData> {
  columns: AppColumnDef<TData>[];
  data: TData[];
  loading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  emptyMessage?: string;
  filtered?: boolean;
  onClearExternalFilters?: () => void;
  actions?: ReactNode;
  renderSubRow?: (row: AppRow<TData>) => ReactNode;
  getRowId?: (originalRow: TData, index: number) => string;
  initialSorting?: SortingState;
  pageSize?: number;
  meta?: Record<string, unknown>;
}

/**
 * Tabla dedicada y aislada del bloque `general/cursos` (sin acoplamiento con
 * `SettingsDataTable`). Implementa tarjetas móviles CSS, `MobileSortControl`,
 * `autoResetPageIndex: false`, subfilas expandibles y estados estandarizados.
 */
export function CoursesDataTable<TData extends RowData>({
  columns,
  data,
  loading = false,
  isError = false,
  errorMessage = "No se pudieron cargar los registros.",
  onRetry,
  emptyMessage = "No hay registros disponibles.",
  filtered = false,
  onClearExternalFilters,
  actions,
  renderSubRow,
  getRowId,
  initialSorting = [],
  pageSize = 15,
  meta,
}: CoursesDataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [expanded, setExpanded] = useState<ExpandedState>({});
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  });

  const handleColumnFiltersChange = (
    updater:
      ColumnFiltersState | ((prev: ColumnFiltersState) => ColumnFiltersState),
  ) => {
    setColumnFilters(updater);
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
    );
  };

  const maxPageIndex = Math.max(
    0,
    Math.ceil(data.length / Math.max(1, pagination.pageSize)) - 1,
  );
  const clampedPagination: PaginationState = {
    pageIndex: Math.min(pagination.pageIndex, maxPageIndex),
    pageSize: pagination.pageSize,
  };

  const table = useTable({
    features: appTableFeatures,
    data,
    columns,
    getRowId,
    autoResetPageIndex: false,
    state: {
      sorting,
      columnFilters,
      expanded,
      pagination: clampedPagination,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: handleColumnFiltersChange,
    onExpandedChange: setExpanded,
    onPaginationChange: setPagination,
    getRowCanExpand: renderSubRow ? () => true : undefined,
    meta,
  });

  const sortOptions = useMemo<SortOption[]>(
    () =>
      table
        .getAllLeafColumns()
        .filter((col) => col.getCanSort() && col.columnDef.meta?.title)
        .map((col) => ({
          id: col.id,
          title: col.columnDef.meta!.title!,
        })),
    [table],
  );

  const currentSort = sorting[0]
    ? { id: sorting[0].id, desc: sorting[0].desc }
    : undefined;

  const rows = table.getRowModel().rows;
  const hasColumnFilters = columnFilters.length > 0;
  const isFiltered = filtered || hasColumnFilters;

  const handleClearAllFilters = () => {
    setColumnFilters([]);
    onClearExternalFilters?.();
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Fila superior: acciones de creación (izquierda) + orden móvil */}
      {(actions || (!loading && sortOptions.length > 0)) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {actions ? (
            <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:*:flex-1">
              {actions}
            </div>
          ) : null}
          {!loading && sortOptions.length > 0 ? (
            <div className="w-full sm:w-auto md:hidden">
              <MobileSortControl
                options={sortOptions}
                value={currentSort}
                onChange={(next) =>
                  setSorting(next ? [{ id: next.id, desc: next.desc }] : [])
                }
              />
            </div>
          ) : null}
        </div>
      )}

      {/* Contenedor superficie §1 */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60 max-md:border-0 max-md:bg-transparent">
        {isError ? (
          <EmptyState
            icon={AlertTriangle}
            tone="error"
            title="No se pudo cargar la información"
            description={errorMessage}
            className="px-6 py-12 max-md:rounded-xl max-md:border max-md:border-slate-200 max-md:bg-white dark:max-md:border-slate-700/60 dark:max-md:bg-slate-900/60"
            action={
              onRetry ? (
                <Button variant="outline" size="sm" onClick={onRetry}>
                  Reintentar
                </Button>
              ) : undefined
            }
          />
        ) : loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: SKELETON_ROWS }).map((_, idx) => (
              <Skeleton
                key={idx}
                className="h-12 w-full rounded-lg motion-reduce:animate-none"
              />
            ))}
          </div>
        ) : rows.length === 0 ? (
          isFiltered ? (
            <EmptyState
              icon={SearchX}
              title="Sin coincidencias"
              description="No se encontraron registros con los filtros aplicados."
              className="px-6 py-12 max-md:rounded-xl max-md:border max-md:border-slate-200 max-md:bg-white dark:max-md:border-slate-700/60 dark:max-md:bg-slate-900/60"
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearAllFilters}
                >
                  Limpiar filtros
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Inbox}
              title="Sin registros"
              description={emptyMessage}
              className="px-6 py-12 max-md:rounded-xl max-md:border max-md:border-slate-200 max-md:bg-white dark:max-md:border-slate-700/60 dark:max-md:bg-slate-900/60"
            />
          )
        ) : (
          <div className="w-full overflow-x-auto max-md:overflow-visible">
            <Table className="w-full max-md:block">
              <TableHeader className="bg-muted/30 max-md:hidden">
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow
                    key={headerGroup.id}
                    className="border-b border-border/60 hover:bg-transparent"
                  >
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className="h-10 px-3 text-center text-[13px] font-medium text-muted-foreground"
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>

              <TableBody className="divide-y divide-border/60 max-md:flex max-md:flex-col max-md:gap-3 max-md:divide-y-0">
                {rows.map((row) => {
                  const canExpand = Boolean(renderSubRow && row.getCanExpand());
                  const isExpanded = row.getIsExpanded();
                  const visibleCells = row.getAllCells();

                  return (
                    <Fragment key={row.id}>
                      <TableRow
                        data-state={isExpanded ? "expanded" : undefined}
                        onClick={
                          canExpand ? () => row.toggleExpanded() : undefined
                        }
                        className={cn(
                          "group/row transition-colors hover:bg-muted/30",
                          canExpand && "cursor-pointer",
                          "max-md:relative max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-2.5 max-md:rounded-xl max-md:border max-md:border-slate-200 max-md:bg-white max-md:p-3.5 max-md:shadow-2xs dark:max-md:border-slate-700/60 dark:max-md:bg-slate-900/60",
                        )}
                      >
                        {visibleCells.map((cell) => {
                          const colId = cell.column.id;
                          const colMeta = cell.column.columnDef.meta;
                          const isActions = colId === "actions";
                          const isExpander = colId === "expander";
                          const isMobileTitle = Boolean(colMeta?.mobileTitle);

                          if (isExpander) {
                            return (
                              <TableCell
                                key={cell.id}
                                className="w-10 px-2 text-center max-md:col-span-2 max-md:order-last max-md:w-full max-md:border-t max-md:border-border/60 max-md:px-0 max-md:pt-2 max-md:pb-0"
                              >
                                <span className="hidden items-center justify-center md:inline-flex">
                                  <ChevronRight
                                    className={cn(
                                      "h-4 w-4 text-muted-foreground transition-transform duration-200",
                                      isExpanded && "rotate-90 text-primary",
                                    )}
                                  />
                                </span>
                                <span className="inline-flex w-full items-center justify-center gap-1 text-xs font-medium text-muted-foreground md:hidden">
                                  {isExpanded
                                    ? "Ocultar detalle"
                                    : "Ver detalle"}
                                  <ChevronDown
                                    className={cn(
                                      "h-3.5 w-3.5 transition-transform duration-200",
                                      isExpanded && "rotate-180 text-primary",
                                    )}
                                  />
                                </span>
                              </TableCell>
                            );
                          }

                          if (isActions) {
                            return (
                              <TableCell
                                key={cell.id}
                                onClick={(e) => e.stopPropagation()}
                                className="px-3 py-2.5 text-center max-md:absolute max-md:right-2 max-md:top-2 max-md:p-0"
                              >
                                <div className="flex w-full justify-center">
                                  {flexRender(
                                    cell.column.columnDef.cell,
                                    cell.getContext(),
                                  )}
                                </div>
                              </TableCell>
                            );
                          }

                          return (
                            <TableCell
                              key={cell.id}
                              className={cn(
                                "px-3 py-2.5 text-sm",
                                "max-md:flex max-md:min-w-0 max-md:flex-col max-md:gap-0.5 max-md:p-0 max-md:[&_.justify-center]:justify-start",
                                isMobileTitle &&
                                  "max-md:col-span-2 max-md:pr-10 max-md:text-base",
                              )}
                            >
                              {!isMobileTitle && colMeta?.title ? (
                                <span className="hidden text-[11px] font-medium uppercase tracking-wide text-muted-foreground max-md:block">
                                  {colMeta.title}
                                </span>
                              ) : null}
                              <div className="flex w-full min-w-0 justify-center">
                                {flexRender(
                                  cell.column.columnDef.cell,
                                  cell.getContext(),
                                )}
                              </div>
                            </TableCell>
                          );
                        })}
                      </TableRow>

                      {canExpand && isExpanded ? (
                        <TableRow className="bg-muted/20 hover:bg-muted/20 max-md:-mt-3 max-md:block max-md:rounded-b-xl max-md:border max-md:border-t-0 max-md:border-slate-200 max-md:bg-muted/30 dark:max-md:border-slate-700/60">
                          <TableCell
                            colSpan={visibleCells.length}
                            className="p-4 max-md:block max-md:p-3"
                          >
                            {renderSubRow?.(row)}
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Paginación */}
      {!loading && !isError && data.length > 0 ? (
        <DataTablePagination table={table} />
      ) : null}
    </div>
  );
}
