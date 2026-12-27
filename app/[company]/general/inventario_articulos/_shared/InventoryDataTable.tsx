"use client";

import { useEffect, useRef, useState } from "react";
import {
  type ColumnFiltersState,
  flexRender,
  type RowData,
  type SortingState,
  useTable,
} from "@tanstack/react-table";
import { Inbox, SearchX } from "lucide-react";

import { CursorPagination } from "@/components/tables/CursorPagination";
import { MobileSortControl } from "@/components/tables/MobileSortControl";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CursorPaginationState } from "@/hooks/helpers/useCursorListing";
import { appTableFeatures, type AppColumnDef } from "@/lib/table";
import { cn } from "@/lib/utils";

const STICKY_HEAD_CLASS =
  "md:sticky md:right-0 md:z-20 md:bg-slate-50 md:transition-shadow md:duration-150 dark:md:bg-slate-800";
const STICKY_ACTIVE_EDGE_CLASS =
  "md:border-l md:border-slate-200/70 md:shadow-[-8px_0_16px_-10px_rgba(15,23,42,0.14)] dark:md:border-slate-700/60 dark:md:shadow-[-8px_0_16px_-10px_rgba(0,0,0,0.45)]";

interface InventoryDataTableProps<
  TData extends RowData & { id: number | string },
> {
  columns: AppColumnDef<TData>[];
  data: TData[];
  isLoading?: boolean;
  isFetching?: boolean;
  isFiltered?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onClearFilters?: () => void;
  pagination?: CursorPaginationState & { summary?: string };
  columnFilters?: ColumnFiltersState;
  onColumnFiltersChange?: (next: ColumnFiltersState) => void;
  sorting?: SortingState;
  onSortingChange?: (next: SortingState) => void;
  onRowClick?: (row: TData) => void;
  isRowClickable?: (row: TData) => boolean;
  rowClassName?: (row: TData) => string;
  getRowMark?: (row: TData) => "active" | "recent" | "fading" | undefined;
}

export function InventoryDataTable<
  TData extends RowData & { id: number | string },
>({
  columns,
  data,
  isLoading = false,
  isFetching = false,
  isFiltered = false,
  emptyTitle = "No hay artículos registrados",
  emptyDescription = "No se encontraron artículos disponibles para esta consulta.",
  onClearFilters,
  pagination,
  columnFilters = [],
  onColumnFiltersChange,
  sorting = [],
  onSortingChange,
  onRowClick,
  isRowClickable,
  rowClassName,
  getRowMark,
}: InventoryDataTableProps<TData>) {
  const tableRef = useRef<HTMLTableElement>(null);
  const [isActionsStuck, setIsActionsStuck] = useState(false);

  const table = useTable<typeof appTableFeatures, TData>({
    features: appTableFeatures,
    data,
    columns,
    getRowId: (row) => String(row.id),
    manualFiltering: true,
    manualSorting: true,
    state: {
      columnFilters,
      sorting,
    },
    onColumnFiltersChange: onColumnFiltersChange
      ? (updater) => {
          const next =
            typeof updater === "function" ? updater(columnFilters) : updater;
          onColumnFiltersChange(next);
        }
      : undefined,
    onSortingChange: onSortingChange
      ? (updater) => {
          const next =
            typeof updater === "function" ? updater(sorting) : updater;
          onSortingChange(next);
        }
      : undefined,
  });

  const rows = table.getRowModel().rows;

  useEffect(() => {
    const tableEl = tableRef.current;
    const scroller = tableEl?.parentElement;
    if (!tableEl || !scroller) return;

    const update = () => {
      const remaining =
        scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft;
      setIsActionsStuck(remaining > 2);
    };

    update();
    scroller.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    observer.observe(tableEl);

    return () => {
      scroller.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [rows.length, isLoading]);

  const sortableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanSort() && column.columnDef.meta?.title);

  return (
    <div className="flex flex-col gap-4">
      {sortableColumns.length > 0 && onSortingChange && (
        <div className="md:hidden">
          <MobileSortControl
            options={sortableColumns.map((column) => ({
              id: column.id,
              title: column.columnDef.meta?.title ?? column.id,
            }))}
            value={sorting[0]}
            onChange={(next) => onSortingChange(next ? [next] : [])}
          />
        </div>
      )}

      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white max-md:overflow-visible max-md:border-0 max-md:bg-transparent dark:border-slate-700/60 dark:bg-slate-900 dark:max-md:bg-transparent">
        {isFetching && !isLoading && (
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 z-30 h-0.5 overflow-hidden bg-primary/15"
          >
            <div className="h-full w-1/3 animate-pulse bg-primary" />
          </div>
        )}

        {/* Vista escritorio (md+) */}
        <div className="hidden md:block">
          <Table ref={tableRef}>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="border-b border-slate-200 bg-slate-50 hover:bg-slate-50 dark:border-slate-700/60 dark:bg-slate-800 dark:hover:bg-slate-800"
                >
                  {headerGroup.headers.map((header) => {
                    const sticky = header.column.id === "actions";
                    return (
                      <TableHead
                        key={header.id}
                        className={cn(
                          "py-3 font-semibold text-muted-foreground",
                          sticky && STICKY_HEAD_CLASS,
                          sticky && isActionsStuck && STICKY_ACTIVE_EDGE_CLASS,
                        )}
                      >
                        <div className="flex w-full items-center justify-center">
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                        </div>
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody
              className={cn(
                "divide-y divide-border/60 transition-opacity duration-200",
                isFetching && !isLoading
                  ? "pointer-events-none opacity-50"
                  : "opacity-100",
              )}
            >
              {isLoading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <TableRow key={`skeleton-${idx}`}>
                    {columns.map((_, colIdx) => (
                      <TableCell key={`sk-${idx}-${colIdx}`} className="py-3.5">
                        <Skeleton className="mx-auto h-4 w-24 rounded-md" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : rows.length > 0 ? (
                rows.map((row) => {
                  const mark = getRowMark?.(row.original);
                  const clickable =
                    Boolean(onRowClick) &&
                    (isRowClickable ? isRowClickable(row.original) : true);
                  return (
                    <TableRow
                      key={row.id}
                      data-mark={mark}
                      onClick={() => {
                        if (clickable) onRowClick?.(row.original);
                      }}
                      className={cn(
                        "group/row transition-colors duration-150",
                        !mark && "hover:bg-slate-50 dark:hover:bg-slate-800",
                        "[&>td:first-child]:transition-shadow [&>td:first-child]:duration-500",
                        mark === "active" &&
                          "bg-primary/6 hover:bg-primary/6 dark:bg-primary/12 dark:hover:bg-primary/12 md:[&>td:first-child]:shadow-[inset_2px_0_0_0_var(--color-primary)]",
                        mark === "recent" &&
                          "bg-primary/4 hover:bg-primary/6 dark:bg-primary/8 dark:hover:bg-primary/12 md:[&>td:first-child]:shadow-[inset_2px_0_0_0_color-mix(in_oklab,var(--color-primary)_45%,transparent)]",
                        mark === "fading" &&
                          "bg-transparent duration-2500 hover:bg-slate-50 dark:hover:bg-slate-800 md:[&>td:first-child]:shadow-[inset_2px_0_0_0_transparent] md:[&>td:first-child]:duration-2500",
                        clickable && "cursor-pointer",
                        rowClassName?.(row.original),
                      )}
                    >
                      {row.getVisibleCells().map((cell) => {
                        const sticky = cell.column.id === "actions";
                        return (
                          <TableCell
                            key={cell.id}
                            className={cn(
                              "px-3 py-3",
                              sticky &&
                                "md:sticky md:right-0 md:z-10 md:bg-white md:transition-[background-color,box-shadow] md:duration-150 dark:md:bg-slate-900",
                              sticky &&
                                (!mark || mark === "fading") &&
                                "md:group-hover/row:bg-slate-50 dark:md:group-hover/row:bg-slate-800",
                              sticky &&
                                isActionsStuck &&
                                STICKY_ACTIVE_EDGE_CLASS,
                            )}
                          >
                            {sticky && (
                              <span
                                aria-hidden
                                className={cn(
                                  "pointer-events-none absolute inset-0 z-0 transition-colors duration-150",
                                  mark === "active" &&
                                    "bg-primary/6 dark:bg-primary/12",
                                  mark === "recent" &&
                                    "bg-primary/4 group-hover/row:bg-primary/6 dark:bg-primary/8 dark:group-hover/row:bg-primary/12",
                                  mark === "fading" &&
                                    "bg-transparent duration-2500",
                                )}
                              />
                            )}
                            <div
                              className={sticky ? "relative z-10" : undefined}
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </div>
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  );
                })
              ) : (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={columns.length} className="py-12">
                    <EmptyState
                      icon={isFiltered ? SearchX : Inbox}
                      title={
                        isFiltered
                          ? "Sin coincidencias para los filtros actuales"
                          : emptyTitle
                      }
                      description={
                        isFiltered
                          ? "Pruebe con otro término de búsqueda o limpie los filtros aplicados."
                          : emptyDescription
                      }
                      action={
                        isFiltered && onClearFilters ? (
                          <ActionTriggerButton
                            type="button"
                            size="sm"
                            className="mt-2 h-8 px-3 text-xs"
                            onClick={onClearFilters}
                          >
                            Limpiar filtros
                          </ActionTriggerButton>
                        ) : undefined
                      }
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Vista móvil (< md) */}
        <div className="flex flex-col gap-3 md:hidden">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={`mobile-sk-${idx}`}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-900/60"
              >
                <Skeleton className="h-4 w-2/3" />
                <div className="grid grid-cols-2 gap-2">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3.5 w-20" />
                </div>
              </div>
            ))
          ) : rows.length > 0 ? (
            rows.map((row) => {
              const mark = getRowMark?.(row.original);
              const visibleCells = row.getVisibleCells();
              const titleCell =
                visibleCells.find(
                  (c) =>
                    (c.column.columnDef as AppColumnDef<TData>).meta
                      ?.mobileTitle,
                ) ?? visibleCells[0];
              const availabilityCell = visibleCells.find(
                (c) => c.column.id === "availability",
              );
              const descriptionCell = visibleCells.find(
                (c) => c.column.id === "description" && c !== titleCell,
              );
              const actionCell = visibleCells.find(
                (c) => c.column.id === "actions",
              );
              const detailCells = visibleCells.filter(
                (c) =>
                  c !== titleCell &&
                  c !== availabilityCell &&
                  c !== descriptionCell &&
                  c !== actionCell,
              );

              const clickable =
                Boolean(onRowClick) &&
                (isRowClickable ? isRowClickable(row.original) : true);

              return (
                <div
                  key={row.id}
                  data-mark={mark}
                  onClick={() => {
                    if (clickable) onRowClick?.(row.original);
                  }}
                  className={cn(
                    "space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-colors duration-150 dark:border-slate-700/60 dark:bg-slate-900/60",
                    clickable &&
                      "cursor-pointer active:bg-slate-100/70 dark:active:bg-slate-800/50",
                    mark === "active" &&
                      "border-primary/50 bg-primary/6 dark:border-primary/50 dark:bg-primary/10",
                    mark === "recent" &&
                      "border-primary/30 bg-primary/3 dark:border-primary/30 dark:bg-primary/5",
                    mark === "fading" && "duration-2500",
                    rowClassName?.(row.original),
                  )}
                >
                  {/* Cabecera: título principal a la izquierda + disponibilidad a la derecha */}
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="min-w-36 flex-1 space-y-1">
                      <div className="text-base font-semibold [&>div]:mx-0 [&>div]:max-w-none [&>div]:justify-start [&>div]:text-left [&>div]:text-base [&_p]:text-left">
                        {titleCell &&
                          flexRender(
                            titleCell.column.columnDef.cell,
                            titleCell.getContext(),
                          )}
                      </div>
                      {descriptionCell && (
                        <div className="text-xs text-muted-foreground [&>div]:mx-0 [&>div]:max-w-none [&>div]:text-left [&>div]:text-xs [&>div]:text-muted-foreground">
                          {flexRender(
                            descriptionCell.column.columnDef.cell,
                            descriptionCell.getContext(),
                          )}
                        </div>
                      )}
                    </div>

                    {availabilityCell && (
                      <div className="shrink-0 [&>div.items-center]:items-end [&>div.justify-center]:justify-end">
                        {flexRender(
                          availabilityCell.column.columnDef.cell,
                          availabilityCell.getContext(),
                        )}
                      </div>
                    )}
                  </div>

                  {/* Detalles en rejilla limpia de 2 columnas alineada a la izquierda */}
                  {detailCells.length > 0 && (
                    <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 border-t border-border/50 pt-3">
                      {detailCells.map((cell) => {
                        const metaTitle = (
                          cell.column.columnDef as AppColumnDef<TData>
                        ).meta?.title;
                        return (
                          <div key={cell.id} className="min-w-0 space-y-0.5">
                            {metaTitle && (
                              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                {metaTitle}
                              </p>
                            )}
                            <div className="text-sm [&>div]:mx-0 [&>div]:max-w-none [&>div]:text-left [&>div.items-center]:items-start [&>div.justify-center]:justify-start [&_p]:text-left">
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Pie de acciones dedicado para evitar choque con el título */}
                  {actionCell && (
                    <div
                      className="flex items-center justify-end gap-2 border-t border-border/50 pt-3 [&>div]:w-full [&>div]:justify-end"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {flexRender(
                        actionCell.column.columnDef.cell,
                        actionCell.getContext(),
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700/60 dark:bg-slate-900/60">
              <EmptyState
                icon={isFiltered ? SearchX : Inbox}
                title={
                  isFiltered
                    ? "Sin coincidencias para los filtros actuales"
                    : emptyTitle
                }
                description={
                  isFiltered
                    ? "Pruebe con otro término de búsqueda o limpie los filtros aplicados."
                    : emptyDescription
                }
                action={
                  isFiltered && onClearFilters ? (
                    <ActionTriggerButton
                      type="button"
                      size="sm"
                      className="mt-2 h-8 px-3 text-xs"
                      onClick={onClearFilters}
                    >
                      Limpiar filtros
                    </ActionTriggerButton>
                  ) : undefined
                }
              />
            </div>
          )}
        </div>
      </div>

      {pagination && rows.length > 0 && <CursorPagination {...pagination} />}
    </div>
  );
}
