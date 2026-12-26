"use client";

import CourseDropdownActions from "@/components/dropdowns/aerolinea/sms/CourseDropdownActions";
import { TagBadge } from "@/components/misc/TagBadge";
import {
  DataTableColumnHeader,
  dateRangeFilterFn,
  exactOptionFilterFn,
  timeRangeFilterFn,
} from "@/components/tables/DataTableHeader";
import { courseStatusLabelEs, courseStatusTone } from "@/lib/cursos/statuses";
import { formatCalendarDate } from "@/lib/date";
import { type AppColumnDef } from "@/lib/table";
import { Course } from "@/types";

const COURSE_STATUS_OPTIONS = [
  { label: "Abierto", value: "OPEN" },
  { label: "Cerrado", value: "CLOSED" },
];

export const columns: AppColumnDef<Course>[] = [
  {
    accessorKey: "name",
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
    accessorKey: "start_date",
    filterFn: dateRangeFilterFn,
    header: ({ column }) => (
      <DataTableColumnHeader
        dateRangeFilter
        column={column}
        title="Fecha de inicio"
      />
    ),
    meta: { title: "Fecha de inicio" },
    cell: ({ row }) => (
      <span className="text-center text-sm tabular-nums text-slate-600 dark:text-slate-300">
        {formatCalendarDate(row.original.start_date, "long")}
      </span>
    ),
  },
  {
    accessorKey: "end_date",
    filterFn: dateRangeFilterFn,
    header: ({ column }) => (
      <DataTableColumnHeader
        dateRangeFilter
        column={column}
        title="Fecha de finalización"
      />
    ),
    meta: { title: "Fecha de finalización" },
    cell: ({ row }) => (
      <span className="text-center text-sm tabular-nums text-slate-600 dark:text-slate-300">
        {formatCalendarDate(row.original.end_date, "long")}
      </span>
    ),
  },
  {
    accessorKey: "start_time",
    filterFn: timeRangeFilterFn,
    header: ({ column }) => (
      <DataTableColumnHeader
        timeRangeFilter
        column={column}
        title="Hora de inicio"
      />
    ),
    meta: { title: "Hora de inicio" },
    cell: ({ row }) => (
      <span className="text-center text-sm tabular-nums text-slate-600 dark:text-slate-300">
        {row.original.start_time || "—"}
      </span>
    ),
  },
  {
    accessorKey: "instructor",
    header: ({ column }) => (
      <DataTableColumnHeader filter column={column} title="Instructor" />
    ),
    meta: { title: "Instructor" },
    cell: ({ row }) => (
      <span className="text-center text-sm text-slate-600 dark:text-slate-300">
        {row.original.instructor?.trim() || "—"}
      </span>
    ),
  },
  {
    accessorKey: "status",
    filterFn: exactOptionFilterFn,
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="Estado"
        filterOptions={COURSE_STATUS_OPTIONS}
      />
    ),
    meta: { title: "Estado" },
    cell: ({ row }) => (
      <TagBadge tone={courseStatusTone(row.original.status)}>
        {courseStatusLabelEs(row.original.status)}
      </TagBadge>
    ),
  },
  {
    id: "actions",
    header: () => <span>Acciones</span>,
    meta: { title: "Acciones" },
    enableSorting: false,
    cell: ({ row }) => <CourseDropdownActions course={row.original} />,
  },
];
