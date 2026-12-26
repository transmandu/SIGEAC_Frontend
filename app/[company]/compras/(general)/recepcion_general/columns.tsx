"use client";

import Link from "next/link";
import { type AppColumnDef, type AppRow } from "@/lib/table";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { Badge } from "@/components/ui/badge";
import {
  DataTableColumnHeader,
  dateRangeFilterFn,
  exactOptionFilterFn,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { formatInstant } from "@/lib/date";
import type { GeneralArticleIntake } from "@/types/purchase";
import { fullName } from "@/lib/person-name";
import { ConfirmationColumnCell } from "./_components/ConfirmationColumnCell";
import { EditIntakeButton } from "./_components/EditIntakeButton";

// La solicitud de compra de origen: lleva a su detalle.
const RequisitionLink = ({ orderNumber }: { orderNumber: string }) => {
  const { selectedCompany } = useCompanyStore();

  return (
    <Link
      href={`/${selectedCompany?.slug}/compras/requisiciones_generales/${orderNumber}`}
      className="text-[13px] text-slate-700 transition-colors hover:text-primary dark:text-slate-300"
      onClick={(e) => e.stopPropagation()}
    >
      {orderNumber}
    </Link>
  );
};

const ActionsColumnCell = ({ row }: { row: AppRow<GeneralArticleIntake> }) => (
  <div className="flex justify-center w-full">
    <EditIntakeButton intake={row.original} />
  </div>
);

// Componentes de módulo y no flechas dentro de las columnas: React identifica
// un componente por su función, así que una flecha nueva desmontaría la celda
// y borraría su estado. Lo que antes entraba por parámetros se lee aquí.
const ArrivedAtColumnCell = ({
  row,
}: {
  row: AppRow<GeneralArticleIntake>;
}) => {
  const timeZone = useCompanyTimezone();

  const { arrived_at } = row.original;

  return (
    <div className="flex justify-center w-full">
      <span className="text-[13px] text-slate-700 dark:text-slate-300">
        {arrived_at ? formatInstant(arrived_at, timeZone, "dateTime") : "—"}
      </span>
    </div>
  );
};

export const columns: AppColumnDef<GeneralArticleIntake>[] = [
  {
    accessorKey: "description",
    size: 300,
    meta: { title: "Artículo", mobile: "wide" },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Artículo" />
      </div>
    ),

    cell: ({ row }) => {
      const { description, brand_model, variant_type } = row.original;

      return (
        <div className="flex w-full justify-start">
          <div className="space-y-1 min-w-0">
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {description}
            </span>

            {(brand_model || variant_type) && (
              <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                {brand_model && <span>{brand_model}</span>}
                {brand_model && variant_type && <span>·</span>}
                {variant_type && <span>{variant_type}</span>}
              </div>
            )}
          </div>
        </div>
      );
    },
  },

  {
    accessorKey: "quantity",
    size: 140,
    meta: { title: "Cantidad" },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader column={column} title="Cantidad" />
      </div>
    ),

    cell: ({ row }) => {
      const { quantity, unit } = row.original;

      return (
        <div className="flex w-full flex-col items-center gap-0.5 leading-tight">
          <span className="text-sm font-semibold tabular-nums">{quantity}</span>
          {unit?.label && (
            <span className="max-w-full text-center text-xs text-slate-600 dark:text-slate-300">
              {unit.label}
            </span>
          )}
        </div>
      );
    },
  },

  {
    id: "purchase_order",
    accessorFn: (row) =>
      row.purchase_order?.quote_order?.requisition_order?.order_number ?? "",
    size: 180,
    meta: { title: "Solicitud de Compra" },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          filter
          column={column}
          title="Solicitud de Compra"
        />
      </div>
    ),

    cell: ({ row }) => {
      const orderNumber =
        row.original.purchase_order?.quote_order?.requisition_order
          ?.order_number;

      return (
        <div className="flex justify-center w-full">
          {orderNumber ? (
            <RequisitionLink orderNumber={orderNumber} />
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          )}
        </div>
      );
    },
  },

  {
    accessorKey: "arrived_at",
    filterFn: dateRangeFilterFn,
    size: 180,
    meta: { title: "Llegada" },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          dateRangeFilter
          column={column}
          title="Llegada"
        />
      </div>
    ),

    cell: ArrivedAtColumnCell,
  },

  {
    accessorKey: "registered_by",
    size: 180,
    meta: { title: "Entrega" },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Entrega" />
      </div>
    ),

    cell: ({ row }) => {
      const { registered_by, handed_to_employee } = row.original;

      return (
        <div className="flex w-full flex-col items-center text-center">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Por:
          </span>
          <span className="text-[13px] text-slate-700 dark:text-slate-300">
            {registered_by}
          </span>
          {handed_to_employee && (
            <>
              <span className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                A:
              </span>
              <span className="text-[13px] text-slate-700 dark:text-slate-300">
                {fullName(handed_to_employee)}
              </span>
            </>
          )}
        </div>
      );
    },
  },

  {
    accessorKey: "status",
    filterFn: exactOptionFilterFn,
    size: 160,
    meta: { title: "Estado" },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          column={column}
          title="Estado"
          filterOptions={
            [
              { value: "PENDING", label: "Pendiente" },
              { value: "REJECTED", label: "Rechazada" },
              { value: "DELIVERED", label: "Entregada" },
              { value: "CONFIRMED", label: "Confirmada" },
            ] satisfies FilterOption[]
          }
        />
      </div>
    ),

    cell: ({ row }) => {
      const { status } = row.original;
      const isPending = status === "PENDING";
      const isRejected = status === "REJECTED";
      const isDelivered = status === "DELIVERED";

      return (
        <div className="flex justify-center w-full">
          <Badge
            variant="outline"
            className={cn(
              "whitespace-nowrap rounded-md border h-6 px-2.5 text-xs font-medium transition-colors duration-150 cursor-default",
              isPending
                ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                : isRejected
                  ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
                  : isDelivered
                    ? "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
            )}
          >
            {isPending
              ? "Pendiente"
              : isRejected
                ? "Rechazada"
                : isDelivered
                  ? "Entregada"
                  : "Confirmada"}
          </Badge>
        </div>
      );
    },
  },

  {
    accessorKey: "confirmed_by",
    size: 200,
    meta: { title: "Confirmación" },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Confirmación" />
      </div>
    ),

    cell: ConfirmationColumnCell,
  },

  {
    id: "actions",
    size: 80,

    header: () => (
      <div className="flex justify-center w-full text-xs font-medium">
        Acciones
      </div>
    ),

    cell: ActionsColumnCell,
  },
];
