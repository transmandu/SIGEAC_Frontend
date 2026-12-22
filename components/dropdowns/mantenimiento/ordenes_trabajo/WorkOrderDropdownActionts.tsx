import {
  useDeleteWorkOrder,
  useReopenWorkOrder,
} from "@/actions/mantenimiento/planificacion/ordenes_trabajo/actions";
import EditWorkOrderForm from "@/components/forms/mantenimiento/planificacion/ordenes_trabajo/EditWorkOrderForm";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";
import { WorkOrder } from "@/types";
import { Edit, LockOpen, MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ReasonConfirmDialog } from "@/components/dialogs/mantenimiento/planificacion/ReasonConfirmDialog";
import { useCompanyStore } from "@/stores/CompanyStore";

const WorkOrderDropdownActions = ({
  work_order,
}: {
  work_order: WorkOrder;
}) => {
  const [openDelete, setOpenDelete] = useState<boolean>(false);
  const [openEdit, setOpenEdit] = useState<boolean>(false);
  const [openReopen, setOpenReopen] = useState<boolean>(false);

  const { deleteWorkOrder } = useDeleteWorkOrder();
  const { reopenWorkOrder } = useReopenWorkOrder();
  const { selectedCompany } = useCompanyStore();
  const { user } = useAuth();
  const isSuperuser = useIsSuperuser();

  const canReopen =
    isSuperuser ||
    (user?.roles?.some(
      (role) =>
        role.name === "JEFE_PLANIFICACION" ||
        role.name === "ANALISTA_PLANIFICACION",
    ) ??
      false);
  const isClosed = work_order.status === "CLOSED";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Abrir menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="center"
          className="flex flex-col gap-2 justify-center"
        >
          {/* Opción Editar (solo si no está cerrada) */}
          {!isClosed && (
            <DropdownMenuItem
              onClick={() => setOpenEdit(true)}
              className="cursor-pointer"
            >
              <Edit className="size-5 text-blue-500" />
              <p className="pl-2">Editar</p>
            </DropdownMenuItem>
          )}

          {/* Opción Reabrir (solo si está cerrada y el rol está autorizado) */}
          {isClosed && canReopen && (
            <DropdownMenuItem
              onClick={() => setOpenReopen(true)}
              className="cursor-pointer"
            >
              <LockOpen className="size-5 text-amber-600" />
              <p className="pl-2">Reabrir</p>
            </DropdownMenuItem>
          )}

          {/* Opción Eliminar */}
          <DropdownMenuItem
            onClick={() => setOpenDelete(true)}
            className="cursor-pointer"
          >
            <Trash2 className="size-5 text-red-500" />
            <p className="pl-2">Eliminar</p>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Dialog para Editar */}
      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <DialogContent className="flex flex-col max-w-4xl mx-2 max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-center">
              Editar Orden de Trabajo — {work_order.order_number}
            </DialogTitle>
            <DialogDescription className="text-center">
              Modifique los campos que desea actualizar y presione &quot;Guardar
              Cambios&quot;.
            </DialogDescription>
          </DialogHeader>
          <EditWorkOrderForm
            work_order={work_order}
            onClose={() => setOpenEdit(false)}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={openReopen} onOpenChange={setOpenReopen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Reabrir la orden {work_order.order_number}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              La orden volverá a estado abierta para permitir correcciones y/o
              edición. Esta reapertura quedará registrada en el historial de
              auditoría.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={reopenWorkOrder.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={reopenWorkOrder.isPending}
              onClick={async (e) => {
                e.preventDefault();
                await reopenWorkOrder.mutateAsync({
                  id: work_order.id,
                  company: selectedCompany!.slug,
                });
                setOpenReopen(false);
              }}
            >
              Reabrir orden
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ReasonConfirmDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        title={`Eliminar la orden ${work_order.order_number}`}
        description="Se borra la orden con sus tareas, no rutinarias e inspección preliminar. Si respalda cumplimientos registrados en un control, no puede eliminarse."
        confirmLabel="Eliminar"
        destructive
        onConfirm={(reason) =>
          deleteWorkOrder.mutateAsync({
            id: work_order.id,
            company: selectedCompany!.slug,
            reason,
          })
        }
      />
    </>
  );
};

export default WorkOrderDropdownActions;
