"use client";

import { ChevronRight, Link2, ShieldCheck, UserRound } from "lucide-react";

import FormattedInstant from "@/components/misc/FormattedInstant";
import { TagBadge } from "@/components/misc/TagBadge";
import {
  DataTableColumnHeader,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { EmployeeChangeLogItem } from "@/hooks/recursos_humanos/useGetEmployeeChangeLogs";
import { fullName } from "@/lib/person-name";
import { type AppColumnDef } from "@/lib/table";
import { cn } from "@/lib/utils";

const center = "flex w-full justify-center";

const ACTION_OPTIONS: FilterOption[] = [
  { value: "UPDATED", label: "Actualización" },
  { value: "CREATED", label: "Creación" },
];

const AUTHORSHIP_OPTIONS: FilterOption[] = [
  { value: "SELF", label: "Propio empleado" },
  { value: "OTHER", label: "Otro usuario" },
];

const SOURCE_OPTIONS: FilterOption[] = [
  { value: "SELF_SERVICE", label: "Mi Cuenta" },
  { value: "PUBLIC_LINK", label: "Enlace público" },
  { value: "ADMIN_PANEL", label: "Administración" },
];

const employeeDisplayName = (log: EmployeeChangeLogItem) => {
  if (!log.employee) return `EMPLEADO #${log.employee_id}`;
  return log.employee.full_name || fullName(log.employee);
};

export const employeeChangeLogColumns: AppColumnDef<EmployeeChangeLogItem>[] = [
  {
    id: "expander",
    size: 40,
    header: () => null,
    cell: ({ row }) => (
      <div className={center}>
        <ChevronRight
          className={cn(
            "size-3.5 text-muted-foreground/50 transition-transform",
            row.getIsExpanded() && "rotate-90 text-blue-600 dark:text-blue-400",
          )}
        />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: "employee",
    size: 260,
    accessorFn: (log) =>
      `${employeeDisplayName(log)} ${log.employee ? `${log.employee.dni_type}-${log.employee.dni}` : ""}`,
    meta: { title: "Empleado", mobileTitle: true },
    header: ({ column }) => (
      <div className={center}>
        <DataTableColumnHeader filter column={column} title="Empleado" />
      </div>
    ),
    cell: ({ row }) => {
      const log = row.original;
      const emp = log.employee;

      return (
        <div className="flex w-full flex-col items-center text-center">
          <p className="text-sm font-semibold wrap-anywhere text-slate-700 dark:text-slate-200 max-md:text-base">
            {employeeDisplayName(log)}
          </p>
          {emp && (
            <p className="text-xs text-muted-foreground tabular-nums max-md:text-[13px]">
              {emp.dni_type}-{emp.dni}
              {emp.department?.name ? ` · ${emp.department.name}` : ""}
            </p>
          )}
        </div>
      );
    },
  },
  {
    id: "action",
    size: 145,
    accessorKey: "action",
    meta: { title: "Acción" },
    header: ({ column }) => (
      <div className={center}>
        <DataTableColumnHeader
          column={column}
          title="Acción"
          filterOptions={ACTION_OPTIONS}
        />
      </div>
    ),
    cell: ({ row }) => {
      const isCreated = row.original.action === "CREATED";

      return (
        <div className={center}>
          <TagBadge tone={isCreated ? "emerald" : "blue"}>
            {isCreated ? "Creación" : "Actualización"}
          </TagBadge>
        </div>
      );
    },
  },
  {
    id: "actor",
    size: 230,
    accessorFn: (log) => log.relationship,
    meta: { title: "Realizado por" },
    header: ({ column }) => (
      <div className={center}>
        <DataTableColumnHeader
          column={column}
          title="Realizado por"
          filterOptions={AUTHORSHIP_OPTIONS}
        />
      </div>
    ),
    cell: ({ row }) => {
      const { actor, is_self_update, action } = row.original;
      const roleNote = is_self_update
        ? "Actualizó su propia ficha"
        : action === "CREATED"
          ? "Registró al empleado"
          : "Editó a este empleado";

      return (
        <div className="flex w-full flex-col items-center text-center">
          <span className="text-sm font-medium wrap-anywhere text-slate-700 dark:text-slate-200">
            {actor.full_name ?? `@${actor.username}`}
          </span>
          <span className="text-xs text-muted-foreground">{roleNote}</span>
        </div>
      );
    },
  },
  {
    id: "source",
    size: 155,
    accessorKey: "source",
    meta: { title: "Origen" },
    header: ({ column }) => (
      <div className={center}>
        <DataTableColumnHeader
          column={column}
          title="Origen"
          filterOptions={SOURCE_OPTIONS}
        />
      </div>
    ),
    cell: ({ row }) => {
      const source = row.original.source;
      const isSelfService = source === "SELF_SERVICE";
      const isPublicLink = source === "PUBLIC_LINK";

      return (
        <div className={center}>
          <span className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
            {isSelfService ? (
              <UserRound className="size-3.5 shrink-0 text-muted-foreground" />
            ) : isPublicLink ? (
              <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
            ) : (
              <ShieldCheck className="size-3.5 shrink-0 text-muted-foreground" />
            )}
            <span>
              {isSelfService
                ? "Mi Cuenta"
                : isPublicLink
                  ? "Enlace público"
                  : "Administración"}
            </span>
          </span>
        </div>
      );
    },
  },
  {
    id: "changes",
    size: 220,
    meta: { title: "Campos modificados" },
    header: ({ column }) => (
      <div className={center}>
        <DataTableColumnHeader column={column} title="Campos modificados" />
      </div>
    ),
    cell: ({ row }) => {
      const { action, changes } = row.original;
      const labels = changes.map((c) => c.label);

      if (labels.length === 0) {
        return (
          <div className={center}>
            <span className="text-sm text-muted-foreground">—</span>
          </div>
        );
      }

      const isCreated = action === "CREATED";
      const preview = isCreated
        ? `${labels.length} ${labels.length === 1 ? "dato inicial" : "datos iniciales"}`
        : labels.length <= 2
          ? labels.join(", ")
          : `${labels.slice(0, 2).join(", ")} (+${labels.length - 2})`;

      const needsTooltip = isCreated || labels.length > 2;

      return (
        <div className={center}>
          {needsTooltip ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-center text-sm text-slate-600 dark:text-slate-300">
                  {preview}
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                {labels.join(", ")}
              </TooltipContent>
            </Tooltip>
          ) : (
            <span className="text-center text-sm text-slate-600 dark:text-slate-300">
              {preview}
            </span>
          )}
        </div>
      );
    },
    enableSorting: false,
  },
  {
    id: "created_at",
    size: 165,
    accessorKey: "created_at",
    meta: { title: "Fecha" },
    header: ({ column }) => (
      <div className={center}>
        <DataTableColumnHeader dateRangeFilter column={column} title="Fecha" />
      </div>
    ),
    cell: ({ row }) => (
      <div className={center}>
        <span className="text-center text-sm tabular-nums text-slate-600 dark:text-slate-300">
          <FormattedInstant value={row.original.created_at} format="dateTime" />
        </span>
      </div>
    ),
  },
];
