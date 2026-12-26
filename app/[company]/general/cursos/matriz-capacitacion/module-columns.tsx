"use client";

import { TagBadge } from "@/components/misc/TagBadge";
import {
  DataTableColumnHeader,
  exactOptionFilterFn,
} from "@/components/tables/DataTableHeader";
import SmsTrainingModuleDropdownActions from "@/components/dropdowns/general/SmsTrainingModuleDropdownActions";
import { type AppColumnDef } from "@/lib/table";
import { SmsTrainingModule } from "@/types";

const ACTIVE_STATUS_OPTIONS = [
  { label: "Activo", value: "true" },
  { label: "Inactivo", value: "false" },
];

export const moduleColumns: AppColumnDef<SmsTrainingModule>[] = [
  {
    accessorKey: "number",
    size: 100,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="N.º" />
    ),
    meta: { title: "N.º" },
    cell: ({ row }) => (
      <span className="text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-200">
        {row.original.number}
      </span>
    ),
  },
  {
    accessorKey: "name",
    size: 260,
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
    accessorKey: "description",
    size: 360,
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
    id: "is_active",
    accessorFn: (row) => String(Boolean(row.is_active)),
    filterFn: exactOptionFilterFn,
    size: 120,
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="Estado"
        filterOptions={ACTIVE_STATUS_OPTIONS}
      />
    ),
    meta: { title: "Estado" },
    cell: ({ row }) => (
      <TagBadge tone={row.original.is_active ? "emerald" : "slate"}>
        {row.original.is_active ? "Activo" : "Inactivo"}
      </TagBadge>
    ),
  },
  {
    id: "actions",
    size: 100,
    header: () => <span>Acciones</span>,
    meta: { title: "Acciones" },
    enableSorting: false,
    cell: ({ row }) => (
      <SmsTrainingModuleDropdownActions module={row.original} />
    ),
  },
];
