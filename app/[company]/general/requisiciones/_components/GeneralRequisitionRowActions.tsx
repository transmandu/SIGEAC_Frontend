"use client";

import { useState } from "react";
import { FileDown, MoreHorizontal, Tag, Trash2, type LucideIcon } from "lucide-react";

import { useDeleteRequisition } from "@/actions/mantenimiento/compras/requisiciones/actions";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import DownloadRequisitionPdfDialog from "@/components/dialogs/mantenimiento/compras/DownloadRequisitionPdfDialog";
import UpdateRequisitionPriorityDialog from "@/components/dialogs/mantenimiento/compras/UpdateRequisitionPriorityDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { MyRequisition } from "@/types/purchase";

type ActionTone = "blue" | "amber" | "red";

const TONE_CLASS: Record<ActionTone, string> = {
  blue: "text-blue-600 dark:text-blue-400",
  amber: "text-amber-600 dark:text-amber-400",
  red: "text-red-600 dark:text-red-400",
};

interface GeneralRowActionItem {
  key: string;
  label: string;
  icon: LucideIcon;
  tone: ActionTone;
  onSelect: () => void;
}

/**
 * Regla compartida entre el listado y el detalle de `general/requisiciones`:
 * una solicitud solo puede eliminarse mientras sigue en `CREATED` o `RECEIVED`
 * (desde `IN_PROGRESS` ya la trabaja compras, y `REJECTED` queda como
 * constancia). `JEFE_ALMACEN` y `SUPERUSER` pueden eliminar cualquiera del
 * listado; `ANALISTA_ALMACEN` únicamente las propias.
 */
export function canDeleteGeneralRequisition(
  req: {
    status: string;
    created_by?: { id?: number } | null;
    is_external_agreement?: boolean;
    read_only?: boolean;
  },
  user: { id?: number; roles?: { name: string }[] } | null | undefined,
): boolean {
  if (req.is_external_agreement || req.read_only) return false;

  const isDeletableStatus =
    req.status === "CREATED" || req.status === "RECEIVED";
  if (!isDeletableStatus) return false;

  const roles = user?.roles?.map((r) => r.name) ?? [];
  const canDeleteAny = roles.some((r) =>
    ["JEFE_ALMACEN", "SUPERUSER"].includes(r),
  );
  if (canDeleteAny) return true;

  const isOwn = req.created_by?.id != null && req.created_by.id === user?.id;
  return roles.includes("ANALISTA_ALMACEN") && isOwn;
}

/**
 * Acciones de fila exclusivas del portal `general/requisiciones`.
 *
 * Separado a propósito de `RequisitionDropdownActions` (módulo de compras):
 * aquí nunca existen acciones de cotización, rechazo ni borrado en cascada,
 * evitando mezclar responsabilidades ni exponer flujos de compras en el portal
 * de solicitantes.
 */
export function GeneralRequisitionRowActions({
  req,
}: {
  req: MyRequisition;
}) {
  const { user } = useAuth();
  const { selectedCompany } = useCompanyStore();
  const { deleteRequisition } = useDeleteRequisition();

  const [openDropdown, setOpenDropdown] = useState(false);
  const [openPdf, setOpenPdf] = useState(false);
  const [openPriority, setOpenPriority] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);

  const roles = user?.roles?.map((r) => r.name) ?? [];
  const canChangePriority =
    roles.some((r) => ["JEFE_ALMACEN", "SUPERUSER"].includes(r)) &&
    req.status !== "APPROVED" &&
    req.status !== "REJECTED";
  const canDelete = canDeleteGeneralRequisition(req, user);

  const actions: GeneralRowActionItem[] = [
    {
      key: "pdf",
      label: "Descargar PDF",
      icon: FileDown,
      tone: "blue",
      onSelect: () => setOpenPdf(true),
    },
    ...(canChangePriority
      ? [
          {
            key: "priority",
            label: "Cambiar prioridad",
            icon: Tag,
            tone: "amber" as const,
            onSelect: () => setOpenPriority(true),
          },
        ]
      : []),
    ...(canDelete
      ? [
          {
            key: "delete",
            label: "Eliminar solicitud",
            icon: Trash2,
            tone: "red" as const,
            onSelect: () => setOpenDelete(true),
          },
        ]
      : []),
  ];

  return (
    <>
      <TooltipProvider delayDuration={120}>
        <DropdownMenu open={openDropdown} onOpenChange={setOpenDropdown}>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={(e) => e.stopPropagation()}
              className="size-8 rounded-xl border border-transparent transition-all duration-200 hover:border-border/50 hover:bg-muted/70 hover:shadow-xs data-[state=open]:bg-muted max-md:size-10 max-md:active:scale-90"
            >
              <MoreHorizontal className="size-4" />
              <span className="sr-only">Abrir acciones</span>
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={4}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-center gap-1.5 overflow-visible rounded-2xl border border-border/50 bg-background/95 p-1.5 shadow-xl max-md:min-w-48 max-md:flex-col max-md:items-stretch max-md:gap-0.5 max-md:bg-background"
          >
            {actions.map(
              ({ key, label, icon: Icon, tone, onSelect }, index) => (
                <Tooltip key={key}>
                  <TooltipTrigger asChild>
                    <span>
                      <DropdownMenuItem
                        asChild
                        className="p-0 focus:bg-transparent"
                      >
                        <button
                          type="button"
                          aria-label={label}
                          style={{ animationDelay: `${60 + index * 35}ms` }}
                          onClick={() => {
                            setOpenDropdown(false);
                            onSelect();
                          }}
                          className={cn(
                            "group relative flex size-9 items-center justify-center rounded-xl transition-all duration-200 ease-out hover:bg-muted hover:shadow-xs active:scale-95 max-md:h-11 max-md:w-full max-md:justify-start max-md:gap-3 max-md:px-3 max-md:active:bg-muted motion-safe:max-md:animate-item-in",
                            TONE_CLASS[tone],
                          )}
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="hidden text-sm font-medium text-foreground max-md:inline">
                            {label}
                          </span>
                        </button>
                      </DropdownMenuItem>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="max-md:hidden"
                  >
                    {label}
                  </TooltipContent>
                </Tooltip>
              ),
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </TooltipProvider>

      {openPdf && (
        <DownloadRequisitionPdfDialog
          req={{ id: req.id, order_number: req.order_number }}
          open={openPdf}
          onOpenChange={setOpenPdf}
        />
      )}

      {openPriority && (
        <UpdateRequisitionPriorityDialog
          req={req}
          open={openPriority}
          setOpen={setOpenPriority}
        />
      )}

      <ConfirmDeleteDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        title="Eliminar solicitud de compra"
        entityName={`#${req.order_number}`}
        warning="Esta acción es irreversible y retirará la solicitud del listado."
        isPending={deleteRequisition.isPending}
        onConfirm={async () => {
          if (!selectedCompany?.slug) return;
          await deleteRequisition.mutateAsync({
            id: req.id,
            company: selectedCompany.slug,
          });
        }}
      />
    </>
  );
}
