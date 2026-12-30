"use client";

import { DataTablePagination } from "@/components/tables/DataTablePagination";
import { DataTableViewOptions } from "@/components/tables/DataTableViewOptions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ReasonConfirmDialog } from "@/components/dialogs/mantenimiento/planificacion/ReasonConfirmDialog";
import { useDeleteFlightLeg } from "@/actions/mantenimiento/planificacion/vuelos/actions";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  ColumnFiltersState,
  flexRender,
  SortingState,
  useTable,
} from "@tanstack/react-table";
import { appTableFeatures, type AppColumnDef } from "@/lib/table";
import { formatNumber } from "@/lib/formatNumber";
import { FlightDay, FlightLeg } from "@/types";
import { ArrowRight, Hash, History, MapPin, Trash2, User } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";

interface DataTableProps {
  columns: AppColumnDef<FlightDay>[];
  data: FlightDay[];
  expandedDays: Record<number, boolean>;
}

export function DataTable({ columns, data, expandedDays }: DataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [legToDelete, setLegToDelete] = useState<FlightLeg | null>(null);

  const { selectedCompany } = useCompanyStore();
  const { deleteFlightLeg } = useDeleteFlightLeg();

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

  return (
    <div>
      <div className="flex items-center justify-between py-4">
        <div>
          <Link
            href={`/${selectedCompany?.slug}/planificacion/control_vuelos/historial_vuelo`}
          >
            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <History className="h-4 w-4" />
              Historial de Vuelos
            </Button>
          </Link>
        </div>
        <div>
          <DataTableViewOptions table={table} />
        </div>
      </div>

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
              table.getRowModel().rows.map((row) => {
                const day = row.original;
                const isExpanded =
                  !!expandedDays[day.id] && (day.flights?.length ?? 0) > 0;

                return (
                  <Fragment key={row.id}>
                    <TableRow data-state={row.getIsSelected() && "selected"}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>

                    {isExpanded && (
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableCell colSpan={columns.length} className="p-0">
                          <div className="px-6 py-3 space-y-2">
                            {day.notes && (
                              <p className="text-xs text-muted-foreground">
                                <span className="font-medium text-foreground">
                                  Observación del día:
                                </span>{" "}
                                {day.notes}
                              </p>
                            )}
                            <div className="rounded-md border bg-background overflow-hidden">
                              <Table>
                                <TableHeader>
                                  <TableRow className="bg-muted/40">
                                    <TableHead className="h-8 text-xs text-center">
                                      Vuelo
                                    </TableHead>
                                    <TableHead className="h-8 text-xs text-center">
                                      Ruta
                                    </TableHead>
                                    <TableHead className="h-8 text-xs text-center">
                                      Piloto
                                    </TableHead>
                                    <TableHead className="h-8 text-xs text-center">
                                      Horas
                                    </TableHead>
                                    <TableHead className="h-8 text-xs text-center">
                                      Ciclos
                                    </TableHead>
                                    <TableHead className="h-8 w-12 text-xs text-center" />
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {day.flights.map((leg) => (
                                    <TableRow key={leg.id}>
                                      <TableCell className="py-2">
                                        <div className="flex items-center justify-center gap-1.5 text-xs">
                                          <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                                          <span className="font-mono font-medium">
                                            {leg.flight_number || "-"}
                                          </span>
                                        </div>
                                      </TableCell>
                                      <TableCell className="py-2">
                                        <div className="flex items-center justify-center gap-1.5">
                                          <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                          <Badge
                                            variant="outline"
                                            title={leg.origin || undefined}
                                            className="max-w-[140px] truncate font-normal text-xs"
                                          >
                                            {leg.origin || "N/D"}
                                          </Badge>
                                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                          <Badge
                                            variant="outline"
                                            title={leg.destination || undefined}
                                            className="max-w-[140px] truncate font-normal text-xs"
                                          >
                                            {leg.destination || "N/D"}
                                          </Badge>
                                        </div>
                                      </TableCell>
                                      <TableCell className="py-2">
                                        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                                          <User className="h-3.5 w-3.5 shrink-0" />
                                          <span className="truncate max-w-[140px]">
                                            {leg.aircraft_operator || "-"}
                                          </span>
                                        </div>
                                      </TableCell>
                                      <TableCell className="py-2 text-center text-xs tabular-nums font-medium">
                                        {formatNumber(leg.flight_hours ?? 0, {
                                          minDecimals: 3,
                                          maxDecimals: 3,
                                        })}{" "}
                                        h
                                      </TableCell>
                                      <TableCell className="py-2 text-center text-xs tabular-nums font-medium">
                                        {formatNumber(leg.flight_cycles ?? 0)}
                                      </TableCell>
                                      <TableCell className="py-2 text-center">
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                          title="Eliminar vuelo individual"
                                          onClick={() => setLegToDelete(leg)}
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
              })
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

      <ReasonConfirmDialog
        open={!!legToDelete}
        onOpenChange={(open) => {
          if (!open) setLegToDelete(null);
        }}
        title="Eliminar vuelo individual"
        description="Se eliminará esta pierna del día. Si el día calcula su total automáticamente, sus horas y ciclos se recalcularán en la aeronave y partes."
        confirmLabel="Eliminar"
        destructive
        onConfirm={async (reason) => {
          if (!legToDelete || !selectedCompany) return;
          await deleteFlightLeg.mutateAsync({
            id: legToDelete.id,
            company: selectedCompany.slug,
            reason,
          });
          setLegToDelete(null);
        }}
      />
    </div>
  );
}
