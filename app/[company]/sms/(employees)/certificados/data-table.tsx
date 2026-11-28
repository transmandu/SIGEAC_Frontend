"use client";

import { useState, useEffect, useMemo } from "react";
import {
  ColumnFiltersState,
  flexRender,
  type RowData,
  SortingState,
  useTable,
} from "@tanstack/react-table";
import { appTableFeatures, type AppColumnDef } from "@/lib/table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, UploadCloud } from "lucide-react";

import { DataTablePagination } from "@/components/tables/DataTablePagination";
import { DataTableViewOptions } from "@/components/tables/DataTableViewOptions";
import { useTourContext } from "@/components/tour/TourProvider";
import { getCertificadosSteps } from "@/components/tour/steps/general/cursos/certificados/certificados";
import { type CertificateGroup } from "./columns";
import { lastFirstName } from "@/lib/person-name";

interface DataTableProps<TData extends RowData> {
  columns: AppColumnDef<TData>[];
  data: TData[];
  onOpenModal: () => void;
  onOpenBulkModal: () => void;
  onEmployeeClick: (employee: CertificateGroup) => void;
  user?: any;
}

export function DataTableCertificates<TData extends RowData>({
  columns,
  data,
  onOpenModal,
  onOpenBulkModal,
  onEmployeeClick,
  user,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const { registerTour, unregisterTour } = useTourContext();

  const steps = useMemo(
    () => getCertificadosSteps(data.length > 0),
    [data.length],
  );

  useEffect(() => {
    registerTour("certificados", "Certificados", steps);
    return () => unregisterTour("certificados");
  }, [steps, registerTour, unregisterTour]);

  /**
   * LÓGICA DE PERMISOS
   * Richard, al ser SUPERUSER según su JSON, ahora verá el botón correctamente.
   */
  const rolesPermitidos = ["JEFE_SMS", "ANALISTA_SMS", "SUPERUSER"];

  const canCreate = user?.roles?.some((role: any) => {
    // Richard tiene objetos en roles, extraemos 'name' y comparamos en mayúsculas
    const roleName = typeof role === "string" ? role : role?.name;
    return rolesPermitidos.includes(roleName?.toUpperCase());
  });

  /**
   * Filtro por grupos: mantiene el empleado si coincide con su identidad o
   * con el nombre de cualquiera de sus certificados (cursos).
   */
  const filteredData = useMemo(() => {
    const q = (globalFilter ?? "").trim().toLowerCase();
    if (!q) return data;
    return data.filter((row: any) => {
      if (!row?.__isGroup) return false;
      const emp = row.employee;
      if (!emp) return false;
      const identity = `${lastFirstName(emp)} ${emp.dni}`.toLowerCase();
      if (identity.includes(q)) return true;
      return (row.certificates ?? []).some((cert: any) =>
        String(cert.course?.name ?? "")
          .toLowerCase()
          .includes(q),
      );
    });
  }, [data, globalFilter]);

  const table = useTable({
    features: appTableFeatures,
    data: filteredData,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    state: {
      sorting,
      columnFilters,
    },
  });

  return (
    <>
      <div className="flex flex-col gap-2 mb-4" data-tour="cert-header">
        <h1 className="text-3xl sm:text-5xl wrap-break-word font-bold text-center">
          Certificados SMS
        </h1>
        <p className="text-sm italic text-muted-foreground text-center">
          Aquí se pueden visualizar los certificados de capacitación técnica
          cargados en el sistema
        </p>
      </div>

      <div className="flex items-center justify-between py-4">
        <div className="flex items-center gap-2">
          {/* Solo renderiza el botón si el usuario tiene los roles necesarios */}
          {canCreate && (
            <>
              <Button
                onClick={onOpenModal}
                variant="outline"
                size="sm"
                className="flex h-8 items-center gap-2"
                data-tour="cert-create-btn"
              >
                <Plus className="h-4 w-4" />
                Nuevo Certificado
              </Button>
              <Button
                onClick={onOpenBulkModal}
                variant="outline"
                size="sm"
                className="flex h-8 items-center gap-2"
                data-tour="cert-bulk-btn"
              >
                <UploadCloud className="h-4 w-4" />
                Cargar lote
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-64" data-tour="cert-search">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar certificados..."
              value={globalFilter ?? ""}
              onChange={(event) => setGlobalFilter(event.target.value)}
              className="pl-9 h-8 text-sm"
            />
          </div>
          <div data-tour="cert-columns">
            <DataTableViewOptions table={table} />
          </div>
        </div>
      </div>

      <div className="rounded-md border mb-4" data-tour="cert-table">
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
              table.getRowModel().rows.map((row) => {
                const isGroupRow = row.depth === 0;
                return (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    onClick={() => {
                      if (isGroupRow && (row.original as any).__isGroup) {
                        onEmployeeClick(row.original as CertificateGroup);
                      }
                    }}
                    className={`
                      border-b border-border/40
                      transition-colors
                      ${
                        isGroupRow
                          ? "bg-muted/15 cursor-pointer select-none hover:bg-muted/25"
                          : "hover:bg-muted/10"
                      }
                    `}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="py-2">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  No se ha encontrado ningún certificado...
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div data-tour="cert-pagination">
        <DataTablePagination table={table} />
      </div>
    </>
  );
}
