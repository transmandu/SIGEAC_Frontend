"use client";

import { type AppColumnDef, type AppRow } from "@/lib/table";
import {
  usePurchaseOrderPreview,
  usePurchaseOrderPreviewSelectedId,
} from "@/components/side-panels/PurchaseOrderSplitView";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  DataTableColumnHeader,
  dateRangeFilterFn,
  exactOptionFilterFn,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import type { PurchaseOrder } from "@/types/purchase";
import FormattedInstant from "@/components/misc/FormattedInstant";
import Link from "next/link";
import PurchaseOrderDropdownActions from "@/components/dropdowns/mantenimiento/compras/PurchaseOrderDropdownActions";
import { Loader2, Package } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useRegisterGeneralArticlesDelivery } from "@/actions/mantenimiento/compras/ordenes_compras/actions";
import RegisterGeneralArticlesDeliveryDialog from "./_components/RegisterGeneralArticlesDeliveryDialog";
import { PreviewRowButton } from "@/app/[company]/compras/_components/PreviewRowButton";

const ArticlesCountAction = ({
  po,
  company,
}: {
  po: PurchaseOrder;
  company?: string;
}) => {
  const [open, setOpen] = useState(false);
  const { registerGeneralArticlesDelivery } =
    useRegisterGeneralArticlesDelivery();
  const { user } = useAuth();

  const canRegister = useMemo(
    () =>
      (user?.roles ?? []).some(
        (r) => r.name === "ASISTENTE_COMPRAS" || r.name === "SUPERUSER",
      ),
    [user?.roles],
  );

  const count =
    (po.article_purchase_order?.length ?? 0) +
    (po.general_article_purchase_order?.length ?? 0);

  const isEmpty = count === 0;
  const generalArticles = po.general_article_purchase_order ?? [];
  // Elegible si nunca se registró entrega o si la entrada fue rechazada por
  // almacén y debe volver a entregarse (ver RegisterGeneralArticlesDeliveryDialog).
  const pendingGeneralArticles = generalArticles.filter(
    (item) =>
      !item.general_article_intake ||
      item.general_article_intake.status === "REJECTED",
  );
  const hasGeneralArticles = generalArticles.length > 0;
  const hasPendingDelivery = pendingGeneralArticles.length > 0;
  const canRegisterDelivery = hasGeneralArticles && !!company && canRegister;

  const badge = (
    <div
      className={cn(
        "relative inline-grid h-9 min-w-28 shrink-0 grid-flow-col place-content-center place-items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/90 bg-muted/35 px-2.5 text-xs text-slate-700 tabular-nums transition-all duration-150 select-none dark:border-slate-700/70 dark:bg-slate-800/60 dark:text-slate-200",
        canRegisterDelivery &&
          hasPendingDelivery &&
          "cursor-pointer hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-[0.98] dark:hover:border-primary/45 dark:hover:bg-primary/10",
      )}
    >
      {hasPendingDelivery && !registerGeneralArticlesDelivery.isPending && (
        <span className="pointer-events-none absolute inset-0 rounded-lg animate-[glow-pulse_6s_ease-in-out_infinite]" />
      )}

      {registerGeneralArticlesDelivery.isPending ? (
        <Loader2 className="size-3.5 shrink-0 animate-spin" />
      ) : (
        <Package className="size-3.5 shrink-0 text-muted-foreground" />
      )}

      <span className="font-semibold">{isEmpty ? "0" : count}</span>
      <span className="text-muted-foreground">
        {count === 1 ? "artículo" : "artículos"}
      </span>
    </div>
  );

  if (!canRegisterDelivery) {
    return badge;
  }

  const handleTriggerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (registerGeneralArticlesDelivery.isPending) return;

    if (!hasPendingDelivery) {
      toast.info("Ya se registró la entrega", {
        description:
          "Todos los artículos de esta orden de compra ya fueron entregados.",
      });
      return;
    }

    setOpen(true);
  };

  return (
    <>
      <TooltipProvider delayDuration={120}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              disabled={registerGeneralArticlesDelivery.isPending}
              onClick={handleTriggerClick}
              className="inline-flex disabled:opacity-60"
            >
              {badge}
            </button>
          </TooltipTrigger>
          <TooltipContent>
            {hasPendingDelivery
              ? "Registrar la entrega de los artículos generales de esta orden"
              : "Todos los artículos ya fueron entregados"}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {company && (
        <RegisterGeneralArticlesDeliveryDialog
          key={open ? "open" : "closed"}
          po={po}
          company={company}
          open={open}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
};

const ArticlesColumnCell = ({ row }: { row: AppRow<PurchaseOrder> }) => {
  const { selectedCompany } = useCompanyStore();

  return (
    <div
      className="flex justify-center w-full"
      onClick={(e) => e.stopPropagation()}
    >
      <ArticlesCountAction po={row.original} company={selectedCompany?.slug} />
    </div>
  );
};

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
        href={`/${selectedCompany?.slug}/compras/ordenes_compra_generales/${row.original.order_number}`}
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
        href={`/${selectedCompany?.slug}/compras/cotizaciones_generales/${row.original.quote_order?.quote_number}`}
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
    id: "retailer",
    accessorFn: (row) => row.retailer?.name ?? "",
    size: 210,

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Comercio" />
      </div>
    ),

    meta: {
      title: "Comercio",
      mobileOrder: 1,
    },

    cell: ({ row }) => {
      const name = row.original.retailer?.name;

      if (!name) {
        return (
          <div className="flex justify-center w-full">
            <span className="text-sm text-muted-foreground">N/A</span>
          </div>
        );
      }

      return (
        <div className="flex justify-center w-full min-w-0">
          <span className="block w-full max-w-55 whitespace-normal wrap-break-word text-center text-sm font-medium text-slate-700 dark:text-slate-200">
            {name}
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

    cell: ArticlesColumnCell,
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

    cell: ({ row }) => {
      const date = row.original.purchase_date;

      return (
        <div className="flex justify-center w-full">
          <span className="text-sm text-slate-600 dark:text-slate-300 text-center font-medium">
            <FormattedInstant value={date} format="dd MMM yyyy" />
          </span>
        </div>
      );
    },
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
