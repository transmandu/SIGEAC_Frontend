"use client";

import { type AppColumnDef } from "@/lib/table";

import { DataTableColumnHeader } from "@/components/tables/DataTableHeader";
import { Badge } from "@/components/ui/badge";
import { dateFormat } from "@/lib/utils";
import { formatNumber } from "@/lib/formatNumber";
import { FlightDay } from "@/types";

export const columns: AppColumnDef<FlightDay>[] = [
  {
    accessorKey: "flight_date",
    header: ({ column }) => (
      <DataTableColumnHeader filter column={column} title="Fecha de Vuelo" />
    ),
    cell: ({ row }) => {
      return (
        <p className="font-medium text-center">
          {dateFormat(row.original.flight_date, "PPP")}
        </p>
      );
    },
  },
  {
    id: "flights_summary",
    accessorFn: (row) =>
      (row.flights ?? [])
        .map(
          (f) =>
            `${f.flight_number ?? ""} ${f.origin ?? ""} ${f.destination ?? ""}`,
        )
        .join(" "),
    header: ({ column }) => (
      <DataTableColumnHeader filter column={column} title="Vuelos del Día" />
    ),
    cell: ({ row }) => {
      const count = row.original.flights?.length ?? 0;
      return (
        <div className="flex justify-center">
          <Badge variant="outline" className="font-normal">
            {count === 0
              ? "Solo total"
              : count === 1
                ? row.original.flights[0].flight_number || "1 vuelo"
                : `${count} vuelos`}
          </Badge>
        </div>
      );
    },
  },
  {
    accessorKey: "total_hours",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Horas" />
    ),
    cell: ({ row }) => {
      return (
        <p className="font-medium text-center tabular-nums">
          {formatNumber(row.original.total_hours ?? 0, {
            minDecimals: 3,
            maxDecimals: 3,
          })}
        </p>
      );
    },
  },
  {
    accessorKey: "total_cycles",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Ciclos" />
    ),
    cell: ({ row }) => {
      return (
        <div className="text-center tabular-nums">
          {formatNumber(row.original.total_cycles ?? 0)}
        </div>
      );
    },
  },
];
