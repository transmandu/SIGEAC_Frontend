"use client";

import { useEffect, useRef, useState } from "react";
import {
  type ColumnFiltersState,
  type ColumnVisibilityState,
  flexRender,
  type SortingState,
  useTable,
} from "@tanstack/react-table";
import { AlertTriangle, Inbox, SearchX } from "lucide-react";

import { EmptyState } from "@/components/misc/EmptyState";
import { CursorPagination } from "@/components/tables/CursorPagination";
import { MobileSortControl } from "@/components/tables/MobileSortControl";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  appTableFeatures,
  type AppColumn,
  type AppColumnDef,
} from "@/lib/table";
import { cn } from "@/lib/utils";
import type { MyRequisition } from "@/types/purchase";

const SKELETON_ROWS = 6;

const isSticky = (column: AppColumn<MyRequisition, unknown>) =>
  column.columnDef.meta?.sticky === "right";

// El borde y la sombra solo aparecen cuando realmente hay columnas pasando por
// debajo de `Acciones`; si la tabla cabe completa o se llegó al extremo
// derecho, la columna se integra sin línea lateral igual que las demás.
const STICKY_ACTIVE_EDGE_CLASS =
  "md:border-l md:border-slate-200/70 md:shadow-[-8px_0_16px_-10px_rgba(15,23,42,0.14)] dark:md:border-slate-700/60 dark:md:shadow-[-8px_0_16px_-10px_rgba(0,0,0,0.45)]";

const STICKY_HEAD_CLASS =
  "md:sticky md:right-0 md:z-20 md:bg-slate-50 md:transition-shadow md:duration-150 dark:md:bg-slate-800";

const STICKY_CELL_CLASS =
  "md:sticky md:right-0 md:z-10 md:bg-white md:transition-[background-color,box-shadow] md:duration-150 md:group-hover/row:bg-slate-50 dark:md:bg-slate-900 dark:md:group-hover/row:bg-slate-800";

const MOBILE_CELL_ORDER: Record<string, string> = {
  order_number: "max-md:order-1",
  requested_by: "max-md:order-2",
  submission_date: "max-md:order-3",
  status: "max-md:order-4",
  articles: "max-md:order-5",
  source_company: "max-md:order-6 max-md:col-span-2",
  aircraft: "max-md:order-7 max-md:col-span-2",
  justification: "max-md:order-8 max-md:col-span-2",
};

const PRIORITY_RAIL: Record<string, { label: string; barCls: string }> = {
  HIGH: {
    label: "Prioridad alta",
    barCls:
      "bg-rose-500/75 group-hover/row:bg-rose-500 dark:bg-rose-500/70 dark:group-hover/row:bg-rose-400",
  },
  MEDIUM: {
    label: "Prioridad media",
    barCls:
      "bg-amber-400/65 group-hover/row:bg-amber-400 dark:bg-amber-400/60 dark:group-hover/row:bg-amber-400",
  },
  LOW: {
    label: "Prioridad baja",
    barCls:
      "bg-emerald-500/50 group-hover/row:bg-emerald-500/80 dark:bg-emerald-400/50 dark:group-hover/row:bg-emerald-400/80",
  },
};

interface DataTableProps {
  columns: AppColumnDef<MyRequisition>[];
  data: MyRequisition[];
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
  loading?: boolean;
  isTransitioning?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onNextPage: () => void;
  onPrevPage: () => void;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  pageIndex: number;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  serverFilters?: {
    value: ColumnFiltersState;
    onChange: (next: ColumnFiltersState) => void;
  };
  serverSorting?: {
    value: SortingState;
    onChange: (next: SortingState) => void;
  };
  meta?: Record<string, unknown>;
}

export function DataTable({
  columns,
  data,
  hasActiveFilters = false,
  onClearFilters,
  loading = false,
  isTransitioning = false,
  isError = false,
  onRetry,
  onNextPage,
  onPrevPage,
  hasNextPage,
  hasPrevPage,
  pageIndex,
  pageSize,
  onPageSizeChange,
  serverFilters,
  serverSorting,
  meta,
}: DataTableProps) {
  const [localSorting, setLocalSorting] = useState<SortingState>([]);
  const [localColumnFilters, setLocalColumnFilters] =
    useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const tableRef = useRef<HTMLTableElement>(null);
  const [isActionsStuck, setIsActionsStuck] = useState(false);

  const sorting = serverSorting ? serverSorting.value : localSorting;
  const columnFilters = serverFilters
    ? serverFilters.value
    : localColumnFilters;

  const setSorting = (
    updater: SortingState | ((prev: SortingState) => SortingState),
  ) => {
    const next = typeof updater === "function" ? updater(sorting) : updater;
    if (serverSorting) serverSorting.onChange(next);
    else setLocalSorting(next);
  };

  const setColumnFilters = (
    updater:
      ColumnFiltersState | ((prev: ColumnFiltersState) => ColumnFiltersState),
  ) => {
    if (serverFilters) {
      const next =
        typeof updater === "function" ? updater(serverFilters.value) : updater;
      serverFilters.onChange(next);
    } else {
      setLocalColumnFilters((prev) =>
        typeof updater === "function" ? updater(prev) : updater,
      );
    }
  };

  const table = useTable({
    features: appTableFeatures,
    data,
    columns,
    meta,
    manualPagination: true,
    manualFiltering: !!serverFilters,
    manualSorting: !!serverSorting,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    getRowId: (row) => `${row.source_company?.slug ?? "local"}-${row.id}`,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      pagination: { pageIndex: 0, pageSize },
    },
  });

  const rows = table.getRowModel().rows;
  const hasColumnFilters = columnFilters.length > 0;
  const showPagination =
    !loading && !isError && (rows.length > 0 || hasPrevPage);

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
  }, [rows.length, loading]);

  const sortableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanSort() && column.columnDef.meta?.title);

  return (
    <div className="flex flex-col gap-4">
      {sortableColumns.length > 0 && (
        <div className="md:hidden">
          <MobileSortControl
            options={sortableColumns.map((column) => ({
              id: column.id,
              title: column.columnDef.meta?.title ?? column.id,
            }))}
            value={sorting[0]}
            onChange={(next) => setSorting(next ? [next] : [])}
          />
        </div>
      )}

      <div
        aria-busy={isTransitioning}
        className="overflow-hidden rounded-xl border border-slate-200 bg-white max-md:overflow-visible max-md:border-0 max-md:bg-transparent dark:border-slate-700/60 dark:bg-slate-900 dark:max-md:bg-transparent"
      >
        <Table ref={tableRef} role="table" className="max-md:block">
          <TableHeader role="rowgroup" className="max-md:hidden">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="border-b border-slate-200 bg-slate-50 hover:bg-slate-50 dark:border-slate-700/60 dark:bg-slate-800 dark:hover:bg-slate-800"
              >
                {headerGroup.headers.map((header) => {
                  const sticky = isSticky(header.column);
                  return (
                    <TableHead
                      key={header.id}
                      style={{
                        minWidth: header.getSize(),
                        width: sticky ? header.getSize() : undefined,
                      }}
                      className={cn(
                        "py-3 font-semibold text-muted-foreground",
                        sticky && STICKY_HEAD_CLASS,
                        sticky && isActionsStuck && STICKY_ACTIVE_EDGE_CLASS,
                      )}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody
            role="rowgroup"
            className={cn(
              "transition-opacity duration-200 max-md:flex max-md:flex-col max-md:gap-3",
              isTransitioning
                ? "pointer-events-none opacity-50"
                : "opacity-100",
            )}
          >
            {loading ? (
              Array.from({ length: SKELETON_ROWS }, (_, rowIndex) => (
                <TableRow
                  role="row"
                  key={rowIndex}
                  className="border-b border-slate-200/70 hover:bg-transparent max-md:grid max-md:grid-cols-2 max-md:gap-3 max-md:rounded-xl max-md:border max-md:border-slate-200 max-md:bg-white max-md:p-4 dark:border-slate-700/50 dark:max-md:border-slate-700/60 dark:max-md:bg-slate-900/60"
                >
                  {columns.map((_, columnIndex) => (
                    <TableCell
                      role="cell"
                      key={columnIndex}
                      className={cn(
                        "py-3 max-md:col-span-2 max-md:p-0",
                        columnIndex >= 3 && "max-md:hidden",
                      )}
                    >
                      <Skeleton className="h-4 w-3/4 max-md:w-2/3" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : isError ? (
              <TableRow
                role="row"
                className="hover:bg-transparent max-md:block max-md:w-full"
              >
                <TableCell
                  role="cell"
                  colSpan={columns.length}
                  className="h-44 max-md:flex max-md:h-[max(12rem,calc(100dvh-30rem))] max-md:items-center max-md:justify-center"
                >
                  <EmptyState
                    icon={AlertTriangle}
                    tone="error"
                    title="No se pudieron cargar las solicitudes"
                    description="Ocurrió un inconveniente al consultar el listado de solicitudes de compra."
                    action={
                      onRetry && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={onRetry}
                        >
                          Reintentar
                        </Button>
                      )
                    }
                  />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow
                role="row"
                className="hover:bg-transparent max-md:block max-md:w-full"
              >
                <TableCell
                  role="cell"
                  colSpan={columns.length}
                  className="h-44 max-md:flex max-md:h-[max(12rem,calc(100dvh-30rem))] max-md:items-center max-md:justify-center"
                >
                  {hasActiveFilters || hasColumnFilters ? (
                    <EmptyState
                      icon={SearchX}
                      title="Sin coincidencias"
                      description="Ninguna solicitud coincide con los filtros aplicados."
                      action={
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setColumnFilters([]);
                            onClearFilters?.();
                          }}
                        >
                          Limpiar filtros
                        </Button>
                      }
                    />
                  ) : (
                    <EmptyState
                      icon={Inbox}
                      title="No hay solicitudes registradas"
                      description="Aún no tiene solicitudes de compra en esta vista."
                    />
                  )}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, rowIndex) => {
                const priorityRail =
                  PRIORITY_RAIL[row.original.priority?.toUpperCase() ?? ""];

                return (
                  <TableRow
                    role="row"
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    style={{
                      animationDelay: `${Math.min(rowIndex, 6) * 45}ms`,
                    }}
                    className="group/row border-b border-slate-200/70 transition-colors duration-150 hover:bg-slate-50 max-md:relative max-md:grid max-md:grid-cols-2 max-md:gap-x-4 max-md:gap-y-3 max-md:overflow-hidden max-md:rounded-xl max-md:border max-md:border-slate-200 max-md:bg-white max-md:p-4 max-md:pl-5 max-md:hover:bg-white motion-safe:max-md:animate-card-in dark:border-slate-700/50 dark:hover:bg-slate-800 dark:max-md:border-slate-700/60 dark:max-md:bg-slate-900 dark:max-md:hover:bg-slate-900"
                  >
                    {row.getVisibleCells().map((cell, cellIndex) => {
                      const colId = cell.column.id;
                      const metaTitle = cell.column.columnDef.meta?.title;
                      const isMobileTitle =
                        cell.column.columnDef.meta?.mobileTitle;
                      const isActions = colId === "actions";
                      const sticky = isSticky(cell.column);
                      const isFirstCell = cellIndex === 0;

                      return (
                        <TableCell
                          role="cell"
                          key={cell.id}
                          style={{
                            minWidth: cell.column.getSize(),
                            width: sticky ? cell.column.getSize() : undefined,
                          }}
                          className={cn(
                            "py-3",
                            isFirstCell && "md:relative",
                            sticky && STICKY_CELL_CLASS,
                            sticky &&
                              isActionsStuck &&
                              STICKY_ACTIVE_EDGE_CLASS,
                            "max-md:min-w-0! max-md:p-0",
                            MOBILE_CELL_ORDER[colId],
                            isMobileTitle &&
                              "max-md:col-span-2 max-md:border-b max-md:border-border/60 max-md:pr-12 max-md:pb-2.5",
                            isActions &&
                              "max-md:absolute max-md:top-3 max-md:right-3 max-md:w-auto!",
                          )}
                        >
                          {/* Filete lateral de prioridad integrado al ras del
                              borde izquierdo de la fila (y de la tarjeta móvil,
                              siguiendo su curvatura con `overflow-hidden`). */}
                          {isFirstCell && priorityRail && (
                            <TooltipProvider delayDuration={150}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span
                                    aria-label={priorityRail.label}
                                    className="absolute top-0 bottom-0 left-0 z-10 block w-2.5 cursor-default"
                                  >
                                    <span
                                      className={cn(
                                        "block h-full w-0.5 transition-all duration-200 md:group-hover/row:w-1.5",
                                        priorityRail.barCls,
                                      )}
                                    />
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent
                                  side="right"
                                  className="text-xs max-md:hidden"
                                >
                                  {priorityRail.label}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}

                          {!isMobileTitle && !isActions && metaTitle && (
                            <span className="mb-1 hidden text-[11px] font-semibold tracking-wide text-muted-foreground uppercase max-md:block">
                              {metaTitle}
                            </span>
                          )}
                          <div className="max-md:[&_.justify-center]:justify-start">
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
            )}
          </TableBody>
        </Table>
      </div>

      {showPagination && (
        <CursorPagination
          onPrevPage={onPrevPage}
          onNextPage={onNextPage}
          hasPrevPage={hasPrevPage}
          hasNextPage={hasNextPage}
          pageIndex={pageIndex}
          pageSize={pageSize}
          onPageSizeChange={onPageSizeChange}
          isTransitioning={isTransitioning}
        />
      )}
    </div>
  );
}
