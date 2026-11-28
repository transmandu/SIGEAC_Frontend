"use client";

import { DataTablePagination } from "@/components/tables/DataTablePagination";
import { DataTableViewOptions } from "@/components/tables/DataTableViewOptions";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ColumnFiltersState,
  flexRender,
  type RowData,
  SortingState,
  useTable,
} from "@tanstack/react-table";
import { appTableFeatures, type AppColumnDef } from "@/lib/table";
import { useExportDangerReports } from "@/hooks/sms/useExportDangerReports";
import { useCompanyStore } from "@/stores/CompanyStore";
import { Download } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";

import CreateVoluntaryReportDialog from "@/components/dialogs/aerolinea/sms/CreateVoluntaryReportDialog";

interface DataTableProps<TData extends RowData> {
  columns: AppColumnDef<TData>[];
  data: TData[];
}

export function DataTable<TData extends RowData>({
  columns,
  data,
}: DataTableProps<TData>) {
  // Sin orden inicial: se respeta el orden que entrega el backend (reportes
  // nuevos sin número primero y luego por número descendente).
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const table = useTable({
    features: appTableFeatures,
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    state: {
      sorting,
      columnFilters,
    },
  });

  const router = useRouter();
  const [createOpen, setCreateOpen] = useActionDialog(
    "nuevo-reporte-voluntario",
  );

  const isFiltered = table.state.columnFilters.length > 0;

  const { selectedCompany } = useCompanyStore();
  const { exportDangerReports } = useExportDangerReports();

  const handleExport = () => {
    if (!selectedCompany?.slug) {
      return;
    }
    exportDangerReports(selectedCompany.slug);
  };

  return (
    <>
      <div className="flex flex-col gap-2 mb-4">
        <h1 className="text-3xl sm:text-5xl wrap-break-word font-bold text-center">
          Reportes Voluntarios
        </h1>
        <p className="text-sm italic text-muted-foreground text-center">
          Aquí se pueden visualizar los reportes voluntarios de peligro
          realizados hasta el momento.
        </p>
      </div>

      <div className="flex items-center justify-between py-4 gap-5">
        <div className="flex items-center gap-2">
          <CreateVoluntaryReportDialog
            title="Nuevo"
            open={createOpen}
            onOpenChange={setCreateOpen}
          />
          <Button
            onClick={handleExport}
            variant="outline"
            size="sm"
            className="flex border-dashed"
          >
            <Download className="mr-2 h-4 w-4" />
            Exportar Excel
          </Button>
        </div>

        <DataTableViewOptions table={table} />
      </div>
      <div className="rounded-md border mb-4">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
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
    </>
  );
}
