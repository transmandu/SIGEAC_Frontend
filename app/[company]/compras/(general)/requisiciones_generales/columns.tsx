"use client";

import { type AppColumnDef, type AppRow } from "@/lib/table";
import {
  useRequisitionPreview,
  useRequisitionPreviewSelectedId,
} from "@/components/side-panels/RequisitionSplitView";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import {
  DataTableColumnHeader,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import RequisitionsDropdownActions from "@/components/dropdowns/mantenimiento/compras/RequisitionDropdownActions";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Requisition } from "@/types/purchase";
import Link from "next/link";
import { ChevronRight, Loader2 } from "lucide-react";
import { QuoteDraftBadge } from "@/components/misc/QuoteDraftBadge";
import { useAuth } from "@/contexts/AuthContext";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useUpdateRequisitionStatus } from "@/actions/mantenimiento/compras/requisiciones/actions";
import { PreviewRowButton } from "@/app/[company]/compras/_components/PreviewRowButton";
import {
  AdvanceRequisitionStatusDialog,
  ADVANCE_REQUISITION_TOOLTIP,
  NEXT_REQUISITION_STATUS,
} from "@/components/dialogs/mantenimiento/compras/AdvanceRequisitionStatusDialog";
import { useState } from "react";
import { formatInstant } from "@/lib/date";
import { fullName } from "@/lib/person-name";

const STATUS_LABELS: Record<string, string> = {
  CREATED: "Creada",
  RECEIVED: "Recibida",
  IN_PROGRESS: "En proceso",
  QUOTED: "Cotizada",
  APPROVED: "Aprobada",
  REJECTED: "Rechazada",
};

const STATUS_FILTER_OPTIONS: FilterOption[] = [
  { value: "CREATED", label: "Creada" },
  { value: "RECEIVED", label: "Recibida" },
  { value: "IN_PROGRESS", label: "En proceso" },
  { value: "QUOTED", label: "Cotizada" },
  { value: "APPROVED", label: "Aprobada" },
  { value: "REJECTED", label: "Rechazada" },
];

const statusLabel = (status?: string) =>
  STATUS_LABELS[status ?? ""] ?? status ?? "—";

const statusBadgeClass = (status?: string) => {
  const created = status === "CREATED";
  const received = status === "RECEIVED";
  const inProgress = status === "IN_PROGRESS";
  const quoted = status === "QUOTED";
  const approved = status === "APPROVED";

  return cn(
    "relative flex w-28 shrink-0 flex-col items-center justify-center rounded-md border px-2 py-1 text-xs leading-tight transition-colors duration-150 hover:scale-100 hover:translate-y-0 select-none",
    created &&
      "border-slate-500/30 bg-slate-500/10 text-slate-700 hover:bg-slate-500/15 dark:border-slate-500/35 dark:bg-slate-500/15 dark:text-slate-200",
    received &&
      "border-sky-500/30 bg-sky-500/10 text-sky-700 hover:bg-sky-500/15 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300",
    inProgress &&
      "border-yellow-500/35 bg-yellow-500/10 text-yellow-700 hover:bg-yellow-500/15 dark:border-yellow-400/35 dark:bg-yellow-400/12 dark:text-yellow-300",
    quoted &&
      "border-amber-500/35 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:border-amber-400/35 dark:bg-amber-400/12 dark:text-amber-300",
    approved &&
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300",
    !created &&
      !received &&
      !inProgress &&
      !quoted &&
      !approved &&
      "border-rose-500/30 bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 dark:border-rose-400/35 dark:bg-rose-400/12 dark:text-rose-300",
  );
};

const StatusCell = ({ requisition }: { requisition: Requisition }) => {
  const { user } = useAuth();
  const { selectedCompany } = useCompanyStore();
  const { updateStatusRequisition } = useUpdateRequisitionStatus();
  /**
   * Estado desde el que se abrió la confirmación, junto al id de la fila que
   * la abrió. Lo primero, porque al aplicarse el cambio la fila re-renderiza
   * con un estado que ya no es avanzable y el diálogo se desmontaría en pleno
   * cierre, dejando pegado el `pointer-events: none` de Radix. Lo segundo,
   * porque las filas se identifican por posición: si la tabla se reordena, la
   * celda pasa a recibir otra requisición y el diálogo abierto ya no le
   * corresponde.
   */
  const [confirming, setConfirming] = useState<{
    id: number;
    from: string;
  } | null>(null);

  const status = requisition.status;
  const nextStatus = NEXT_REQUISITION_STATUS[status as string];
  const isClickable = !!nextStatus && !!selectedCompany;

  const badge = (
    <Badge
      className={cn(
        statusBadgeClass(status),
        isClickable ? "cursor-pointer" : "cursor-default",
      )}
      onClick={(e) => {
        e.stopPropagation();
        if (!isClickable || updateStatusRequisition.isPending) return;
        setConfirming({ id: requisition.id, from: status as string });
      }}
    >
      <span className="font-medium opacity-75">Solicitud</span>
      <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold">
        {updateStatusRequisition.isPending && (
          <Loader2 className="size-3 animate-spin" />
        )}
        {statusLabel(status)}
      </span>
    </Badge>
  );

  // Descartado si la celda pasó a representar otra requisición.
  const active = confirming?.id === requisition.id ? confirming : null;

  const dialog = (
    <AdvanceRequisitionStatusDialog
      status={active?.from}
      orderNumber={requisition.order_number}
      open={!!active}
      onOpenChange={(next) => !next && setConfirming(null)}
      isPending={updateStatusRequisition.isPending}
      onConfirm={async () => {
        const target = NEXT_REQUISITION_STATUS[active?.from ?? ""];
        if (!target || !selectedCompany) return;

        await updateStatusRequisition.mutateAsync({
          id: requisition.id,
          data: {
            status: target,
            updated_by: `${fullName(user)}`,
          },
          company: selectedCompany.slug,
        });
      }}
    />
  );

  if (!isClickable) {
    return (
      <>
        {badge}
        {dialog}
      </>
    );
  }

  return (
    <>
      <TooltipProvider delayDuration={120}>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex">{badge}</span>
          </TooltipTrigger>
          <TooltipContent>
            {ADVANCE_REQUISITION_TOOLTIP[status as string]}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {dialog}
    </>
  );
};

const StatusColumnCell = ({ row }: { row: AppRow<Requisition> }) => (
  <div
    className="flex flex-col items-center gap-1.5 max-md:gap-3 w-full"
    onClick={(e) => e.stopPropagation()}
  >
    <StatusCell requisition={row.original} />

    {/* El borrador propio se apila bajo el estado: es lo que el comprador
        dejó a medio hacer sobre esta solicitud. */}
    {row.original.my_quote_draft && (
      <QuoteDraftBadge draft={row.original.my_quote_draft} />
    )}
  </div>
);

const ActionsColumnCell = ({ row }: { row: AppRow<Requisition> }) => (
  <div
    className="flex justify-center w-full"
    onClick={(e) => e.stopPropagation()}
  >
    <RequisitionsDropdownActions req={row.original} />
  </div>
);

// Componentes de módulo y no flechas dentro de las columnas: React identifica
// un componente por su función, así que una flecha nueva desmontaría la celda
// y borraría su estado. Lo que antes entraba por parámetros se lee aquí.
const OrderNumberColumnCell = ({ row }: { row: AppRow<Requisition> }) => {
  const { selectedCompany } = useCompanyStore();

  return (
    <div className="flex justify-center w-full">
      <Link
        href={`/${selectedCompany?.slug}/compras/requisiciones_generales/${row.original.order_number}`}
        className="whitespace-nowrap text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-primary transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        {row.original.order_number}
      </Link>
    </div>
  );
};

const PreviewColumnCell = ({ row }: { row: AppRow<Requisition> }) => {
  const onPreview = useRequisitionPreview();
  const selectedPreviewId = useRequisitionPreviewSelectedId();

  return (
    <PreviewRowButton
      active={selectedPreviewId === row.original.id}
      onClick={() => onPreview?.(row.original)}
      tooltip="Vista previa de la solicitud"
    />
  );
};

const SubmissionDateColumnCell = ({ row }: { row: AppRow<Requisition> }) => {
  const timeZone = useCompanyTimezone();

  return (
    <div className="flex justify-center w-full">
      <span className="text-sm text-slate-600 dark:text-slate-300 text-center font-medium">
        {formatInstant(row.original.submission_date, timeZone, "short")}
      </span>
    </div>
  );
};

export const columns: AppColumnDef<Requisition>[] = [
  {
    id: "expander",
    size: 36,
    meta: { title: "cotizaciones asociadas" },
    header: () => null,
    cell: ({ row }) => {
      const canExpand = row.getCanExpand();
      return (
        <div className="flex justify-center w-full">
          {canExpand ? (
            <ChevronRight
              className={cn(
                "size-3.5 text-muted-foreground/50 transition-transform duration-150",
                row.getIsExpanded() && "rotate-90 text-primary",
              )}
            />
          ) : (
            <div className="size-3.5" />
          )}
        </div>
      );
    },
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "order_number",
    size: 185,
    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Nro. Req." />
      </div>
    ),
    meta: {
      title: "Nro. Req.",
    },
    cell: OrderNumberColumnCell,
  },
  {
    accessorKey: "requested_by",
    size: 180,
    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Solicitado por" />
      </div>
    ),
    meta: {
      title: "Solicitado por",
      mobileOrder: 1,
    },
    cell: ({ row }) => (
      <div className="flex justify-center w-full">
        <span className="text-center text-sm font-semibold text-slate-700 wrap-anywhere dark:text-slate-200">
          {row.original.requested_by ?? "—"}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "status",
    size: 145,
    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          column={column}
          title="Estado"
          filterOptions={STATUS_FILTER_OPTIONS}
        />
      </div>
    ),
    meta: {
      title: "Estado",
      mobileOrder: 3,
    },
    cell: StatusColumnCell,
  },
  {
    id: "preview",
    size: 108,
    header: () => null,
    meta: {
      mobileOrder: 4,
    },
    cell: PreviewColumnCell,
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "justification",
    size: 340,
    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Justificación" />
      </div>
    ),
    meta: {
      title: "Justificación",
      mobileOrder: 5,
      mobile: "wide",
    },
    cell: ({ row }) => (
      <div className="flex justify-center w-full">
        <p className="line-clamp-2 max-w-100 text-center text-sm leading-snug text-slate-600 wrap-anywhere dark:text-slate-300">
          {row.original.justification ?? "—"}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "submission_date",
    size: 165,
    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          dateRangeFilter
          column={column}
          title="Fecha de Creación"
        />
      </div>
    ),
    meta: {
      title: "Fecha de Creación",
      mobileOrder: 2,
    },
    cell: SubmissionDateColumnCell,
  },
  {
    id: "actions",
    size: 80,
    enableSorting: false,
    enableHiding: false,
    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader column={column} title="Acciones" />
      </div>
    ),
    meta: {
      title: "Acciones",
      sticky: "right",
    },
    cell: ActionsColumnCell,
  },
];
