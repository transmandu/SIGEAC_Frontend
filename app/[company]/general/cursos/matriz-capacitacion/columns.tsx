"use client";

import { TagBadge } from "@/components/misc/TagBadge";
import { DataTableColumnHeader } from "@/components/tables/DataTableHeader";
import SmsTrainingGroupDropdownActions from "@/components/dropdowns/general/SmsTrainingGroupDropdownActions";
import { type AppColumnDef } from "@/lib/table";
import { SmsTrainingGroup } from "@/types";

export const columns: AppColumnDef<SmsTrainingGroup>[] = [
  {
    id: "expander",
    size: 40,
    meta: { title: "Detalle" },
    header: () => null,
    cell: () => null,
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "name",
    size: 220,
    header: ({ column }) => (
      <DataTableColumnHeader filter column={column} title="Nombre" />
    ),
    meta: { title: "Nombre", mobileTitle: true },
    cell: ({ row }) => (
      <span className="text-center text-sm font-semibold text-slate-700 dark:text-slate-200 max-md:text-left">
        {row.original.name}
      </span>
    ),
  },
  {
    id: "pattern",
    accessorFn: (row) => row.pattern?.name ?? "",
    size: 240,
    header: ({ column }) => (
      <DataTableColumnHeader filter column={column} title="Patrón" />
    ),
    meta: { title: "Patrón" },
    cell: ({ row }) => (
      <div className="flex flex-col items-center gap-0.5 text-center max-md:items-start max-md:text-left">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
          {row.original.pattern?.name ?? "Sin patrón"}
        </span>
        <span className="text-xs tabular-nums text-muted-foreground">
          {row.original.initial_total_hours ?? 0} h inicial ·{" "}
          {row.original.recurrent_total_hours ?? 0} h recurrente
        </span>
      </div>
    ),
  },
  {
    id: "job_titles",
    accessorFn: (row) => row.job_titles.map((j) => j.name).join(", "),
    size: 360,
    header: ({ column }) => (
      <DataTableColumnHeader filter column={column} title="Cargos incluidos" />
    ),
    meta: { title: "Cargos incluidos" },
    cell: ({ row }) => (
      <div className="flex flex-wrap justify-center gap-1.5 max-md:justify-start">
        {row.original.job_titles.length > 0 ? (
          row.original.job_titles.map((jobTitle) => (
            <TagBadge key={jobTitle.id} tone="slate">
              {jobTitle.name}
            </TagBadge>
          ))
        ) : (
          <span className="text-sm text-muted-foreground">Sin cargos</span>
        )}
      </div>
    ),
  },
  {
    accessorKey: "active_employees_count",
    size: 140,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Empleados activos" />
    ),
    meta: { title: "Empleados activos" },
    cell: ({ row }) => (
      <span className="text-sm font-medium tabular-nums text-slate-700 dark:text-slate-200">
        {row.original.active_employees_count ?? 0}
      </span>
    ),
  },
  {
    accessorKey: "description",
    size: 280,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Descripción" />
    ),
    meta: { title: "Descripción" },
    cell: ({ row }) => (
      <span className="text-center text-sm text-muted-foreground max-md:text-left">
        {row.original.description || "—"}
      </span>
    ),
  },
  {
    id: "actions",
    size: 100,
    header: () => <span>Acciones</span>,
    meta: { title: "Acciones" },
    enableSorting: false,
    cell: ({ row }) => (
      <SmsTrainingGroupDropdownActions group={row.original} />
    ),
  },
];
