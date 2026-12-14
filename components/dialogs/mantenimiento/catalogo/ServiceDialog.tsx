"use client";

import { useId, useState } from "react";
import { Save, Wrench } from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { ServiceForm } from "@/components/forms/mantenimiento/catalogo/ServiceForm";
import { DialogButton } from "@/components/misc/DialogButton";
import { Dialog } from "@/components/ui/dialog";
import {
  ServiceFormData,
  useCreateCatalogService,
  useUpdateCatalogService,
} from "@/actions/mantenimiento/catalogo/servicios/actions";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CatalogManual, CatalogService } from "@/types/maintenanceCatalog";

interface ServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  service?: CatalogService;
  /** Alta desde el detalle de un manual: queda fijo y habilita las tareas. */
  lockedManual?: CatalogManual;
}

export function ServiceDialog({
  open,
  onOpenChange,
  service,
  lockedManual,
}: ServiceDialogProps) {
  const formId = useId();
  const [isDirty, setIsDirty] = useState(!service);
  const { selectedCompany } = useCompanyStore();
  const { createCatalogService } = useCreateCatalogService();
  const { updateCatalogService } = useUpdateCatalogService();

  const isPending =
    createCatalogService.isPending || updateCatalogService.isPending;

  const handleSubmit = async (data: ServiceFormData) => {
    if (!selectedCompany?.slug) return;

    // El diálogo se cierra solo si la mutación pasó: ante un 422/409 el toast
    // de error ya avisa y lo escrito debe seguir en pantalla para corregirlo.
    try {
      if (service) {
        await updateCatalogService.mutateAsync({
          id: service.id,
          data,
          company: selectedCompany.slug,
        });
      } else {
        await createCatalogService.mutateAsync({
          data,
          company: selectedCompany.slug,
        });
      }
      onOpenChange(false);
    } catch {
      // El hook de la mutación ya notificó el fallo.
    }
  };

  const description = service
    ? "Actualice los datos generales, intervalos y aeronaves aplicables. Las tareas se gestionan desde el panel del servicio."
    : lockedManual
      ? `Lo que ${lockedManual.name} declara: el servicio y sus tareas se registran juntos.`
      : "Las tareas y sus requisitos se pueden agregar después desde el panel del servicio.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={Wrench}
        title={
          service
            ? "Editar servicio o certificado"
            : "Nuevo servicio o certificado"
        }
        description={description}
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
                service ? (
                  <Save className="size-4" />
                ) : (
                  <Wrench className="size-4" />
                )
              }
              disabled={isPending || (!!service && !isDirty)}
              busy={isPending}
              className="min-w-35"
            >
              {service ? "Guardar cambios" : "Crear servicio"}
            </DialogButton>
          </>
        }
      >
        <ServiceForm
          formId={formId}
          hideSubmit
          // El formulario guarda su estado internamente: sin remontarlo, un
          // alta cancelada reaparece escrita en la siguiente apertura.
          key={`${service?.id ?? "new"}-${String(open)}`}
          service={service}
          lockedManual={lockedManual}
          isPending={isPending}
          onDirtyChange={setIsDirty}
          onSubmit={handleSubmit}
        />
      </FormDialogContent>
    </Dialog>
  );
}
