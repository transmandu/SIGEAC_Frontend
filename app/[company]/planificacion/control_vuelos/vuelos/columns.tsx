"use client";

import { type AppColumnDef } from "@/lib/table";
import { formatNumber } from "@/lib/formatNumber";
import { DataTableColumnHeader } from "@/components/tables/DataTableHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FlightDay } from "@/types";
import FlightControlDropdownActions from "@/components/dropdowns/mantenimiento/FlightControlDropdownActions";
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  MessageSquareText,
  Plane,
  Repeat2,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

const sumLegField = (day: FlightDay, key: "flight_hours" | "flight_cycles") => {
  const milli = (day.flights ?? []).reduce(
    (acc, f) => acc + Math.round(Number(f[key] ?? 0) * 1000),
    0,
  );
  return Math.round(milli) / 1000;
};

export const getColumns = (
  expandedDays: Record<number, boolean>,
  toggleExpand: (dayId: number) => void,
): AppColumnDef<FlightDay>[] => [
  {
    id: "expand",
    header: () => null,
    cell: ({ row }) => {
      const count = row.original.flights?.length ?? 0;
      if (count === 0) return <div className="w-7" />;
      const isExpanded = !!expandedDays[row.original.id];
      return (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => toggleExpand(row.original.id)}
          aria-label={isExpanded ? "Ocultar vuelos" : "Mostrar vuelos"}
        >
          {isExpanded ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </Button>
      );
    },
    enableSorting: false,
    enableHiding: false,
    size: 36,
  },
  {
    accessorKey: "flight_date",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Fecha" />
    ),
    cell: ({ row }) => (
      <div className="flex items-center justify-center gap-2 text-sm font-medium">
        <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
        <span>{formatDate(row.original.flight_date)}</span>
        {row.original.notes && (
          <span
            title={row.original.notes}
            className="text-muted-foreground cursor-help"
          >
            <MessageSquareText className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
    ),
  },
  {
    id: "flights",
    accessorFn: (row) =>
      (row.flights ?? [])
        .map(
          (f) =>
            `${f.flight_number ?? ""} ${f.origin ?? ""} ${f.destination ?? ""} ${f.aircraft_operator ?? ""}`,
        )
        .join(" "),
    header: ({ column }) => (
      <DataTableColumnHeader filter column={column} title="Vuelos" />
    ),
    cell: ({ row }) => {
      const legs = row.original.flights ?? [];
      if (legs.length === 0) {
        return (
          <div className="flex justify-center">
            <Badge variant="secondary" className="font-normal text-xs">
              Solo total
            </Badge>
          </div>
        );
      }

      const isExpanded = !!expandedDays[row.original.id];
      return (
        <div className="flex items-center justify-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 gap-1.5 text-xs font-normal"
            onClick={() => toggleExpand(row.original.id)}
          >
            <Plane className="h-3.5 w-3.5 text-muted-foreground" />
            <span>
              {legs.length === 1 ? "1 vuelo" : `${legs.length} vuelos`}
            </span>
            {isExpanded ? (
              <ChevronDown className="h-3 w-3 opacity-60" />
            ) : (
              <ChevronRight className="h-3 w-3 opacity-60" />
            )}
          </Button>
        </div>
      );
    },
  },
  {
    id: "total_hours",
    accessorFn: (row) => Number(row.total_hours ?? 0),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Horas del Día" />
    ),
    cell: ({ row }) => {
      const day = row.original;
      const total = Number(day.total_hours ?? 0);
      const legs = day.flights ?? [];
      const sumHours =
        legs.length > 0 ? sumLegField(day, "flight_hours") : null;
      const isAdjusted =
        day.is_manual_total &&
        sumHours !== null &&
        Math.round(total * 1000) !== Math.round(sumHours * 1000);

      return (
        <div className="flex flex-col items-center justify-center">
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="font-medium tabular-nums">
              {formatNumber(total, { minDecimals: 3, maxDecimals: 3 })}
            </span>
            <span className="text-xs text-muted-foreground">h</span>
          </div>
          {isAdjusted && sumHours !== null && (
            <span
              className="text-[11px] text-muted-foreground tabular-nums"
              title="Total diario ajustado manualmente respecto a la suma de vuelos individuales"
            >
              vuelos:{" "}
              {formatNumber(sumHours, { minDecimals: 3, maxDecimals: 3 })} h
            </span>
          )}
        </div>
      );
    },
  },
  {
    id: "total_cycles",
    accessorFn: (row) => Number(row.total_cycles ?? 0),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Ciclos del Día" />
    ),
    cell: ({ row }) => {
      const day = row.original;
      const total = Number(day.total_cycles ?? 0);
      const legs = day.flights ?? [];
      const sumCycles =
        legs.length > 0 ? sumLegField(day, "flight_cycles") : null;
      const isAdjusted =
        day.is_manual_total &&
        sumCycles !== null &&
        Math.round(total * 1000) !== Math.round(sumCycles * 1000);

      return (
        <div className="flex flex-col items-center justify-center">
          <div className="flex items-center gap-1.5">
            <Repeat2 className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="font-medium tabular-nums">
              {formatNumber(total)}
            </span>
          </div>
          {isAdjusted && sumCycles !== null && (
            <span className="text-[11px] text-muted-foreground tabular-nums">
              vuelos: {formatNumber(sumCycles)}
            </span>
          )}
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => (
      <div className="flex justify-center">
        <FlightControlDropdownActions flightDay={row.original} />
      </div>
    ),
  },
];
