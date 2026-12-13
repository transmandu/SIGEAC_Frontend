"use client";

import { type AppColumnDef, type AppRow } from "@/lib/table";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import {
  useQuotePreview,
  useQuotePreviewSelectedId,
} from "@/components/side-panels/QuoteSplitView";

import {
  DataTableColumnHeader,
  dateRangeFilterFn,
  exactOptionFilterFn,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import QuoteDropdownActions from "@/components/dropdowns/mantenimiento/compras/QuoteDropdownActions";

import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import { Truck } from "lucide-react";

import type { Quote } from "@/types/purchase";

import Link from "next/link";
import { PreviewRowButton } from "@/app/[company]/compras/_components/PreviewRowButton";
import { formatInstant } from "@/lib/date";

const ActionsColumnCell = ({ row }: { row: AppRow<Quote> }) => (
  <div className="flex justify-center w-full">
    <QuoteDropdownActions quote={row.original} />
  </div>
);

const QUOTE_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente",
  APPROVED: "Aprobada",
  REJECTED: "Rechazada",
};

const QUOTE_STATUS_OPTIONS: FilterOption[] = [
  { value: "PENDING", label: "Pendiente" },
  { value: "APPROVED", label: "Aprobada" },
  { value: "REJECTED", label: "Rechazada" },
];

// Componentes de módulo y no flechas dentro de las columnas: React identifica
// un componente por su función, así que una flecha nueva desmontaría la celda
// y borraría su estado. Lo que antes entraba por parámetros se lee aquí.
const QuoteNumberColumnCell = ({ row }: { row: AppRow<Quote> }) => {
  const { selectedCompany } = useCompanyStore();

  return (
    <div className="flex justify-center w-full">
      <Link
        href={`/${selectedCompany?.slug}/compras/cotizaciones/${row.original.quote_number}`}
        className="whitespace-nowrap text-sm font-semibold text-slate-700 dark:text-slate-200 text-center hover:text-primary transition-colors"
      >
        {row.original.quote_number}
      </Link>
    </div>
  );
};

const RequisitionOrderColumnCell = ({ row }: { row: AppRow<Quote> }) => {
  const { selectedCompany } = useCompanyStore();

  return (
    <div className="flex justify-center w-full">
      <Link
        href={`/${selectedCompany?.slug}/compras/requisiciones/${row.original.requisition_order?.order_number}`}
        className="whitespace-nowrap text-sm text-slate-600 dark:text-slate-300 text-center hover:text-slate-900 dark:hover:text-slate-400 hover:underline underline-offset-4 decoration-1"
      >
        {row.original.requisition_order?.order_number ?? "N/A"}
      </Link>
    </div>
  );
};

const QuoteDateColumnCell = ({ row }: { row: AppRow<Quote> }) => {
  const timeZone = useCompanyTimezone();

  return (
    <div className="flex justify-center w-full">
      <span className="text-sm text-slate-600 dark:text-slate-300 text-center font-medium">
        {formatInstant(row.original.quote_date, timeZone, "short")}
      </span>
    </div>
  );
};

const PreviewColumnCell = ({ row }: { row: AppRow<Quote> }) => {
  const onPreview = useQuotePreview();
  const selectedPreviewId = useQuotePreviewSelectedId();

  return (
    <PreviewRowButton
      active={selectedPreviewId === row.original.id}
      onClick={() => onPreview?.(row.original)}
      tooltip="Vista previa de la cotización"
    />
  );
};

export const columns: AppColumnDef<Quote>[] = [
  {
    accessorKey: "quote_number",
    size: 190,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Nro. Cotización" />
      </div>
    ),

    meta: {
      title: "Nro. Cotización",
    },

    cell: QuoteNumberColumnCell,
  },

  {
    id: "requisition_order",
    accessorFn: (row) => row.requisition_order?.order_number ?? "",
    size: 190,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          filter
          column={column}
          title="Nro. Requisición"
        />
      </div>
    ),

    meta: {
      title: "Nro. Requisición",
      mobileOrder: 5,
    },

    cell: RequisitionOrderColumnCell,
  },

  {
    id: "vendor",
    accessorFn: (row) =>
      Array.from(
        new Set(
          [
            row.vendor?.name,
            ...(row.article_quote_order?.map((a) => a.vendor?.name) ?? []),
          ].filter((name): name is string => !!name),
        ),
      ).join(", "),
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
      const quote = row.original;

      const vendorNames = Array.from(
        new Set(
          [
            quote.vendor?.name,
            ...(quote.article_quote_order?.map((a) => a.vendor?.name) ?? []),
          ].filter((name): name is string => !!name),
        ),
      );

      if (vendorNames.length === 0) {
        return (
          <div className="flex justify-center w-full">
            <span
              className="
                text-sm font-medium
                text-slate-700 dark:text-slate-200
                text-center
              "
            >
              N/A
            </span>
          </div>
        );
      }

      if (vendorNames.length === 1) {
        return (
          <div className="flex justify-center w-full">
            <span
              className="
                text-sm font-medium
                text-slate-700 dark:text-slate-200
                text-center
              "
            >
              {vendorNames[0]}
            </span>
          </div>
        );
      }

      return (
        <div className="flex justify-center w-full">
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                onClick={(e) => e.stopPropagation()}
                className="
                  inline-flex items-center gap-1.5
                  rounded-md border h-6 px-2.5 text-xs font-medium transition-colors duration-150
                  border-slate-500/30 bg-slate-500/10
                  text-slate-700 dark:text-slate-300
                  hover:bg-slate-500/15 dark:hover:text-slate-200
                "
              >
                <Truck className="size-3" />
                {vendorNames.length} PROVEEDORES
              </button>
            </PopoverTrigger>

            <PopoverContent align="center" className="w-56 p-2">
              <span className="block px-1 pb-1.5 text-xs font-medium text-muted-foreground select-none">
                Proveedores
              </span>

              <div className="space-y-0.5">
                {vendorNames.map((name) => (
                  <div
                    key={name}
                    className="
                      flex items-start gap-2 rounded-md px-2 py-1
                      text-sm text-slate-700 dark:text-slate-200
                    "
                  >
                    <Truck className="size-3.5 mt-0.5 text-muted-foreground/50 shrink-0" />
                    <span className="wrap-break-word">{name}</span>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      );
    },
  },

  {
    accessorKey: "status",
    filterFn: exactOptionFilterFn,
    size: 145,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          column={column}
          title="Estado"
          filterOptions={QUOTE_STATUS_OPTIONS}
        />
      </div>
    ),

    meta: {
      title: "Estado",
      mobileOrder: 3,
    },

    cell: ({ row }) => {
      const status = row.original.status;

      const pending = status === "PENDING";
      const approved = status === "APPROVED";

      return (
        <div className="flex justify-center w-full">
          <Badge
            className={cn(
              "relative flex w-28 shrink-0 flex-col items-center justify-center rounded-md border px-2 py-1 text-xs leading-tight transition-colors duration-150 cursor-default hover:scale-100 hover:translate-y-0 select-none",
              pending &&
                "border-yellow-500/35 bg-yellow-500/10 text-yellow-700 dark:border-yellow-400/35 dark:bg-yellow-400/12 dark:text-yellow-300",
              approved &&
                "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300",
              !pending &&
                !approved &&
                "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:border-rose-400/35 dark:bg-rose-400/12 dark:text-rose-300",
            )}
          >
            <span className="font-medium opacity-75">Cotización</span>
            <span className="whitespace-nowrap font-semibold">
              {QUOTE_STATUS_LABELS[status] ?? status?.toUpperCase?.() ?? "N/A"}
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
    accessorKey: "quote_date",
    filterFn: dateRangeFilterFn,
    size: 165,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          dateRangeFilter
          column={column}
          title="Fecha de Cotización"
        />
      </div>
    ),

    meta: {
      title: "Fecha de Cotización",
      mobileOrder: 2,
    },

    cell: QuoteDateColumnCell,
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
