"use client";

import { useState } from "react";
import { History, MessageSquarePlus } from "lucide-react";

import { RequisitionObservationsDialog } from "@/components/dialogs/mantenimiento/compras/RequisitionObservationsDialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

const PURCHASING_ROLES = [
  "SUPERUSER",
  "JEFE_COMPRAS",
  "ANALISTA_COMPRAS",
  "ASISTENTE_COMPRAS",
];

interface Props {
  requisitionId?: number;
  orderNumber: string;
  currentStatus?: string | null;
  sourceCompany?: string | null;
  count?: number;
  mode?: "manage" | "readonly";
  className?: string;
}

/**
 * Botón compacto de icono para la esquina superior derecha de la tarjeta de
 * observación: abre la línea de tiempo (solo lectura en `general`, con
 * formulario de alta en `compras` para roles de Compras).
 */
export function RequisitionObservationsTrigger({
  requisitionId,
  orderNumber,
  currentStatus,
  sourceCompany,
  count = 0,
  mode = "readonly",
  className,
}: Props) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const canManage = (user?.roles ?? []).some((role) =>
    PURCHASING_ROLES.includes(role.name),
  );
  const effectiveMode = mode === "manage" && canManage ? "manage" : "readonly";

  const label =
    effectiveMode === "manage"
      ? "Observaciones"
      : "Ver historial de observaciones";

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(true);
              }}
              aria-label={label}
              className={cn(
                "relative inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-slate-200/80 bg-white/80 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary dark:border-slate-700/60 dark:bg-slate-900/60",
                className,
              )}
            >
              {effectiveMode === "manage" ? (
                <MessageSquarePlus className="size-3.5" />
              ) : (
                <History className="size-3.5" />
              )}
              {count > 0 && (
                <span className="absolute -right-1.5 -top-1.5 grid size-4 place-items-center rounded-full bg-primary text-[9px] font-semibold text-primary-foreground tabular-nums">
                  {count > 9 ? "9+" : count}
                </span>
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">{label}</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {open && (
        <RequisitionObservationsDialog
          open={open}
          onOpenChange={setOpen}
          requisitionId={requisitionId}
          orderNumber={orderNumber}
          currentStatus={currentStatus}
          sourceCompany={sourceCompany}
          mode={effectiveMode}
        />
      )}
    </>
  );
}
