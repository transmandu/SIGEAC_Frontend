"use client";

import { TagBadge } from "@/components/misc/TagBadge";
import {
  DataTableColumnHeader,
  exactOptionFilterFn,
} from "@/components/tables/DataTableHeader";
import SmsTrainingModulePatternDropdownActions from "@/components/dropdowns/general/SmsTrainingModulePatternDropdownActions";
import { type AppColumnDef } from "@/lib/table";
import { SmsTrainingModulePattern } from "@/types";

const ACTIVE_STATUS_OPTIONS = [
  { label: "Activo", value: "true" },
  { label: "Inactivo", value: "false" },
];

export const patternColumns: AppColumnDef<SmsTrainingModulePattern>[] = [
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
    id: "modules",
    accessorFn: (row) => row.modules.length,
    size: 140,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Módulos" />
    ),
    meta: { title: "Módulos" },
    cell: ({ row }) => (
      <span className="text-sm tabular-nums text-slate-600 dark:text-slate-300">
        {row.original.modules.length}
      </span>
    ),
  },
  {
    accessorKey: "initial_total_hours",
    size: 160,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Total inicial" />
    ),
    meta: { title: "Total inicial" },
    cell: ({ row }) => (
      <span className="text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-200">
        {row.original.initial_total_hours} h
      </span>
    ),
  },
  {
    accessorKey: "recurrent_total_hours",
    size: 170,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Total recurrente" />
    ),
    meta: { title: "Total recurrente" },
    cell: ({ row }) => (
      <span className="text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-200">
        {row.original.recurrent_total_hours} h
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
      <SmsTrainingModulePatternDropdownActions pattern={row.original} />
    ),
  },
];
