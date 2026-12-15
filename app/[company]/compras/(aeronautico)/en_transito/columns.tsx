"use client";

import { type AppColumnDef, type AppRow } from "@/lib/table";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  FilePen,
  FileWarning,
  Loader2,
  MapPin,
  NotebookPen,
  PackageCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DataTableColumnHeader,
  dateRangeFilterFn,
  exactOptionFilterFn,
  type FilterOption,
} from "@/components/tables/DataTableHeader";
import CopyPartNumberButton from "@/components/misc/CopyPartNumberButton";
import {
  blockingPendingRequirements,
  reasonAction,
  INCOMING_REASON_LABELS,
  isReadyForIncoming,
  needsReceivedQuantity,
} from "@/lib/incoming-readiness";
import { ReceiveQuantityDialog } from "@/components/dialogs/mantenimiento/almacen/ReceiveQuantityDialog";
import { cn, toAltPartNumbers } from "@/lib/utils";
import { useUpdateArticleStatus } from "@/actions/mantenimiento/almacen/inventario/articulos/actions";
import type { TransitArticle } from "@/types/purchase";
import { EditTransitArticleDialog } from "./_components/EditTransitArticleDialog";
import { PendingDocumentsDialog } from "./_components/PendingDocumentsDialog";
import { TransitUpdatesDialog } from "./_components/TransitUpdatesDialog";
import { formatCalendarDate, formatInstant } from "@/lib/date";

const getPendingRequirements = blockingPendingRequirements;

function TransitActionButton({ article }: { article: TransitArticle }) {
  const { updateArticleStatus } = useUpdateArticleStatus();
  const [docsDialogOpen, setDocsDialogOpen] = useState(false);
  const [quantityDialogOpen, setQuantityDialogOpen] = useState(false);

  const pending = updateArticleStatus.isPending;
  const status = article.status?.toUpperCase();
  const isTransit = status === "TRANSIT";

  const pendingDocs = getPendingRequirements(article);

  const moveToReception = async (received?: number) => {
    try {
      await updateArticleStatus.mutateAsync({
        id: article.id,
        status: "RECEPTION",
        // Solo viaja si llegó menos de lo esperado: igual al total es el pase normal.
        ...(received !== undefined && received < article.quantity
          ? { received_quantity: received }
          : {}),
      });
      setQuantityDialogOpen(false);
    } catch (error) {
      // Respaldo del servidor: si el backend reporta documentación pendiente
      // (datos locales desactualizados), abrimos el bloque de consignación.
      const pendingFromServer = (
        error as {
          response?: { data?: { pending_documents?: unknown[] } };
        }
      )?.response?.data?.pending_documents;

      if (pendingFromServer && pendingFromServer.length > 0) {
        setDocsDialogOpen(true);
      }
    }
  };

  // Una vez el artículo pasa a RECEPTION, la transición es unidireccional:
  // no queda ninguna acción disponible, solo un estado vacío deshabilitado.
  //
  // El pase a incoming NO aparece aquí a propósito: no es competencia de
  // compras moverlo, sino aportar lo que la inspección exige. Lo que sí se
  // muestra es que el artículo está retenido esperando justamente eso.
  if (!isTransit) {
    const blocked = !isReadyForIncoming(article.incoming_readiness);
    const reasons = article.incoming_readiness?.reasons ?? [];

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex">
              <Button
                variant="ghost"
                size="sm"
                disabled
                className={cn(
                  `
                  h-7 px-3 gap-1.5
                  text-xs
                  rounded-md
                  border
                  disabled:opacity-100
                `,
                  blocked
                    ? "border-red-300/60 bg-red-50/60 text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-400"
                    : "border-slate-200/60 bg-white/50 dark:border-slate-700/60 dark:bg-slate-800/40",
                )}
              >
                {blocked ? (
                  <>
                    <FileWarning className="size-3" />
                    Retenido
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3 text-emerald-500" />
                    Recepción
                  </>
                )}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs text-xs">
            {blocked ? (
              <>
                <p className="font-semibold">
                  Retenido en recepción por falta de información
                </p>
                <ul className="mt-1 space-y-0.5">
                  {reasons.map((reason) => (
                    <li key={reason}>
                      • {INCOMING_REASON_LABELS[reason] ?? reason}
                      <span className="block pl-3 text-muted-foreground">
                        {reasonAction(
                          reason,
                          "purchasing",
                          article.batch?.category,
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-muted-foreground">
                  Edítelo para completarlo. El pase a incoming lo hace almacén.
                </p>
              </>
            ) : (
              "Este artículo ya fue entregado a recepción"
            )}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  // Un consumible pide antes confirmar cuántas unidades llegaron; el resto
  // de artículos pasa directo.
  const proceedToReception = async () => {
    if (needsReceivedQuantity(article)) {
      setQuantityDialogOpen(true);
      return;
    }

    await moveToReception();
  };

  const handleAction = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (pending) return;

    // La documentación requerida debe estar consignada antes de recepcionar.
    if (pendingDocs.length > 0) {
      setDocsDialogOpen(true);
      return;
    }

    await proceedToReception();
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={handleAction}
        className="
          h-7 px-3 gap-1.5
          text-xs
          rounded-md
          border border-slate-200/60 dark:border-slate-700/60
          bg-white/50 dark:bg-slate-800/40
          hover:bg-slate-100 dark:hover:bg-slate-800
        "
      >
        {pending ? (
          <Loader2 className="size-3 animate-spin" />
        ) : (
          <>
            {pendingDocs.length > 0 ? (
              <FileWarning className="size-3 text-amber-500" />
            ) : (
              <PackageCheck className="size-3" />
            )}
            Recepción
          </>
        )}
      </Button>

      <PendingDocumentsDialog
        article={article}
        open={docsDialogOpen}
        onOpenChange={setDocsDialogOpen}
        onCompleted={proceedToReception}
      />

      {needsReceivedQuantity(article) && (
        <ReceiveQuantityDialog
          expected={article.quantity}
          unit={article.unit}
          articleLabel={article.part_number || article.batch?.name || ""}
          open={quantityDialogOpen}
          onOpenChange={setQuantityDialogOpen}
          pending={pending}
          onConfirm={moveToReception}
        />
      )}
    </>
  );
}

function EditTransitArticleAction({ article }: { article: TransitArticle }) {
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const pendingCount = getPendingRequirements(article).length;

  const status = article.status?.toUpperCase();
  const readiness = article.incoming_readiness;
  const blockingReasons = readiness?.reasons ?? [];

  // Un artículo en RECEPCIÓN retenido sigue siendo editable: nació de recepción
  // administrativa sin orden ni documentos, y es compras quien debe aportarlos
  // para que almacén pueda inspeccionarlo. Lo que compras ya no hace desde aquí
  // es moverlo de estado.
  const isBlocked = status === "RECEPTION" && !isReadyForIncoming(readiness);
  const isEditable = status === "TRANSIT" || isBlocked;

  const needsAttention = isBlocked || pendingCount > 0;
  const badgeCount = isBlocked ? blockingReasons.length : pendingCount;

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex">
              <Button
                variant="ghost"
                size="icon"
                disabled={!isEditable}
                onClick={(e) => {
                  e.stopPropagation();
                  setEditDialogOpen(true);
                }}
                className={cn(
                  "relative h-7 w-7 max-md:size-8 disabled:opacity-40",
                  isEditable && needsAttention
                    ? isBlocked
                      ? "text-red-500"
                      : "text-amber-500"
                    : "text-muted-foreground",
                )}
              >
                <FilePen className="size-3.5" />
                {isEditable && badgeCount > 0 && (
                  <span
                    className={cn(
                      "absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full text-[10px] font-semibold text-white",
                      isBlocked ? "bg-red-500" : "bg-amber-500",
                    )}
                  >
                    {badgeCount}
                  </span>
                )}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs text-xs">
            {isBlocked ? (
              <>
                <p className="font-semibold">
                  Almacén no puede inspeccionar este artículo
                </p>
                <ul className="mt-1 space-y-0.5">
                  {blockingReasons.map((reason) => (
                    <li key={reason}>
                      • {INCOMING_REASON_LABELS[reason] ?? reason}
                      <span className="block pl-3 text-muted-foreground">
                        {reasonAction(
                          reason,
                          "purchasing",
                          article.batch?.category,
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 font-medium">Presione para editarlo.</p>
              </>
            ) : !isEditable ? (
              "Este artículo ya fue entregado a recepción"
            ) : pendingCount > 0 ? (
              `Editar artículo (${pendingCount} documento${pendingCount === 1 ? "" : "s"} pendiente${pendingCount === 1 ? "" : "s"})`
            ) : (
              "Editar información del artículo"
            )}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {editDialogOpen && (
        <EditTransitArticleDialog
          articleId={article.id}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
        />
      )}
    </>
  );
}

/**
 * Bitácora de tránsito. Se ofrece mientras el artículo viaja y, ya en
 * recepción, solo si dejó novedades que consultar.
 */
function TransitUpdatesAction({ article }: { article: TransitArticle }) {
  const [open, setOpen] = useState(false);

  const count = article.transit_updates_count ?? 0;
  const inTransit = article.status?.toUpperCase() === "TRANSIT";
  const idle = article.transit_idle;

  if (!inTransit && count === 0) return null;

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Seguimiento de tránsito${count > 0 ? `, ${count} ${count === 1 ? "novedad" : "novedades"}` : ""}${idle ? `, sin noticias hace ${article.transit_idle_days} días` : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(true);
              }}
              className={cn(
                "relative h-7 w-7 max-md:size-8",
                idle
                  ? "text-amber-600 dark:text-amber-400"
                  : count > 0
                    ? "text-primary"
                    : "text-muted-foreground",
              )}
            >
              <NotebookPen className="size-3.5" />
              {(count > 0 || idle) && (
                <span
                  className={cn(
                    "absolute -top-0.5 -right-0.5 grid size-4 place-items-center rounded-full text-[10px] font-semibold text-white",
                    idle ? "bg-amber-500" : "bg-primary",
                  )}
                >
                  {count > 0 ? count : "!"}
                </span>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">
            {idle
              ? `Sin noticias del envío hace ${article.transit_idle_days} días: registre una novedad`
              : inTransit
                ? "Seguimiento de tránsito: registre novedades del envío"
                : "Seguimiento de tránsito (solo consulta)"}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {open && (
        <TransitUpdatesDialog
          articleId={article.id}
          open={open}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
}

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
