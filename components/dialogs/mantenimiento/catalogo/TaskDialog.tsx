"use client";

import { useId, useMemo } from "react";
import { ClipboardList, Save } from "lucide-react";
import { toast } from "sonner";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import {
  TaskFieldsEditor,
  emptyTask,
} from "@/components/forms/mantenimiento/catalogo/TaskFieldsEditor";
import { DialogButton } from "@/components/misc/DialogButton";
import { Dialog } from "@/components/ui/dialog";
import {
  TaskFormData,
  useCreateCatalogTask,
  useUpdateCatalogTask,
} from "@/actions/mantenimiento/catalogo/tareas/actions";
import { useResettingState } from "@/hooks/useResettingState";
import {
  toTaskFormData,
  validateTaskFormData,
} from "@/lib/maintenanceCatalogForm";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CatalogTask } from "@/types/maintenanceCatalog";

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceId: number;
  task?: CatalogTask;
}

export function TaskDialog({
  open,
  onOpenChange,
  serviceId,
  task,
}: TaskDialogProps) {
  const formId = useId();
  const { selectedCompany } = useCompanyStore();
  const { createCatalogTask } = useCreateCatalogTask();
  const { updateCatalogTask } = useUpdateCatalogTask();
  const initialForm = useMemo<TaskFormData>(
    () => (task ? toTaskFormData(task) : emptyTask),
    [task],
  );
  const [form, setForm] = useResettingState<TaskFormData>(
    () => initialForm,
    [open, task],
  );

  const isDirty = useMemo(() => {
    if (!task) return true;
    return JSON.stringify(form) !== JSON.stringify(initialForm);
  }, [task, form, initialForm]);

  const isPending = createCatalogTask.isPending || updateCatalogTask.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompany?.slug) return;
    if (task && !isDirty) {
      onOpenChange(false);
      return;
    }

    const trimmed: TaskFormData = {
      ...form,
      task_number: form.task_number?.trim() ?? "",
      ata: form.ata?.trim() ?? "",
      description: form.description.trim(),
      reference: form.reference?.trim() ?? "",
      required_skill: form.required_skill?.trim() ?? "",
      requirements: form.requirements.map((r) => ({
        ...r,
        part_number: r.part_number?.trim() ?? "",
        description: r.description.trim(),
        notes: r.notes?.trim() ?? "",
      })),
    };

    const validationError = validateTaskFormData(trimmed);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    // Solo se cierra si guardó: ante un error el toast ya avisa y los
    // requisitos cargados deben seguir en pantalla para corregirlos.
    try {
      if (task) {
        await updateCatalogTask.mutateAsync({
          serviceId,
          taskId: task.id,
          data: trimmed,
          company: selectedCompany.slug,
        });
      } else {
        await createCatalogTask.mutateAsync({
          serviceId,
          data: trimmed,
          company: selectedCompany.slug,
        });
      }
      onOpenChange(false);
    } catch {
      // El hook de la mutación ya notificó el fallo.
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={ClipboardList}
        title={task ? "Editar tarea" : "Nueva tarea"}
        description="Tipificada con la taxonomía MSG-3 del programa de mantenimiento."
        className="sm:max-w-3xl"
        footer={
          <>
            <DialogButton
              tone="cancel"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </DialogButton>
            <DialogButton
              tone="primary"
              type="submit"
              form={formId}
              icon={
                task ? (
                  <Save className="size-4" />
                ) : (
                  <ClipboardList className="size-4" />
                )
              }
              disabled={isPending || (!!task && !isDirty)}
              busy={isPending}
              className="min-w-35"
            >
              {task ? "Guardar cambios" : "Crear tarea"}
            </DialogButton>
          </>
        }
      >
        <form id={formId} onSubmit={handleSubmit}>
          <TaskFieldsEditor value={form} onChange={setForm} />
        </form>
      </FormDialogContent>
    </Dialog>
  );
}
