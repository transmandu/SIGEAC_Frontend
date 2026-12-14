"use client";

import React, { useEffect, useEffectEvent, useMemo, useState } from "react";
import {
  ColumnFiltersState,
  flexRender,
  type RowData,
  RowSelectionState,
  SortingState,
  useTable,
} from "@tanstack/react-table";
import { appTableFeatures, type AppColumnDef } from "@/lib/table";

import { DataTablePagination } from "@/components/tables/DataTablePagination";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTableViewOptions } from "@/components/tables/DataTableViewOptions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface QueueDataTableProps<TData extends RowData> {
  columns: AppColumnDef<TData>[];
  data: TData[];
  onSelectionChange?: (rows: TData[]) => void;
  toolbar?: React.ReactNode;
  getRowId?: (row: TData) => string;
  /**
   * Textos de cada fila contra los que busca la barra de búsqueda. Sin esto la
   * tabla no muestra barra.
   */
  searchText?: (row: TData) => (string | null | undefined)[];
  searchPlaceholder?: string;
}

/** Minúsculas y sin tildes: "inspección" se encuentra escribiendo "inspeccion". */
const normalizeSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * Tabla de las colas de Control de Calidad. Si se pide, avisa de la selección
 * al padre.
 */
export function QueueDataTable<TData extends RowData>({
  columns,
  data,
  onSelectionChange,
  toolbar,
  getRowId,
  searchText,
  searchPlaceholder,
}: QueueDataTableProps<TData>) {
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  // Cada palabra escrita debe aparecer en alguno de los textos de la fila.
  // `searchText` debe ser estable (una constante del módulo): si cambiara en
  // cada render, `rows` también y la selección se reavisaría sin parar.
  const rows = useMemo(() => {
    const terms = normalizeSearch(search).split(/\s+/).filter(Boolean);
    if (!searchText || !terms.length) return data;

    return data.filter((row) => {
      const haystack = normalizeSearch(
        searchText(row)
          .filter((text): text is string => !!text)
          .join(" "),
      );
      return terms.every((term) => haystack.includes(term));
    });
  }, [data, search, searchText]);

  const table = useTable({
    features: appTableFeatures,
    data: rows,
    columns,
    getRowId: getRowId as any,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onRowSelectionChange: setRowSelection,
    state: { sorting, columnFilters, rowSelection },
    enableRowSelection: true,
  });

  // `useTable` devuelve un objeto nuevo en cada render, así que `table` no sirve
  // como dependencia: el efecto se disparaba en cada render y, como el padre
  // guarda lo seleccionado en un estado, cada aviso lo volvía a renderizar. Ese
  // ciclo no termina nunca y deja sin turno a las navegaciones (la ruta pedida
  // desde el menú no se montaba hasta que esta tabla desaparecía). La selección
  // solo cambia cuando cambia `rowSelection` o los datos.
  const notifySelection = useEffectEvent(() => {
    onSelectionChange?.(
      table.getSelectedRowModel().rows.map((r) => r.original),
    );
  });

  useEffect(() => {
    notifySelection();
  }, [rowSelection, rows]);

  return (
    <div>
      {searchText ? (
        // Con búsqueda: el buscador a la izquierda y, a la derecha, las
        // acciones de la tabla y "Ver". Misma altura que el botón "Ver".
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="relative w-full sm:max-w-md sm:flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={searchPlaceholder ?? "Buscar..."}
              className="h-8 pl-8 pr-8"
            />
            {search && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSearch("")}
                className="absolute right-1 top-1/2 size-6 -translate-y-1/2 text-muted-foreground"
                aria-label="Limpiar búsqueda"
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>
          <div className="ml-auto flex items-center gap-2">
            {toolbar}
            <DataTableViewOptions table={table} />
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between py-4 gap-3">
          <DataTableViewOptions table={table} />
          {toolbar ? (
            <div className="flex items-center gap-2">{toolbar}</div>
          ) : null}
        </div>
      )}
      <div className="rounded-md border mb-4">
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
            {table.getRowModel().rows?.length ? (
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
                  No se ha encontrado ningún resultado...
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <DataTablePagination table={table} />
    </div>
  );
}
