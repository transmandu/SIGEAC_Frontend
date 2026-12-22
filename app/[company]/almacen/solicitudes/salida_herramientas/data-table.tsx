"use client";

import {
  ColumnFiltersState,
  flexRender,
  SortingState,
  useTable,
} from "@tanstack/react-table";
import { appTableFeatures, type AppColumnDef } from "@/lib/table";

import { RegisterToolDispatchDialog } from "@/components/dialogs/mantenimiento/almacen/RegisterToolDispatchDialog";
import { CursorPagination } from "@/components/tables/CursorPagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  ToolDispatchRow,
  ToolDispatchStatusFilter,
} from "@/hooks/mantenimiento/almacen/solicitudes/useGetToolDispatches";
import { Loader2, Search, X } from "lucide-react";
import { useState } from "react";

const STATUS_TABS: { value: ToolDispatchStatusFilter; label: string }[] = [
  { value: "in_use", label: "En uso" },
  { value: "returned", label: "Devueltas" },
  { value: "all", label: "Todas" },
];

interface DataTableProps {
  columns: AppColumnDef<ToolDispatchRow>[];
  data: ToolDispatchRow[];
  status: ToolDispatchStatusFilter;
  onStatusChange: (value: ToolDispatchStatusFilter) => void;
  search: string;
  onSearchChange: (value: string) => void;
  isFetching?: boolean;
  isLoading?: boolean;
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
}

export function DataTable({
  columns,
  data,
  status,
  onStatusChange,
  search,
  onSearchChange,
  isFetching,
  isLoading = false,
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
}: DataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const table = useTable({
    features: appTableFeatures,
    data,
    columns,
    manualPagination: true,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    state: {
      sorting,
      columnFilters,
      pagination: { pageIndex: 0, pageSize },
    },
  });

  return (
    <>
      <div className="flex flex-col gap-2 mb-4">
        <h1 className="text-3xl sm:text-5xl wrap-break-word font-bold text-center">
          Salidas de Herramientas
        </h1>
        <p className="text-sm italic text-muted-foreground text-center">
          Control y seguimiento de herramientas aeronáuticas, de ferretería y
          cajas entregadas en préstamo hasta su devolución al almacén.
        </p>
      </div>

      <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <RegisterToolDispatchDialog />

          <Tabs
            value={status}
            onValueChange={(value) =>
              onStatusChange(value as ToolDispatchStatusFilter)
            }
          >
            <TabsList>
              {STATUS_TABS.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <div className="relative w-full sm:ml-auto sm:w-90">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por artículo, N/P, serial, solicitante o Nro. de solicitud..."
            className="h-10 pl-9 pr-9"
          />
          {isFetching ? (
            <Loader2 className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          ) : search.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2"
              onClick={() => onSearchChange("")}
              aria-label="Limpiar búsqueda"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </Button>
          ) : null}
        </div>
      </div>

      <div
        aria-busy={isTransitioning}
        className={`rounded-md border mb-4 transition-opacity duration-200 ${
          isTransitioning ? "opacity-50 pointer-events-none" : "opacity-100"
        }`}
      >
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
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
          <TableBody>
            {isLoading ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  <span className="inline-flex items-center gap-x-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Cargando salidas de herramientas...
                  </span>
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  <div className="flex flex-col items-center gap-y-2">
                    <span className="text-sm text-muted-foreground">
                      Ha ocurrido un error al cargar las salidas de
                      herramientas.
                    </span>
                    {onRetry && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onRetry}
                      >
                        Reintentar
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  {status === "in_use" && !search
                    ? "No hay herramientas pendientes por devolución."
                    : "No se ha encontrado ningún resultado..."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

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
    </>
  );
}
