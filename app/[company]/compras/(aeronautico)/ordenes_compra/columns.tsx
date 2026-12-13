"use client";

import { type AppColumnDef, type AppRow } from "@/lib/table";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  usePurchaseOrderPreview,
  usePurchaseOrderPreviewSelectedId,
} from "@/components/side-panels/PurchaseOrderSplitView";
import {
  DataTableColumnHeader,
  dateRangeFilterFn,
  exactOptionFilterFn,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { PurchaseOrder } from "@/types/purchase";
import FormattedInstant from "@/components/misc/FormattedInstant";
import Link from "next/link";
import PurchaseOrderDropdownActions from "@/components/dropdowns/mantenimiento/compras/PurchaseOrderDropdownActions";
import { PreviewRowButton } from "@/app/[company]/compras/_components/PreviewRowButton";
import { Package } from "lucide-react";

const ActionsColumnCell = ({ row }: { row: AppRow<PurchaseOrder> }) => (
  <div
    className="flex justify-center w-full"
    onClick={(e) => e.stopPropagation()}
  >
    <PurchaseOrderDropdownActions po={row.original} />
  </div>
);

const PO_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente",
  PAID: "Pagada",
  COMPLETED: "Completada",
};

const PO_STATUS_OPTIONS: FilterOption[] = [
  { value: "PENDING", label: "Pendiente" },
  { value: "PAID", label: "Pagada" },
  { value: "COMPLETED", label: "Completada" },
];

// Componentes de módulo y no flechas dentro de las columnas: React identifica
// un componente por su función, así que una flecha nueva desmontaría la celda
// y borraría su estado. Lo que antes entraba por parámetros se lee aquí.
const OrderNumberColumnCell = ({ row }: { row: AppRow<PurchaseOrder> }) => {
  const { selectedCompany } = useCompanyStore();

  return (
    <div className="flex justify-center w-full">
      <Link
        href={`/${selectedCompany?.slug}/compras/ordenes_compra/${row.original.order_number}`}
        onClick={(e) => e.stopPropagation()}
        className="whitespace-nowrap text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-primary transition-colors"
      >
        {row.original.order_number}
      </Link>
    </div>
  );
};

const PreviewColumnCell = ({ row }: { row: AppRow<PurchaseOrder> }) => {
  const onPreview = usePurchaseOrderPreview();
  const selectedPreviewId = usePurchaseOrderPreviewSelectedId();

  return (
    <PreviewRowButton
      active={selectedPreviewId === row.original.id}
      onClick={() => onPreview?.(row.original)}
      tooltip="Vista previa de la orden de compra"
    />
  );
};

const QuoteOrderColumnCell = ({ row }: { row: AppRow<PurchaseOrder> }) => {
  const { selectedCompany } = useCompanyStore();

  return (
    <div className="flex justify-center w-full">
      <Link
        href={`/${selectedCompany?.slug}/compras/cotizaciones/${row.original.quote_order?.quote_number}`}
        onClick={(e) => e.stopPropagation()}
        className="whitespace-nowrap text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-400 hover:underline underline-offset-4 decoration-1"
      >
        {row.original.quote_order?.quote_number ?? "—"}
      </Link>
    </div>
  );
};

export const columns: AppColumnDef<PurchaseOrder>[] = [
  {
    accessorKey: "order_number",
    size: 190,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Nro. Orden" />
      </div>
    ),

    meta: {
      title: "Nro. Orden",
    },

    cell: OrderNumberColumnCell,
  },

  {
    id: "quote_order",
    accessorFn: (row) => row.quote_order?.quote_number ?? "",
    size: 190,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Cotización" />
      </div>
    ),

    meta: {
      title: "Cotización",
      mobileOrder: 6,
      mobile: "wide",
    },

    cell: QuoteOrderColumnCell,
  },

  {
    id: "vendor",
    accessorFn: (row) => row.vendor?.name ?? "",
    size: 190,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Proveedor" />
      </div>
    ),

    meta: {
      title: "Proveedor",
      mobileOrder: 1,
    },

    cell: ({ row }) => {
      const name = row.original.vendor?.name;

      return (
        <div className="flex justify-center w-full">
          <span
            className={cn(
              "text-sm text-center",
              name
                ? "font-medium text-slate-700 dark:text-slate-200"
                : "text-muted-foreground",
            )}
          >
            {name ?? "N/A"}
          </span>
        </div>
      );
    },
  },

  {
    accessorKey: "status",
    filterFn: exactOptionFilterFn,
    size: 150,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          column={column}
          title="Estado"
          filterOptions={PO_STATUS_OPTIONS}
        />
      </div>
    ),

    meta: {
      title: "Estado",
      mobileOrder: 3,
    },

    cell: ({ row }) => {
      const status = row.original.status;

      const completed = status === "COMPLETED";
      const paid = status === "PAID";

      return (
        <div className="flex justify-center w-full">
          <Badge
            className={cn(
              "relative flex w-32 shrink-0 flex-col items-center justify-center rounded-md border px-2 py-1 text-xs leading-tight transition-colors duration-150 cursor-default hover:scale-100 hover:translate-y-0 select-none",
              paid &&
                "border-yellow-500/35 bg-yellow-500/10 text-yellow-700 dark:border-yellow-400/35 dark:bg-yellow-400/12 dark:text-yellow-300",
              completed &&
                "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300",
              !paid &&
                !completed &&
                "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:border-rose-400/35 dark:bg-rose-400/12 dark:text-rose-300",
            )}
          >
            <span className="font-medium opacity-75">Orden de compra</span>
            <span className="whitespace-nowrap font-semibold">
              {PO_STATUS_LABELS[status] ?? status}
            </span>
          </Badge>
        </div>
      );
    },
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
    id: "articles",
    accessorFn: (row) =>
      (row.article_purchase_order?.length ?? 0) +
      (row.general_article_purchase_order?.length ?? 0),
    size: 145,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader column={column} title="Artículos" />
      </div>
    ),

    meta: {
      title: "Artículos",
      mobileOrder: 5,
    },

    cell: ({ row }) => {
      const count =
        (row.original.article_purchase_order?.length ?? 0) +
        (row.original.general_article_purchase_order?.length ?? 0);

      return (
        <div className="flex justify-center w-full">
          <div className="inline-grid h-9 min-w-28 shrink-0 grid-flow-col place-content-center place-items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/80 bg-muted/30 px-2.5 text-xs text-slate-700 tabular-nums select-none dark:border-slate-700/60 dark:bg-slate-800/50 dark:text-slate-200">
            <Package className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="font-semibold">{count}</span>
            <span className="text-muted-foreground">
              {count === 1 ? "artículo" : "artículos"}
            </span>
          </div>
        </div>
      );
    },
  },

  {
    accessorKey: "purchase_date",
    filterFn: dateRangeFilterFn,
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

    cell: ({ row }) => (
      <div className="flex justify-center w-full">
        <span className="text-sm text-slate-600 dark:text-slate-300 text-center font-medium">
          <FormattedInstant
            value={row.original.purchase_date}
            format="dd MMM yyyy"
          />
        </span>
      </div>
    ),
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
