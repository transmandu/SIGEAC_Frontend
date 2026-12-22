"use client";

import DispatchArticlesDialog from "@/components/dialogs/mantenimiento/almacen/DispatchArticlesDialog";
import DispatchRequestDropdownActions from "@/components/dropdowns/mantenimiento/almacen/DispatchRequestDropdownActions";
import FormattedInstant from "@/components/misc/FormattedInstant";
import { DataTableColumnHeader } from "@/components/tables/DataTableHeader";
import { Badge } from "@/components/ui/badge";
import type { ToolDispatchRow } from "@/hooks/mantenimiento/almacen/solicitudes/useGetToolDispatches";
import { type AppColumnDef } from "@/lib/table";
import {
  Calendar,
  CircleCheck,
  Clock,
  FileText,
  MapPin,
  Package,
  Plane,
  Users,
  Wrench,
} from "lucide-react";

const STATUS_BADGE: Record<
  "IN_USE" | "PARTIALLY_RETURNED" | "RETURNED",
  { label: string; className: string }
> = {
  IN_USE: {
    label: "En uso",
    className:
      "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300",
  },
  PARTIALLY_RETURNED: {
    label: "Devuelta parcial",
    className:
      "border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-50 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300",
  },
  RETURNED: {
    label: "Devuelta",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
};

export const columns: AppColumnDef<ToolDispatchRow>[] = [
  {
    accessorKey: "request_number",
    meta: { title: "Solicitud" },
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="Solicitud"
        icon={FileText}
        filter
        align="center"
      />
    ),
    cell: ({ row }) => (
      <p className="text-center font-semibold tabular-nums">
        {row.original.request_number}
      </p>
    ),
    size: 120,
  },

  {
    id: "tool_status",
    meta: { title: "Estado" },
    accessorFn: (row) => row.tool_dispatch?.status ?? "IN_USE",
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="Estado"
        icon={Clock}
        align="center"
      />
    ),
    cell: ({ row }) => {
      const meta = row.original.tool_dispatch;
      const status = meta?.status ?? "IN_USE";
      const badge = STATUS_BADGE[status] ?? STATUS_BADGE.IN_USE;
      const pending = meta?.pending_count ?? 0;
      const total = meta?.total_count ?? row.original.articles.length;
      const daysOut = meta?.days_out ?? 0;

      return (
        <div className="flex flex-col items-center gap-1">
          <Badge variant="outline" className={badge.className}>
            {status === "RETURNED" && (
              <CircleCheck className="mr-1 h-3 w-3 shrink-0" />
            )}
            {badge.label}
          </Badge>

          {status !== "RETURNED" ? (
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {pending}/{total} pend.
              {daysOut > 0
                ? ` · ${daysOut} ${daysOut === 1 ? "día" : "días"}`
                : " · Hoy"}
            </span>
          ) : meta?.returned_at ? (
            <span className="text-[11px] text-muted-foreground tabular-nums">
              <FormattedInstant
                value={meta.returned_at}
                format="dd MMM yyyy"
                fallback=""
              />
            </span>
          ) : null}
        </div>
      );
    },
    size: 155,
  },

  {
    accessorKey: "requested_by",
    meta: { title: "Solicitante" },
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="Solicitante"
        icon={Users}
        filter
        align="center"
      />
    ),
    cell: ({ row }) => {
      const { requested_by, authorized_employee } = row.original;

      if (requested_by) {
        return <p className="text-center font-medium">{requested_by}</p>;
      }

      if (authorized_employee) {
        return (
          <div className="text-center leading-tight">
            <p className="font-medium text-center">
              {authorized_employee.full_name}
            </p>
            <p className="text-xs text-muted-foreground">
              {row.original.authorized_company_name ??
                authorized_employee.from_company_db}
            </p>
          </div>
        );
      }

      return <p className="text-center text-muted-foreground">—</p>;
    },
    size: 210,
  },

  {
    accessorKey: "work_order",
    meta: { title: "OT" },
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="OT"
        icon={Wrench}
        filter
        align="center"
      />
    ),
    cell: ({ row }) => (
      <p className="text-center font-medium tabular-nums">
        {row.original.work_order ?? "—"}
      </p>
    ),
    size: 90,
  },

  {
    id: "destination",
    meta: { title: "Destino" },
    accessorFn: (row) =>
      row.aircraft?.acronym ??
      row.tool_dispatch?.loan_location ??
      row.destination_company_name ??
      row.department?.name ??
      "",
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="Destino"
        icon={MapPin}
        filter
        align="center"
      />
    ),
    cell: ({ row }) => {
      const aircraft = row.original.aircraft?.acronym;
      const loanLocation = row.original.tool_dispatch?.loan_location;
      const dept = row.original.department?.name;
      const { destination_company_name, destination_department_name } =
        row.original;

      if (aircraft) {
        return (
          <div className="flex flex-col items-center justify-center leading-tight">
            <p className="font-medium flex items-center gap-1">
              <Plane className="h-4 w-4 opacity-70" />
              {aircraft}
            </p>
            <p className="text-xs text-muted-foreground text-center">
              Aeronave
            </p>
          </div>
        );
      }

      if (loanLocation) {
        return (
          <div className="flex flex-col items-center justify-center leading-tight">
            <p className="font-medium flex items-center gap-1">
              <MapPin className="h-4 w-4 opacity-70" />
              {loanLocation}
            </p>
            <p className="text-xs text-muted-foreground text-center">
              Préstamo a sede
            </p>
          </div>
        );
      }

      if (destination_company_name) {
        return (
          <div className="flex flex-col items-center justify-center leading-tight">
            <p className="font-medium text-center">
              {destination_company_name}
            </p>
            <p className="text-xs text-muted-foreground text-center">
              {destination_department_name ?? "Sin departamento"}
            </p>
          </div>
        );
      }

      if (dept) {
        return (
          <div className="flex flex-col items-center justify-center leading-tight">
            <p className="font-medium text-center">{dept}</p>
            <p className="text-xs text-muted-foreground">Departamento</p>
          </div>
        );
      }

      return (
        <div className="flex items-center justify-center">
          <p className="text-muted-foreground">—</p>
        </div>
      );
    },
    size: 190,
  },

  {
    accessorKey: "submission_date",
    meta: { title: "Fecha" },
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="Fecha"
        icon={Calendar}
        align="center"
      />
    ),
    cell: ({ row }) => (
      <p className="text-center text-muted-foreground tabular-nums">
        <FormattedInstant
          value={row.original.submission_date}
          format="dd MMM yyyy"
          fallback="—"
        />
      </p>
    ),
    size: 125,
  },

  {
    id: "articles",
    meta: { title: "Herramientas" },
    header: () => (
      <div className="flex items-center justify-center gap-2">
        <Wrench className="h-4 w-4 opacity-80" />
        <span>Herramientas</span>
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex justify-center">
        <DispatchArticlesDialog
          articles={row.original.articles}
          work_order={row.original.work_order}
          justification={row.original.justification}
        />
      </div>
    ),
    enableSorting: false,
    size: 115,
  },

  {
    id: "actions",
    meta: { title: "Acciones" },
    header: () => (
      <div className="flex items-center justify-center gap-2">
        <Package className="h-4 w-4 opacity-80" />
        <span>Acciones</span>
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex justify-center">
        <DispatchRequestDropdownActions
          id={row.original.id}
          articles={row.original.articles}
          status={row.original.status}
          requestNumber={row.original.request_number}
          canSetWorkOrder={row.original.can_set_work_order}
        />
      </div>
    ),
    enableSorting: false,
    size: 110,
  },
];
