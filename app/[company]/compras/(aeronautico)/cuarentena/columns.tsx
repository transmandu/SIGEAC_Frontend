"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DataTableColumnHeader,
  exactOptionFilterFn,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import CopyPartNumberButton from "@/components/misc/CopyPartNumberButton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { quarantineRisk } from "@/lib/warehouse/quarantine";
import type { QuarantineRecord } from "@/types/quarantine";
import { type AppColumnDef, type AppRow } from "@/lib/table";
import { useQuarantineLegalDays } from "@/hooks/general/useCompanySettings";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  FileWarning,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { QuarantineReasonCell } from "./_components/QuarantineReasonCell";
import { ResolveQuarantineDialog } from "./_components/ResolveQuarantineDialog";

const pendingDocumentCount = (record: QuarantineRecord) =>
  (record.article?.document_requirements ?? []).filter(
    (req) => (req.documents ?? []).length === 0,
  ).length;

/**
 * Acción de compras. Solo los OPEN se resuelven: los ya enviados a
 * re-inspección están en manos del inspector, y sobre esos compras solo
 * consulta — por eso ahí no se renderiza ningún botón en vez de uno inerte.
 */
function ResolveAction({ record }: { record: QuarantineRecord }) {
  const [open, setOpen] = useState(false);

  const pendingDocs = pendingDocumentCount(record);

  if (record.status !== "OPEN") {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              {record.status === "PENDING_REINSPECTION" ? (
                <>
                  <ShieldCheck className="size-3.5 text-sky-500" />
                  En calidad
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-3.5 text-emerald-500" />
                  Resuelto
                </>
              )}
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="px-2 py-1 text-xs">
            {record.status === "PENDING_REINSPECTION"
              ? "Ya corregido: espera la re-inspección de Control de Calidad"
              : "El artículo salió del ciclo de cuarentena"}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className="h-7 gap-1.5 rounded-md border border-slate-200/60 bg-white/50 px-3 text-xs hover:bg-slate-100 dark:border-slate-700/60 dark:bg-slate-800/40 dark:hover:bg-slate-800"
      >
        {pendingDocs > 0 ? (
          <FileWarning className="size-3 text-amber-500" />
        ) : (
          <Wrench className="size-3" />
        )}
        Resolver
        {pendingDocs > 0 && (
          <span className="flex size-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-semibold text-white">
            {pendingDocs}
          </span>
        )}
      </Button>

      {open && (
        <ResolveQuarantineDialog
          record={record}
          open={open}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
}

const ActionsColumnCell = ({ row }: { row: AppRow<QuarantineRecord> }) => (
  <div
    className="flex w-full justify-center"
    onClick={(e) => e.stopPropagation()}
  >
    <ResolveAction record={row.original} />
  </div>
);

// Componentes de módulo y no flechas dentro de las columnas: React identifica
// un componente por su función, así que una flecha nueva desmontaría la celda
// y borraría su estado. Lo que antes entraba por parámetros se lee aquí.
const LegalWindowColumnCell = ({ row }: { row: AppRow<QuarantineRecord> }) => {
  const legalDays = useQuarantineLegalDays();

  const record = row.original;
  const risk = quarantineRisk(
    record.quarantine_entry_date,
    legalDays,
    record.days_in_quarantine,
  );

  if (risk.days === null) {
    return (
      <div className="flex w-full justify-center">
        <span className="text-xs text-muted-foreground/60">Sin fecha</span>
      </div>
    );
  }

  const expired = risk.state === "expired";
  const warning = risk.state === "warning";

  return (
    <div className="flex w-full flex-col items-center gap-1">
      <Badge
        className={cn(
          "select-none whitespace-nowrap rounded-md border h-6 px-2.5 text-xs font-medium",
          expired &&
            "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
          warning &&
            "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
          !expired &&
            !warning &&
            "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
        )}
      >
        {expired ? "Vencido" : warning ? "Por vencer" : "En plazo"}
      </Badge>

      <span className="text-sm font-semibold tabular-nums">
        {risk.days} / {legalDays}
      </span>

      <span className="text-xs tabular-nums text-muted-foreground">
        {risk.remaining !== null && risk.remaining >= 0
          ? `Restan ${risk.remaining} días`
          : `Vencido por ${Math.abs(risk.remaining ?? 0)} días`}
      </span>
    </div>
  );
};

export const columns: AppColumnDef<QuarantineRecord>[] = [
  {
    id: "expander",
    size: 50,
    meta: { title: "historial de cuarentena" },
    header: () => null,
    cell: ({ row }) => (
      <div className="flex w-full justify-center">
        {row.getCanExpand() && (
          <ChevronRight
            className={cn(
              "size-3.5 text-muted-foreground/50 transition-transform",
              row.getIsExpanded() && "rotate-90 text-emerald-500",
            )}
          />
        )}
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },

  {
    accessorKey: "article.part_number",
    size: 210,
    meta: { title: "Número de Parte" },

    header: ({ column }) => (
      <div className="flex w-full justify-center">
        <DataTableColumnHeader filter column={column} title="Número de Parte" />
      </div>
    ),

    cell: ({ row }) => {
      const article = row.original.article;
      const serial = article?.serial;

      return (
        <div className="flex w-full justify-start">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <span className="shrink-0 whitespace-nowrap select-none rounded-md border border-emerald-200/50 bg-emerald-100/60 px-1.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-900/30 dark:text-emerald-300">
                P/N
              </span>
              <span className="rounded px-1 py-0.5 text-[13px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                {article?.part_number ?? "Sin parte"}
              </span>
              <CopyPartNumberButton value={article?.part_number} />
            </div>

            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-semibold",
                  serial
                    ? "border border-slate-300/40 bg-slate-200/60 text-slate-600 dark:border-slate-600/40 dark:bg-slate-700/40 dark:text-slate-300"
                    : "bg-slate-100 text-slate-400 dark:bg-slate-800",
                )}
              >
                S/N
              </span>
              {serial ? (
                <span className="font-mono text-xs text-muted-foreground">
                  {serial}
                </span>
              ) : (
                <span className="text-xs italic text-muted-foreground/60">
                  Sin serial
                </span>
              )}
            </div>
          </div>
        </div>
      );
    },
  },

  {
    accessorKey: "article.batch.name",
    size: 190,
    meta: {
      title: "Descripción",
      mobile: "wide",
      mobileAlign: "center",
      mobileOrder: 1,
    },

    header: ({ column }) => (
      <div className="flex w-full items-center justify-center text-center">
        <DataTableColumnHeader filter column={column} title="Descripción" />
      </div>
    ),

    cell: ({ row }) => (
      <div className="flex w-full items-center justify-center px-2 text-center">
        <span className="block w-full wrap-break-word text-sm font-medium text-slate-800 dark:text-slate-200">
          {row.original.article?.batch?.name ?? "Sin descripción"}
        </span>
      </div>
    ),
  },

  {
    id: "reason",
    size: 340,
    meta: { title: "Motivo de la retención", mobile: "wide", mobileOrder: 4 },

    header: ({ column }) => (
      <div className="flex w-full justify-center">
        <DataTableColumnHeader
          filter
          column={column}
          title="Motivo de la retención"
        />
      </div>
    ),

    accessorFn: (row) => row.reason,

    cell: ({ row }) => <QuarantineReasonCell record={row.original} />,
  },

  {
    id: "legal_window",
    size: 130,
    meta: { title: "Plazo legal", mobileOrder: 2 },

    header: ({ column }) => (
      <div className="flex w-full justify-center">
        <DataTableColumnHeader column={column} title="Plazo legal" />
      </div>
    ),

    // Ordena por urgencia: lo vencido primero. El plazo legal es uno solo para
    // todo el listado y vencido siempre implica más días que vigente, así que
    // los días transcurridos dan el mismo orden sin que la columna dependa de
    // un parámetro externo (los días no cambian con el plazo).
    accessorFn: (row) =>
      quarantineRisk(
        row.quarantine_entry_date,
        Number.POSITIVE_INFINITY,
        row.days_in_quarantine,
      ).days ?? -1,

    cell: LegalWindowColumnCell,
  },

  {
    accessorKey: "status",
    filterFn: exactOptionFilterFn,
    size: 150,
    meta: { title: "Estado", mobileOrder: 3 },

    header: ({ column }) => (
      <div className="flex w-full justify-center">
        <DataTableColumnHeader
          column={column}
          title="Estado"
          filterOptions={
            [
              { value: "OPEN", label: "Por corregir" },
              { value: "PENDING_REINSPECTION", label: "En re-inspección" },
              { value: "RESOLVED", label: "Resuelto" },
            ] satisfies FilterOption[]
          }
        />
      </div>
    ),

    cell: ({ row }) => {
      const status = row.original.status;

      const isOpen = status === "OPEN";
      const isPending = status === "PENDING_REINSPECTION";

      return (
        <div className="flex w-full justify-center">
          <Badge
            className={cn(
              "gap-1 whitespace-nowrap rounded-md border h-6 px-2.5 text-xs font-medium transition-colors duration-150",
              isOpen &&
                "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
              isPending &&
                "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
              !isOpen &&
                !isPending &&
                "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
            )}
          >
            {isOpen ? (
              <>
                <AlertTriangle className="size-3" />
                Por corregir
              </>
            ) : isPending ? (
              <>
                <ShieldCheck className="size-3" />
                En re-inspección
              </>
            ) : (
              <>
                <CheckCircle2 className="size-3" />
                Resuelto
              </>
            )}
          </Badge>
        </div>
      );
    },
  },

  {
    id: "actions",
    size: 130,
    meta: { mobile: "action" },

    header: () => (
      <div className="flex w-full justify-center text-xs font-medium text-muted-foreground">
        Acciones
      </div>
    ),

    cell: ActionsColumnCell,
    enableSorting: false,
    enableHiding: false,
  },
];
