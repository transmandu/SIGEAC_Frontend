"use client";

import { DataTableColumnHeader } from "@/components/tables/DataTableHeader";
import type { ExternalAuditQuestionnaire } from "@/types/sms/external-audit-questionnaire";
import { type AppColumnDef } from "@/lib/table";
import { Badge } from "@/components/ui/badge";
import ExternalAuditQuestionnaireActions from "@/components/dropdowns/aerolinea/sms/ExternalAuditQuestionnaireActions";
import { EXTERNAL_AUDIT_QUESTIONNAIRE_TYPE_LABELS } from "@/lib/sms/external-audit-questionnaire";
import { fullName } from "@/lib/person-name";
import { dateFormat } from "@/lib/utils";

export const columns: AppColumnDef<ExternalAuditQuestionnaire>[] = [
  {
    accessorKey: "number",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="N° de Cuestionario" />
    ),
    meta: { title: "N° de Cuestionario" },
    cell: ({ row }) => (
      <div className="flex justify-center text-center font-bold">
        {row.original.number}
      </div>
    ),
  },
  {
    accessorKey: "audit_date",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Fecha" />
    ),
    meta: { title: "Fecha" },
    cell: ({ row }) => (
      <div className="flex justify-center text-center">
        {row.original.audit_date
          ? dateFormat(row.original.audit_date, "PPP")
          : "—"}
      </div>
    ),
  },
  {
    accessorKey: "audited_company_name",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Empresa auditada" />
    ),
    meta: { title: "Empresa auditada" },
    cell: ({ row }) => (
      <div className="max-w-52 truncate text-center">
        {row.original.audited_company_name}
      </div>
    ),
  },
  {
    accessorKey: "evaluated_area",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Área evaluada" />
    ),
    meta: { title: "Área evaluada" },
    cell: ({ row }) => (
      <div className="max-w-48 truncate text-center">
        {row.original.evaluated_area}
      </div>
    ),
  },
  {
    id: "auditor",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Auditor" />
    ),
    meta: { title: "Auditor" },
    cell: ({ row }) => (
      <div className="max-w-48 truncate text-center">
        {row.original.auditor_employee
          ? fullName(row.original.auditor_employee, row.original.auditor_name)
          : row.original.auditor_name}
      </div>
    ),
  },
  {
    accessorKey: "audit_type",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Tipo" />
    ),
    meta: { title: "Tipo" },
    cell: ({ row }) => (
      <div className="flex justify-center">
        <Badge variant="outline">
          {EXTERNAL_AUDIT_QUESTIONNAIRE_TYPE_LABELS[row.original.audit_type] ??
            row.original.audit_type}
        </Badge>
      </div>
    ),
  },
  {
    id: "compliance",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Cumplimiento" />
    ),
    meta: { title: "Cumplimiento" },
    cell: ({ row }) => {
      const total = row.original.answers.length;
      const yes = row.original.answers.filter(
        (answer) => answer.compliance === "SI",
      ).length;
      const percent = total ? Math.round((yes / total) * 100) : 0;

      return (
        <div className="flex flex-col items-center gap-1">
          <span className="text-xs font-medium tabular-nums">
            {yes}/{total}
          </span>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      );
    },
  },
  {
    id: "minute",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Acta" />
    ),
    meta: { title: "Acta" },
    cell: ({ row }) => {
      const minute = row.original.minute;

      return (
        <div className="flex flex-col items-center gap-1">
          {minute ? (
            <>
              <Badge
                variant="outline"
                className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400"
              >
                Con acta
              </Badge>
              <span className="text-[11px] text-muted-foreground">
                {minute.control_number}
              </span>
            </>
          ) : (
            <Badge variant="outline" className="text-muted-foreground">
              Sin acta
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => (
      <ExternalAuditQuestionnaireActions questionnaire={row.original} />
    ),
  },
];
