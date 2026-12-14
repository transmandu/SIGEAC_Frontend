"use client";

import ConditionDropdownActions from "@/components/dropdowns/ajustes/ConditionDropdownActions";
import {
  DataTableColumnHeader,
  exactOptionFilterFn,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import { TagBadge } from "@/components/misc/TagBadge";
import { type AppColumnDef } from "@/lib/table";
import { Condition } from "@/types";

export const columns: AppColumnDef<Condition>[] = [
  {
    accessorKey: "name",
    size: 260,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Nombre" />
      </div>
    ),

    meta: { title: "Nombre" },

    cell: ({ row }) => (
      <div className="flex justify-center w-full">
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 text-center">
          {row.original.name}
        </span>
      </div>
    ),
  },

  {
    accessorKey: "description",
    size: 360,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Descripción" />
      </div>
    ),

    meta: { title: "Descripción" },

    cell: ({ row }) => (
      <div className="flex justify-center w-full">
        <span className="text-sm text-muted-foreground text-center">
          {row.original.description || "—"}
        </span>
      </div>
    ),
  },

  {
    accessorKey: "excluded_from_cost",
    filterFn: exactOptionFilterFn,
    size: 180,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          column={column}
          title="En reportes de costo"
          filterOptions={
            [
              { value: "true", label: "No suma al costo" },
              { value: "false", label: "Suma al costo" },
            ] satisfies FilterOption[]
          }
        />
      </div>
    ),

    meta: { title: "En reportes de costo" },

    cell: ({ row }) => (
      <div className="flex justify-center w-full">
        {row.original.excluded_from_cost ? (
          <TagBadge tone="green">No suma al costo</TagBadge>
        ) : (
          <span className="text-sm text-muted-foreground">Suma al costo</span>
        )}
      </div>
    ),
  },

  {
    id: "actions",
    size: 100,
    enableSorting: false,
    enableHiding: false,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader column={column} title="Acciones" />
      </div>
    ),

    meta: { title: "Acciones" },

    cell: ({ row }) => (
      <div
        className="flex justify-center w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <ConditionDropdownActions condition={row.original} />
      </div>
    ),
  },
];
