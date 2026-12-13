"use client";

import { type AppColumnDef } from "@/lib/table";
import { DataTableColumnHeader } from "@/components/tables/DataTableHeader";
import { TagBadge } from "@/components/misc/TagBadge";

export interface AuthorizedEmployee {
  id: number;
  dni_employee: string;
  from_company_db: string; // Empresa de la persona
  from_company_name?: string;
  to_company_db: string; // Empresa actual (no se muestra)
  employee_name: string;
  job_title?: string; // Cargo del empleado
  department?: string; // Departamento del empleado
  scopes?: string[]; // Alcances en que puede actuar
}

export const columns: AppColumnDef<AuthorizedEmployee>[] = [
  {
    accessorKey: "dni_employee",
    size: 140,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="DNI" />
      </div>
    ),

    meta: {
      title: "DNI",
    },

    cell: ({ row }) => (
      <div className="flex justify-center w-full">
        <span className="text-sm font-medium tabular-nums text-slate-700 dark:text-slate-200">
          {row.original.dni_employee}
        </span>
      </div>
    ),
  },

  {
    accessorKey: "employee_name",
    size: 240,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Nombre" />
      </div>
    ),

    meta: {
      title: "Nombre",
    },

    cell: ({ row }) => (
      <div className="flex justify-center w-full">
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 text-center">
          {row.original.employee_name}
        </span>
      </div>
    ),
  },

  {
    accessorKey: "job_title",
    size: 200,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Cargo" />
      </div>
    ),

    meta: {
      title: "Cargo",
    },

    cell: ({ row }) => (
      <div className="flex justify-center w-full">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          {row.original.job_title ?? "—"}
        </span>
      </div>
    ),
  },

  {
    accessorKey: "department",
    size: 200,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Departamento" />
      </div>
    ),

    meta: {
      title: "Departamento",
    },

    cell: ({ row }) => (
      <div className="flex justify-center w-full">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          {row.original.department ?? "—"}
        </span>
      </div>
    ),
  },

  {
    id: "from_company_db",
    accessorFn: (row) => row.from_company_name ?? row.from_company_db ?? "",
    size: 220,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Empresa" />
      </div>
    ),

    meta: {
      title: "Empresa",
    },

    cell: ({ row }) => (
      <div className="flex justify-center w-full">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-300 uppercase">
          {row.original.from_company_name ?? row.original.from_company_db}
        </span>
      </div>
    ),
  },

  {
    id: "scopes",
    size: 260,
    enableSorting: false,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader column={column} title="Alcances" />
      </div>
    ),

    meta: {
      title: "Alcances",
    },

    cell: ({ row }) => (
      <div className="flex w-full flex-wrap items-center justify-center gap-1.5">
        {row.original.scopes?.length ? (
          row.original.scopes.map((scope) => (
            <TagBadge key={scope} tone="slate">
              {scope}
            </TagBadge>
          ))
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </div>
    ),
  },
];
