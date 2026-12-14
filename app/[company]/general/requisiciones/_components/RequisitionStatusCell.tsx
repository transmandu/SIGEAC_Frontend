"use client";

import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Clock } from "lucide-react";

import { TagBadge } from "@/components/misc/TagBadge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import type { MyRequisition } from "@/types/purchase";

// Los estados son de la solicitud, no de la compra. Nombrarlos con el sujeto
// delante evita que se lean como el estado de la orden o de los artículos.
const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  CREATED: {
    label: "Creada",
    cls: "border-slate-300/70 bg-slate-500/15 text-slate-700 dark:border-slate-700 dark:text-slate-200",
  },
  RECEIVED: {
    label: "Recibida",
    cls: "border-sky-300/70 bg-sky-500/15 text-sky-700 dark:border-sky-800 dark:text-sky-200",
  },
  IN_PROGRESS: {
    label: "En proceso",
    cls: "border-yellow-300/70 bg-yellow-500/15 text-yellow-800 dark:border-yellow-800 dark:text-yellow-200",
  },
  QUOTED: {
    label: "Cotizada",
    cls: "border-amber-300/70 bg-amber-600/20 text-amber-800 dark:border-amber-800 dark:text-amber-200",
  },
  APPROVED: {
    label: "Aprobada",
    cls: "border-emerald-300/70 bg-emerald-500/15 text-emerald-700 dark:border-emerald-800 dark:text-emerald-200",
  },
  REJECTED: {
    label: "No aprobada",
    cls: "border-rose-300/70 bg-rose-500/15 text-rose-700 dark:border-rose-800 dark:text-rose-200",
  },
};

const ORDER_STATUS_META: Record<
  string,
  { label: string; tone: "amber" | "emerald" | "slate" }
> = {
  PENDING: { label: "Pendiente", tone: "amber" },
  PAID: { label: "Pagada", tone: "emerald" },
  COMPLETED: { label: "Completada", tone: "emerald" },
};

// Roles con acceso a Recepción de Artículos (el resto no tiene esa pantalla).
const RECEPTION_ROLES = ["SUPERUSER", "JEFE_ALMACEN", "ANALISTA_ALMACEN"];

// Roles a los que les sirve ver los números de orden de compra asociados.
const PURCHASE_ORDER_DETAIL_ROLES = [
  "SUPERUSER",
  "JEFE_ALMACEN",
  "JEFE_MANTENIMIENTO",
];

const HOVER_OPEN_DELAY_MS = 180;
const HOVER_CLOSE_DELAY_MS = 160;

const BADGE_BASE_CLASS =
  "relative flex w-28 shrink-0 flex-col items-center rounded-md border px-2 py-1 text-xs font-medium leading-tight select-none";

const RequisitionStatusCell = ({
  requisition,
}: {
  requisition: MyRequisition;
}) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => clearTimers, []);

  const userRoles = user?.roles?.map((r) => r.name) ?? [];
  const hasReceptionAccess = userRoles.some((r) => RECEPTION_ROLES.includes(r));
  const canSeeOrderNumbers = userRoles.some((r) =>
    PURCHASE_ORDER_DETAIL_ROLES.includes(r),
  );

  const status = requisition.status?.toUpperCase();

  const config = STATUS_CONFIG[status ?? ""] ?? {
    label: status ?? "—",
    cls: "border-border bg-muted text-muted-foreground",
  };

  const summary = requisition.purchase_order_summary;
  const orders = summary?.orders ?? [];
  const hasPurchaseOrder = status === "APPROVED" && orders.length > 0;

  const isPartial = Boolean(summary?.has_pending && summary?.has_paid);
  const isAllPending = Boolean(summary?.has_pending && !summary?.has_paid);
  const isAllPaid = Boolean(summary?.has_paid && !summary?.has_pending);

  const paidCount = orders.filter((o) =>
    ["PAID", "COMPLETED"].includes(o.status?.toUpperCase()),
  ).length;
  const pendingCount = orders.filter(
    (o) => o.status?.toUpperCase() === "PENDING",
  ).length;

  const purchaseHint =
    !summary || !hasPurchaseOrder
      ? null
      : isPartial
        ? {
            Icon: Clock,
            iconSize: "size-2.5",
            sealCls:
              "bg-amber-500/20 text-amber-700 ring-1 ring-amber-500/40 dark:bg-amber-400/20 dark:text-amber-300",
            headerIconCls: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
            title: "Compra parcialmente pagada",
            text: hasReceptionAccess
              ? "Una parte de esta solicitud ya fue comprada y otra parte sigue pendiente de pago. Puede revisar lo ya adquirido en Recepción de Artículos."
              : "Una parte de esta solicitud ya fue comprada y otra parte sigue pendiente de pago.",
          }
        : isAllPending
          ? {
              Icon: Clock,
              iconSize: "size-2.5",
              sealCls:
                "bg-amber-500/20 text-amber-700 ring-1 ring-amber-500/40 dark:bg-amber-400/20 dark:text-amber-300",
              headerIconCls:
                "bg-amber-500/15 text-amber-700 dark:text-amber-300",
              title: "Compra pendiente de pago",
              text: "Esta solicitud ha sido aprobada, pero su compra aún no ha sido pagada.",
            }
          : isAllPaid
            ? {
                Icon: BadgeCheck,
                iconSize: "size-3",
                sealCls:
                  "bg-emerald-500/25 text-emerald-700 ring-1 ring-emerald-500/40 dark:bg-emerald-400/20 dark:text-emerald-200",
                headerIconCls:
                  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                title: "Compra realizada",
                text: hasReceptionAccess
                  ? "Esta solicitud ha sido aprobada y la compra ya fue realizada. Puede verificar su ingreso en Recepción de Artículos."
                  : "Esta solicitud ha sido aprobada y la compra ya fue realizada.",
              }
            : null;

  if (!purchaseHint) {
    return (
      <div className="flex items-center justify-center text-center">
        <span className={cn(BADGE_BASE_CLASS, "cursor-default", config.cls)}>
          <span className="opacity-75">Solicitud</span>
          <span className="whitespace-nowrap font-semibold">
            {config.label}
          </span>
        </span>
      </div>
    );
  }

  const scheduleOpen = () => {
    clearTimers();
    openTimerRef.current = setTimeout(() => setOpen(true), HOVER_OPEN_DELAY_MS);
  };

  const scheduleClose = () => {
    clearTimers();
    closeTimerRef.current = setTimeout(
      () => setOpen(false),
      HOVER_CLOSE_DELAY_MS,
    );
  };

  return (
    <div className="flex items-center justify-center text-center">
      <Popover
        open={open}
        onOpenChange={(next) => {
          clearTimers();
          setOpen(next);
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`Solicitud ${config.label}. ${purchaseHint.title}. Pulse para ver el detalle.`}
            onClick={(e) => {
              e.stopPropagation();
              clearTimers();
            }}
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse") return;
              if (open) {
                clearTimers();
                return;
              }
              scheduleOpen();
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== "mouse") return;
              scheduleClose();
            }}
            className={cn(
              BADGE_BASE_CLASS,
              "group cursor-pointer transition-all hover:ring-2 hover:ring-current/20 active:scale-[0.98]",
              config.cls,
            )}
          >
            <span className="opacity-75">Solicitud</span>
            <span className="whitespace-nowrap font-semibold">
              {config.label}
            </span>

            {/* `grid place-items-center` en vez de `flex justify-center`: en
                móvil la tarjeta aplica `[&_.justify-center]:justify-start`,
                que empujaría el icono contra el borde izquierdo del círculo. */}
            <span
              aria-hidden
              className={cn(
                "absolute top-1 right-1 grid size-4 place-items-center rounded-full transition-transform duration-150 group-hover:scale-110",
                purchaseHint.sealCls,
              )}
            >
              <purchaseHint.Icon className={purchaseHint.iconSize} />
            </span>
          </button>
        </PopoverTrigger>

        <PopoverContent
          side="top"
          align="center"
          sideOffset={8}
          collisionPadding={12}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onClick={(e) => e.stopPropagation()}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") clearTimers();
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") scheduleClose();
          }}
          className="w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 p-3 text-left shadow-lg dark:border-slate-700/60"
        >
          <div className="flex items-start gap-2.5">
            <span
              className={cn(
                "mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg",
                purchaseHint.headerIconCls,
              )}
            >
              <purchaseHint.Icon className="size-4" />
            </span>

            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold text-foreground">
                {purchaseHint.title}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {purchaseHint.text}
              </p>
            </div>
          </div>

          {canSeeOrderNumbers && orders.length > 0 && (
            <div className="mt-2.5 border-t border-border/60 pt-2.5">
              {orders.length > 1 && (
                <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="font-medium">
                    Órdenes asociadas ({orders.length})
                  </span>
                  <span className="tabular-nums">
                    {[
                      paidCount > 0 &&
                        `${paidCount} ${paidCount === 1 ? "pagada" : "pagadas"}`,
                      pendingCount > 0 &&
                        `${pendingCount} ${pendingCount === 1 ? "pendiente" : "pendientes"}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
              )}

              <div className="max-h-36 space-y-1.5 overflow-y-auto pr-0.5">
                {orders.map((order) => {
                  const orderMeta = ORDER_STATUS_META[
                    order.status?.toUpperCase()
                  ] ?? {
                    label: order.status || "—",
                    tone: "slate" as const,
                  };

                  return (
                    <div
                      key={order.order_number}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate font-mono font-medium text-foreground tabular-nums">
                        {order.order_number}
                      </span>
                      <TagBadge tone={orderMeta.tone}>
                        {orderMeta.label}
                      </TagBadge>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default RequisitionStatusCell;
