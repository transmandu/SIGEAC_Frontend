"use client";

import { AlertTriangle } from "lucide-react";

import { ParticipantAvatar } from "@/app/[company]/general/cursos/_components/ParticipantAvatar";
import { TagBadge } from "@/components/misc/TagBadge";
import {
  DataTableColumnHeader,
  dateRangeFilterFn,
  exactOptionFilterFn,
} from "@/components/tables/DataTableHeader";
import { SMSTrainingExpiring } from "@/hooks/sms/useGetSMSTrainingExpiring";
import {
  trainingStatusLabelEs,
  trainingStatusTone,
} from "@/lib/cursos/statuses";
import { formatCalendarDate } from "@/lib/date";
import { fullName } from "@/lib/person-name";
import { type AppColumnDef } from "@/lib/table";

const TRAINING_STATUS_OPTIONS = [
  { label: "Próximo a vencer", value: "PROXIMO_A_VENCER" },
  { label: "Vencido", value: "VENCIDO" },
  { label: "Válido", value: "VALIDO" },
  { label: "Pendiente", value: "PENDIENTE" },
];

export const columns: AppColumnDef<SMSTrainingExpiring>[] = [
  {
    accessorFn: (row) => fullName(row.employee),
    id: "employee_name",
    header: ({ column }) => (
      <DataTableColumnHeader
        filter
        column={column}
        title="Empleado"
        align="left"
      />
    ),
    meta: { title: "Empleado", mobileTitle: true },
    cell: ({ row }) => {
      const name = fullName(row.original.employee);
      return (
        <div className="flex w-full items-center gap-3">
          <ParticipantAvatar employee={row.original.employee ?? {}} />
          <div className="flex min-w-0 flex-col items-start">
            <span className="truncate text-sm font-semibold leading-tight text-slate-700 dark:text-slate-200">
              {name || "—"}
            </span>
            <span className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
              {row.original.employee_dni || "—"}
            </span>
          </div>
        </div>
      );
    },
  },
  {
    accessorFn: (row) => row.course?.name ?? "",
    id: "course_name",
    header: ({ column }) => (
      <DataTableColumnHeader
        filter
        column={column}
        title="Curso / Capacitación"
      />
    ),
    meta: { title: "Curso / Capacitación" },
    cell: ({ row }) => (
      <span className="text-center text-sm text-slate-600 dark:text-slate-300">
        {row.original.course?.name ?? "Sin curso asignado"}
      </span>
    ),
  },
  {
    accessorKey: "expiration",
    filterFn: dateRangeFilterFn,
    header: ({ column }) => (
      <DataTableColumnHeader
        dateRangeFilter
        column={column}
        title="Fecha de expiración"
      />
    ),
    meta: { title: "Fecha de expiración" },
    cell: ({ row }) => (
      <span className="text-center text-sm tabular-nums text-slate-600 dark:text-slate-300">
        {row.original.expiration
          ? formatCalendarDate(row.original.expiration, "short")
          : "—"}
      </span>
    ),
  },
  {
    accessorFn: (row) => row.days_left ?? Infinity,
    id: "days_left",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Días restantes" />
    ),
    meta: { title: "Días restantes" },
    cell: ({ row }) => {
      const days = row.original.days_left;
      if (days === null || days === undefined) {
        return <span className="text-sm text-muted-foreground">—</span>;
      }

      const tone = days <= 0 ? "rose" : days <= 10 ? "amber" : "slate";
      return (
        <TagBadge
          tone={tone}
          icon={days <= 10 ? AlertTriangle : undefined}
          className="tabular-nums"
        >
          {days} {Math.abs(days) === 1 ? "día" : "días"}
        </TagBadge>
      );
    },
  },
  {
    accessorKey: "status",
    filterFn: exactOptionFilterFn,
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="Estado"
        filterOptions={TRAINING_STATUS_OPTIONS}
      />
    ),
    meta: { title: "Estado" },
    cell: ({ row }) => (
      <TagBadge tone={trainingStatusTone(row.original.status)}>
        {trainingStatusLabelEs(row.original.status)}
      </TagBadge>
    ),
  },
];
