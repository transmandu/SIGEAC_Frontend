"use client";

import { type AppColumnDef, type AppRow } from "@/lib/table";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { ChevronRight, FileWarning, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DataTableColumnHeader,
  dateRangeFilterFn,
  exactOptionFilterFn,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import CopyPartNumberButton from "@/components/misc/CopyPartNumberButton";
import { isReadyForIncoming } from "@/lib/incoming-readiness";
import { cn, toAltPartNumbers } from "@/lib/utils";
import type { TransitArticle } from "@/types/purchase";
import { formatCalendarDate, formatInstant } from "@/lib/date";
import { EditTransitArticleAction } from "./_components/EditTransitArticleAction";
import { TransitActionButton } from "./_components/TransitActionButton";
import { TransitUpdatesAction } from "./_components/TransitUpdatesAction";

const EditAndLogColumnCell = ({ row }: { row: AppRow<TransitArticle> }) => (
  <div
    className="flex justify-center w-full gap-0.5"
    onClick={(e) => e.stopPropagation()}
  >
    <EditTransitArticleAction article={row.original} />
    <TransitUpdatesAction article={row.original} />
  </div>
);

const ActionsColumnCell = ({ row }: { row: AppRow<TransitArticle> }) => (
  <div
    className="flex justify-center w-full"
    onClick={(e) => e.stopPropagation()}
  >
    <TransitActionButton article={row.original} />
  </div>
);

// Componentes de módulo y no flechas dentro de las columnas: React identifica
// un componente por su función, así que una flecha nueva desmontaría la celda
// y borraría su estado. Lo que antes entraba por parámetros se lee aquí.
const StatusDateColumnCell = ({ row }: { row: AppRow<TransitArticle> }) => {
  const timeZone = useCompanyTimezone();

  const status = row.original.status?.toUpperCase();
  const isTransit = status === "TRANSIT";
  const isReception = status === "RECEPTION";

  // En tránsito se fecha por la entrada al estado: `created_at` no viaja
  // (el modelo lo oculta) y la columna quedaba siempre vacía.
  const date = isTransit
    ? row.original.status_since
    : isReception
      ? row.original.reception_date
      : null;

  const label = isTransit
    ? "Está en tránsito"
    : isReception
      ? "Está en recepción"
      : null;

  // status_since es un instante (se convierte a la zona de la compañía) y
  // reception_date una fecha de calendario (se muestra tal cual). Antes se
  // partía el string por "-", lo que reventaba con un ISO completo.
  const formatDate = (value?: string | null) =>
    value
      ? (isTransit
          ? formatInstant(value, timeZone, "dd MMMM yyyy", "")
          : formatCalendarDate(value, "dd MMMM yyyy", "")
        ).toUpperCase()
      : null;

  if (!date) {
    return (
      <div className="flex justify-center w-full">
        <span className="text-xs text-muted-foreground/60">-</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center w-full leading-tight">
      <span className="text-xs text-muted-foreground">Desde el</span>

      <span className="text-sm font-medium">{formatDate(date)}</span>

      {label && <span className="text-xs text-muted-foreground">{label}</span>}
    </div>
  );
};

export const columns: AppColumnDef<TransitArticle>[] = [
  {
    id: "expander",
    size: 50,
    header: () => null,
    cell: ({ row }) => (
      <div className="flex justify-center w-full">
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
    accessorKey: "part_number",
    size: 210,
    meta: { title: "Número de Parte" },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Número de Parte" />
      </div>
    ),

    cell: ({ row }) => {
      const hasAlt =
        toAltPartNumbers(row.original.alternative_part_number).length > 0;

      return (
        <div className="flex w-full justify-start">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="
                shrink-0 whitespace-nowrap
                text-xs font-semibold
                px-1.5 py-0.5 rounded-md
                bg-emerald-100/60 dark:bg-emerald-900/30
                text-emerald-700 dark:text-emerald-300
                border border-emerald-200/50 dark:border-emerald-800/40
              "
              >
                P/N
              </span>

              <span
                className="
                text-[13px] font-semibold tracking-tight
                text-slate-900 dark:text-slate-100
                px-1 py-0.5 rounded
              "
              >
                {row.original.part_number}
              </span>

              <CopyPartNumberButton value={row.original.part_number} />
            </div>
            {hasAlt ? (
              <div className="flex items-center gap-2">
                <span
                  className="
                   shrink-0 whitespace-nowrap
                   text-xs font-semibold
                  px-1.5 py-0.5 rounded-md
                  bg-slate-200/60 dark:bg-slate-700/40
                  text-slate-600 dark:text-slate-300
                  border border-slate-300/40 dark:border-slate-600/40
                "
                >
                  ALT
                </span>

                <span className="font-mono text-xs text-muted-foreground">
                  {toAltPartNumbers(row.original.alternative_part_number).join(
                    " / ",
                  )}
                </span>

                <CopyPartNumberButton
                  value={toAltPartNumbers(
                    row.original.alternative_part_number,
                  ).join(" / ")}
                  label="P/N alternos"
                />
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span
                  className="
                   shrink-0 whitespace-nowrap
                   text-xs font-semibold
                  px-1.5 py-0.5 rounded-md
                  bg-slate-100 dark:bg-slate-800
                  text-slate-400
                "
                >
                  ALT
                </span>

                <span className="text-xs text-muted-foreground/60 italic">
                  Sin alternativo
                </span>
              </div>
            )}
          </div>
        </div>
      );
    },
  },

  {
    id: "batch",
    accessorFn: (row) => row.batch?.name ?? "",
    size: 210,
    meta: {
      title: "Descripción",
      mobile: "wide",
      mobileAlign: "center",
      mobileOrder: 1,
    },

    header: ({ column }) => (
      <div className="flex justify-center items-center w-full text-center">
        <DataTableColumnHeader filter column={column} title="Descripción" />
      </div>
    ),

    cell: ({ row }) => (
      <div className="flex items-center justify-center w-full text-center px-2">
        <span className="block w-full text-sm font-medium text-slate-800 dark:text-slate-200 wrap-break-word">
          {row.original.batch?.name ?? "Sin descripción"}
        </span>
      </div>
    ),
  },

  {
    id: "serial_lot",
    size: 150,
    meta: { title: "Serial / Lote", mobileOrder: 4 },

    header: () => (
      <div className="flex justify-center w-full text-xs font-medium text-muted-foreground">
        Serial / Lote
      </div>
    ),

    cell: ({ row }) => {
      const { serial, lot_number } = row.original;

      return (
        <div className="flex justify-center w-full">
          {serial || lot_number ? (
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-xs font-semibold text-muted-foreground">
                {serial ? "Serial" : "Lote"}
              </span>
              <span className="font-mono text-[12px] font-semibold">
                {serial ?? lot_number}
              </span>
            </div>
          ) : (
            <span className="text-muted-foreground/60">—</span>
          )}
        </div>
      );
    },
    enableSorting: false,
  },

  {
    id: "status_date",
    accessorFn: (row) => row.status_since ?? row.reception_date ?? "",
    filterFn: dateRangeFilterFn,
    size: 180,
    meta: { title: "Fecha de Movimiento", mobileOrder: 3 },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          dateRangeFilter
          column={column}
          title="Fecha de Movimiento"
        />
      </div>
    ),

    cell: StatusDateColumnCell,
  },

  {
    id: "location",
    accessorFn: (row) => row.batch?.warehouse?.location?.address ?? "",
    size: 150,
    meta: { title: "Ubicación", mobileOrder: 5 },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader filter column={column} title="Ubicación" />
      </div>
    ),

    cell: ({ row }) => {
      const location = row.original.batch?.warehouse?.location;

      return (
        <div className="flex justify-center w-full">
          {location ? (
            <div className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
              <MapPin className="size-3.5 opacity-60" />
              <span className="truncate">{location.address}</span>
            </div>
          ) : (
            <span className="text-muted-foreground/60">—</span>
          )}
        </div>
      );
    },
  },

  {
    accessorKey: "status",
    filterFn: exactOptionFilterFn,
    size: 150,
    meta: { title: "Estado", mobileOrder: 2 },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader
          column={column}
          title="Estado"
          filterOptions={
            [
              { value: "TRANSIT", label: "En tránsito" },
              { value: "RECEPTION", label: "En recepción" },
            ] satisfies FilterOption[]
          }
        />
      </div>
    ),

    cell: ({ row }) => {
      const status = row.original.status?.toUpperCase();
      const isTransit = status === "TRANSIT";
      const isReception = status === "RECEPTION";
      const isBlocked =
        isReception && !isReadyForIncoming(row.original.incoming_readiness);

      return (
        <div className="flex flex-col items-center gap-1 w-full">
          <Badge
            className={cn(
              `
                    rounded-md
                    border
                    h-6 px-2.5 text-xs font-medium
                    transition-colors duration-150
                    cursor-default
                  `,

              isTransit &&
                `border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300`,

              isReception &&
                `border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300`,

              !isTransit &&
                !isReception &&
                `border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300`,
            )}
          >
            {isTransit ? "En tránsito" : "En recepción"}
          </Badge>

          {/* Lo que compras necesita ver de un golpe: cuál de estos artículos
              está frenando el trabajo de almacén por datos suyos. */}
          {isBlocked && (
            <Badge
              className="
                h-6 rounded-md border border-red-500/30
                bg-red-500/10 px-2.5
                text-xs font-medium
                text-red-700
                cursor-default
                dark:text-red-300
              "
            >
              <FileWarning className="mr-1 size-2.5" />
              Faltan datos
            </Badge>
          )}
        </div>
      );
    },
  },

  {
    id: "edit_info",
    size: 100,

    header: () => (
      <div className="flex w-full justify-center text-center text-xs font-medium text-muted-foreground">
        Editar y seguimiento
      </div>
    ),

    cell: EditAndLogColumnCell,
    enableSorting: false,
    enableHiding: false,
  },

  {
    id: "actions",
    size: 160,
    meta: { mobile: "action" },

    header: ({ column }) => (
      <div className="flex justify-center w-full">
        <DataTableColumnHeader column={column} title="Acciones" />
      </div>
    ),

    cell: ActionsColumnCell,
  },
];
