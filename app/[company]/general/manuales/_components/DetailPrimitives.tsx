"use client";

import type { ReactNode } from "react";
import { Pencil, User, X, type LucideIcon } from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { DialogButton } from "@/components/misc/DialogButton";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Fila etiqueta/valor del molde de detalle de solo lectura (§6):
 * etiqueta 13 px gris a la izquierda, valor 14 px medium a la derecha
 * (`wrap-anywhere`); en móvil apiladas y valor a 16 px.
 */
export function DetailRow({
  label,
  value,
  tabular,
}: {
  label: string;
  value: ReactNode;
  tabular?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <dt className="shrink-0 text-[13px] text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "wrap-anywhere text-sm font-medium sm:text-right max-sm:text-base",
          tabular && "tabular-nums",
        )}
      >
        {value ?? <span className="font-normal text-muted-foreground">—</span>}
      </dd>
    </div>
  );
}

/**
 * Marco común de los diálogos de detalle de solo lectura del catálogo (§6).
 * Los badges de estado/tipo se integran en el título, el cuerpo usa
 * `PanelSection compact` y el pie ofrece «Cerrar» + acciones primarias.
 */
export function DetailsShell({
  open,
  onOpenChange,
  icon,
  description,
  title,
  badges,
  audit,
  secondaryAction,
  editLabel,
  onEdit,
  children,
}: DialogProps & {
  icon: LucideIcon;
  description: string;
  title: string;
  badges?: ReactNode;
  audit?: ReactNode;
  secondaryAction?: ReactNode;
  editLabel?: string;
  onEdit?: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={icon}
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span className="wrap-anywhere">{title}</span>
            {badges}
          </span>
        }
        description={description}
        lockOutside={false}
        className="sm:max-w-2xl"
        footer={
          <>
            <DialogButton
              tone="secondary"
              icon={<X className="size-4" />}
              onClick={() => onOpenChange(false)}
            >
              Cerrar
            </DialogButton>
            {secondaryAction}
            {onEdit && editLabel && (
              <DialogButton
                tone="primary"
                icon={<Pencil className="size-4" />}
                className="min-w-35"
                onClick={() => {
                  onOpenChange(false);
                  onEdit();
                }}
              >
                {editLabel}
              </DialogButton>
            )}
          </>
        }
      >
        <div className="space-y-4">
          {children}

          {audit && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border/60 pt-3.5 text-xs text-muted-foreground">
              {audit}
            </div>
          )}
        </div>
      </FormDialogContent>
    </Dialog>
  );
}

export const Meta = ({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) =>
  value ? (
    <span className="inline-flex items-center gap-1.5">
      <User className="size-3.5 shrink-0" />
      <span>
        {label} <span className="font-medium text-foreground">{value}</span>
      </span>
    </span>
  ) : null;
