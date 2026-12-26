"use client";

import { ParticipantAvatar } from "@/app/[company]/general/cursos/_components/ParticipantAvatar";
import { TagBadge } from "@/components/misc/TagBadge";
import {
  DataTableColumnHeader,
  dateRangeFilterFn,
} from "@/components/tables/DataTableHeader";
import { formatCalendarDate } from "@/lib/date";
import { fullName } from "@/lib/person-name";
import { type AppColumnDef } from "@/lib/table";

export type CertificateColumn = {
  id: number;
  course: {
    id?: number;
    name: string;
    start_date?: string;
    end_date?: string;
  };
  employee?: {
    first_name: string;
    last_name: string;
    dni: string;
    dni_type?: string | null;
    photo_url?: string | null;
  };
  completion_date: string;
  document: string;
};

export type CertificateGroup = {
  id: string;
  employee: NonNullable<CertificateColumn["employee"]>;
  certificates: CertificateColumn[];
  latestCompletionDate: string;
};

const formatDni = (dni: string, dniType?: string | null) =>
  dniType ? `${dniType}-${dni}` : `C.I. ${dni}`;

export const columns: AppColumnDef<CertificateGroup>[] = [
  {
    id: "expander",
    header: () => null,
    enableSorting: false,
    meta: { title: "Detalle" },
  },
  {
    id: "employee",
    accessorFn: (row) => `${fullName(row.employee)} ${row.employee.dni}`,
    header: ({ column }) => (
      <DataTableColumnHeader
        filter
        align="left"
        column={column}
        title="Empleado"
      />
    ),
    meta: { title: "Empleado", mobileTitle: true },
    cell: ({ row }) => {
      const emp = row.original.employee;
      return (
        <div className="flex w-full items-center justify-start gap-3">
          <ParticipantAvatar employee={emp} />
          <div className="min-w-0 flex-1 text-left">
            <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200 max-md:text-base">
              {fullName(emp)}
            </p>
            <p className="text-xs tabular-nums text-muted-foreground">
              {formatDni(emp.dni, emp.dni_type)}
            </p>
          </div>
        </div>
      );
    },
  },
  {
    id: "certificates_count",
    accessorFn: (row) => row.certificates.length,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Certificados" />
    ),
    meta: { title: "Certificados" },
    cell: ({ row }) => {
      const count = row.original.certificates.length;
      return (
        <TagBadge tone="slate" className="tabular-nums">
          {count} {count === 1 ? "certificado" : "certificados"}
        </TagBadge>
      );
    },
  },
  {
    accessorKey: "latestCompletionDate",
    filterFn: dateRangeFilterFn,
    header: ({ column }) => (
      <DataTableColumnHeader
        dateRangeFilter
        column={column}
        title="Última carga"
      />
    ),
    meta: { title: "Última carga" },
    cell: ({ row }) => (
      <span className="text-center text-sm tabular-nums text-slate-600 dark:text-slate-300">
        {row.original.latestCompletionDate
          ? formatCalendarDate(row.original.latestCompletionDate, "long")
          : "—"}
      </span>
    ),
  },
];
