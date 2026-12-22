"use client";

import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";
import { ToolDispatchForm } from "@/components/forms/mantenimiento/almacen/ToolDispatchForm";

export function RegisterToolDispatchDialog() {
  const [open, setOpen] = useActionDialog("registrar-salida-herramientas");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <ActionTriggerButton className="flex items-center justify-center gap-2">
          Registrar Salida de Herramientas
        </ActionTriggerButton>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90vh] w-[calc(100vw-3rem)] max-w-4xl flex-col overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle className="text-2xl">Salida de Herramientas</DialogTitle>
          <DialogDescription>
            Registre la salida de herramientas aeronáuticas, de ferretería
            identificada o cajas de herramientas.
          </DialogDescription>
        </DialogHeader>
        <div className="min-w-0 flex-1 overflow-y-auto px-1 py-1">
          <ToolDispatchForm onClose={() => setOpen(false)} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
