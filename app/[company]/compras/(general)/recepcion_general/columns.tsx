"use client";

import Link from "next/link";
import { useState } from "react";
import { type AppColumnDef, type AppRow } from "@/lib/table";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DataTableColumnHeader,
  dateRangeFilterFn,
  exactOptionFilterFn,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import axiosInstance from "@/lib/axios";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { formatInstant } from "@/lib/date";
import {
  Building2,
  FileText,
  Handshake,
  Loader2,
  Pencil,
  User,
  UserCog,
  Warehouse,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import EditIntakeDialog from "./_components/EditIntakeDialog";
import type { GeneralArticleIntake } from "@/types/purchase";
import { notifyError } from "@/lib/notify-error";
import { fullName } from "@/lib/person-name";

// Destino del intake, derivado de cuál referencia venga poblada (excluyentes
// entre sí): almacén para el flujo normal, o la entidad de una entrega directa.
const getDestination = (intake: GeneralArticleIntake) => {
  if (intake.warehouse) {
    return { label: intake.warehouse.name, type: "Almacén", Icon: Warehouse };
  }
  if (intake.department) {
    return {
      label: intake.department.name,
      type: "Departamento",
      Icon: Building2,
    };
  }
  if (intake.employee) {
    return {
      label: fullName(intake.employee),
      type: "Empleado",
      Icon: User,
    };
  }
  if (intake.authorized_employee) {
    return {
      label: intake.authorized_employee.full_name,
      type: "Solicitante externo",
      Icon: UserCog,
    };
  }
  if (intake.third_party) {
    return { label: intake.third_party.name, type: "Tercero", Icon: Handshake };
  }
  return null;
};

// Botón azul de la Nota de Entrega: comprobante de una entrega directa (el
// intake nunca pasó por almacén, así que este PDF es su único soporte).
const DeliveryNoteButton = ({ intake }: { intake: GeneralArticleIntake }) => {
  const { selectedCompany } = useCompanyStore();
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!selectedCompany?.slug || downloading) return;
    setDownloading(true);

    try {
      const res = await axiosInstance.get(
        `/${selectedCompany.slug}/general-article-intakes/${intake.id}/delivery-note-pdf`,
        { responseType: "blob" },
      );

      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nota_entrega_${intake.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 100);
    } catch (error) {
      notifyError(error, { action: "descargar la nota de entrega" });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          onClick={handleDownload}
          disabled={downloading}
          className="
            size-8 rounded-lg
            border-blue-500/30 bg-blue-500/10 text-blue-700
            hover:bg-blue-500/20 hover:text-blue-800
            dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-300
            dark:hover:bg-blue-400/20 dark:hover:text-blue-200
          "
        >
          {downloading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <FileText className="size-4" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>Descargar Nota de Entrega</TooltipContent>
    </Tooltip>
  );
};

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

// Corrección administrativa del registro (fechas mal cargadas, sobre todo).
// Solo SUPERUSER, pero para él aparece en TODA fila: cualquier estado, almacén
// o entrega directa. El backend repite el gate en la ruta.
const EditIntakeButton = ({ intake }: { intake: GeneralArticleIntake }) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const isSuperUser = (user?.roles?.map((role) => role.name) || []).includes(
    "SUPERUSER",
  );

  if (!isSuperUser) return null;

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setOpen(true)}
            className="
              size-8 rounded-lg
              border-amber-500/30 bg-amber-500/10 text-amber-700
              hover:bg-amber-500/20 hover:text-amber-800
              dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300
              dark:hover:bg-amber-400/20 dark:hover:text-amber-200
            "
          >
            <Pencil className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Corregir recepción</TooltipContent>
      </Tooltip>

      {open && (
        <EditIntakeDialog intake={intake} open={open} onOpenChange={setOpen} />
      )}
    </>
  );
};

const ConfirmationColumnCell = ({
  row,
}: {
  row: AppRow<GeneralArticleIntake>;
}) => {
  const timeZone = useCompanyTimezone();

  const {
    status,
    confirmed_by,
    confirmed_at,
    rejected_by,
    rejected_at,
    rejection_reason,
  } = row.original;

  if (status === "DELIVERED") {
    const destination = getDestination(row.original);

    return (
      <div className="flex flex-col items-center justify-center gap-1.5 w-full">
        <span className="text-xs text-slate-600 dark:text-slate-300 text-center leading-snug">
          Entrega directa
          <br />
          <span className="text-slate-500 dark:text-slate-400">
            {destination?.label ?? "Sin paso por almacén"}
          </span>
        </span>
        <DeliveryNoteButton intake={row.original} />
      </div>
    );
  }

  if (status === "PENDING") {
    return (
      <div className="flex justify-center w-full">
        <span className="text-muted-foreground/60 text-xs">—</span>
      </div>
    );
  }

  if (status === "REJECTED") {
    return (
      <div className="flex justify-center w-full">
        <span className="text-xs text-slate-600 dark:text-slate-300 text-center leading-snug">
          Rechazado por:
          <br />
          <span className=" font-medium">{rejected_by}</span>
          {rejected_at && (
            <>
              <br />
              El {formatInstant(rejected_at, timeZone, "dateTime")}
            </>
          )}
          {rejection_reason && (
            <>
              <br />
              <span className="italic text-red-700 dark:text-red-300">
                “{rejection_reason}”
              </span>
            </>
          )}
        </span>
      </div>
    );
  }

  return (
    <div className="flex justify-center w-full">
      <span className="text-xs text-slate-600 dark:text-slate-300 text-center leading-snug">
        Confirmado por:
        <br />
        <span className=" font-medium">{confirmed_by}</span>
        {confirmed_at && (
          <>
            <br />
            El {formatInstant(confirmed_at, timeZone, "dateTime")}
          </>
        )}
      </span>
    </div>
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
