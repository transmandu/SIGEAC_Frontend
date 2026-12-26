"use client";

import { useState } from "react";
import { BookOpen, Pencil, Power, PowerOff, Trash2 } from "lucide-react";

import {
  useDeleteSmsTrainingModule,
  useToggleSmsTrainingModuleActive,
} from "@/actions/general/cursos/training-modules";
import { CoursesRowActions } from "@/app/[company]/general/cursos/_components/CoursesRowActions";
import { ConfirmActionDialog } from "@/components/dialogs/shared/ConfirmActionDialog";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { CreateSmsTrainingModuleForm } from "@/components/forms/general/CreateSmsTrainingModuleForm";
import { Dialog } from "@/components/ui/dialog";
import { useCompanyStore } from "@/stores/CompanyStore";
import { SmsTrainingModule } from "@/types";

const SmsTrainingModuleDropdownActions = ({
  module,
}: {
  module: SmsTrainingModule;
}) => {
  const [openEdit, setOpenEdit] = useState(false);
  const [openToggle, setOpenToggle] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const { selectedCompany } = useCompanyStore();
  const { deleteSmsTrainingModule } = useDeleteSmsTrainingModule();
  const { toggleSmsTrainingModuleActive } = useToggleSmsTrainingModuleActive();

  return (
    <>
      <CoursesRowActions
        label={`Acciones del módulo ${module.name}`}
        actions={[
          {
            label: "Editar módulo",
            icon: Pencil,
            tone: "blue",
            onSelect: () => setOpenEdit(true),
          },
          {
            label: module.is_active ? "Desactivar módulo" : "Activar módulo",
            icon: module.is_active ? PowerOff : Power,
            tone: "default",
            onSelect: () => setOpenToggle(true),
          },
          {
            label: "Eliminar módulo",
            icon: Trash2,
            tone: "red",
            onSelect: () => setOpenDelete(true),
          },
        ]}
      />

      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <FormDialogContent
          icon={BookOpen}
          title="Editar módulo"
          description={module.name}
          className="sm:max-w-120"
        >
          <CreateSmsTrainingModuleForm
            module={module}
            onSuccess={() => setOpenEdit(false)}
          />
        </FormDialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={openToggle}
        onOpenChange={setOpenToggle}
        tone={module.is_active ? "amber" : "primary"}
        icon={module.is_active ? PowerOff : Power}
        title={module.is_active ? "Desactivar módulo" : "Activar módulo"}
        entityName={module.name}
        confirmLabel={module.is_active ? "Desactivar" : "Activar"}
        isPending={toggleSmsTrainingModuleActive.isPending}
        onConfirm={() =>
          toggleSmsTrainingModuleActive.mutateAsync({
            id: module.id,
            company: selectedCompany!.slug,
          })
        }
      >
        {module.is_active
          ? "El módulo dejará de aparecer disponible para nuevos patrones de capacitación."
          : "El módulo volverá a estar disponible para nuevos patrones de capacitación."}
      </ConfirmActionDialog>

      <ConfirmDeleteDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        title="Eliminar módulo"
        entityName={module.name}
        isPending={deleteSmsTrainingModule.isPending}
        onConfirm={() =>
          deleteSmsTrainingModule.mutateAsync({
            id: module.id,
            company: selectedCompany!.slug,
          })
        }
      />
    </>
  );
};

export default SmsTrainingModuleDropdownActions;
