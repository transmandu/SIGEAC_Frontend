"use client";

import { useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { DialogButton } from "@/components/misc/DialogButton";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const DeleteRequisitionConfirmDialog = ({
  open,
  onOpenChange,
  orderNumber,
  totalArticleCount,
  batchArticleCount,
  generalArticleCount,
  isPending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderNumber: string;
  totalArticleCount: number;
  batchArticleCount: number;
  generalArticleCount: number;
  isPending: boolean;
  onConfirm: () => Promise<void> | void;
}) => {
  const [confirmOrderNumber, setConfirmOrderNumber] = useState("");

  const canConfirmDelete =
    confirmOrderNumber.trim().toUpperCase() === orderNumber.toUpperCase();

  const handleConfirm = async () => {
    if (!canConfirmDelete) return;
    await onConfirm();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next);
          if (!next) setConfirmOrderNumber("");
        }
      }}
    >
      <FormDialogContent
        className="sm:max-w-md"
        tone="rose"
        icon={Trash2}
        title={`Eliminar solicitud #${orderNumber}`}
        description="Esta acción es irreversible y retirará la solicitud del sistema."
        footer={
          <>
            <DialogButton
              tone="cancel"
              disabled={isPending}
              onClick={() => {
                onOpenChange(false);
                setConfirmOrderNumber("");
              }}
            >
              Cancelar
            </DialogButton>
            <DialogButton
              tone="danger"
              icon={<Trash2 />}
              busy={isPending}
              disabled={!canConfirmDelete}
              onClick={handleConfirm}
            >
              Eliminar definitivamente
            </DialogButton>
          </>
        }
      >
        <div className="space-y-4">
          {totalArticleCount > 0 && (
            <p className="text-sm text-muted-foreground">
              Se eliminarán{" "}
              <strong className="text-foreground">{totalArticleCount}</strong>{" "}
              {totalArticleCount === 1
                ? "artículo asociado"
                : "artículos asociados"}
              {batchArticleCount > 0 && generalArticleCount > 0 && (
                <>
                  {" "}
                  ({batchArticleCount} por lote y {generalArticleCount}{" "}
                  generales)
                </>
              )}
              , junto con su justificación, observaciones e imágenes adjuntas.
            </p>
          )}

          <div className="flex gap-2.5 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3 text-sm text-rose-700 dark:text-rose-300">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              Esta operación no se puede deshacer. Verifique que realmente desea
              eliminar este registro antes de continuar.
            </span>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-order-number" className="text-sm">
              Escriba <strong>{orderNumber}</strong> para confirmar
            </Label>
            <Input
              id="confirm-order-number"
              value={confirmOrderNumber}
              onChange={(event) =>
                setConfirmOrderNumber(event.target.value.toUpperCase())
              }
              placeholder={orderNumber}
              autoComplete="off"
              className={cn(fieldClass, "uppercase")}
            />
          </div>
        </div>
      </FormDialogContent>
    </Dialog>
  );
};
