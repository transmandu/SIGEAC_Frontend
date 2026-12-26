"use client";

import { useState } from "react";
import { Layers3, Pencil, Power, PowerOff, Trash2 } from "lucide-react";

import {
  useDeleteSmsTrainingModulePattern,
  useToggleSmsTrainingModulePatternActive,
} from "@/actions/general/cursos/training-modules";
import { CoursesRowActions } from "@/app/[company]/general/cursos/_components/CoursesRowActions";
import { ConfirmActionDialog } from "@/components/dialogs/shared/ConfirmActionDialog";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { CreateSmsTrainingModulePatternForm } from "@/components/forms/general/CreateSmsTrainingModulePatternForm";
import { Dialog } from "@/components/ui/dialog";
import { useCompanyStore } from "@/stores/CompanyStore";
import { SmsTrainingModulePattern } from "@/types";

const SmsTrainingModulePatternDropdownActions = ({
  pattern,
}: {
  pattern: SmsTrainingModulePattern;
}) => {
  const [openEdit, setOpenEdit] = useState(false);
  const [openToggle, setOpenToggle] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const { selectedCompany } = useCompanyStore();
  const { deleteSmsTrainingModulePattern } =
    useDeleteSmsTrainingModulePattern();
  const { toggleSmsTrainingModulePatternActive } =
    useToggleSmsTrainingModulePatternActive();

  return (
    <>
      <CoursesRowActions
        label={`Acciones del patrón ${pattern.name}`}
        actions={[
          {
            label: "Editar patrón",
            icon: Pencil,
            tone: "blue",
            onSelect: () => setOpenEdit(true),
          },
          {
            label: pattern.is_active ? "Desactivar patrón" : "Activar patrón",
            icon: pattern.is_active ? PowerOff : Power,
            tone: "default",
            onSelect: () => setOpenToggle(true),
          },
          {
            label: "Eliminar patrón",
            icon: Trash2,
            tone: "red",
            onSelect: () => setOpenDelete(true),
          },
        ]}
      />

      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <FormDialogContent
          icon={Layers3}
          title="Editar patrón"
          description={pattern.name}
          className="sm:max-w-150"
        >
          <CreateSmsTrainingModulePatternForm
            pattern={pattern}
            onSuccess={() => setOpenEdit(false)}
          />
        </FormDialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={openToggle}
        onOpenChange={setOpenToggle}
        tone={pattern.is_active ? "amber" : "primary"}
        icon={pattern.is_active ? PowerOff : Power}
        title={pattern.is_active ? "Desactivar patrón" : "Activar patrón"}
        entityName={pattern.name}
        confirmLabel={pattern.is_active ? "Desactivar" : "Activar"}
        isPending={toggleSmsTrainingModulePatternActive.isPending}
        onConfirm={() =>
          toggleSmsTrainingModulePatternActive.mutateAsync({
            id: pattern.id,
            company: selectedCompany!.slug,
          })
        }
      >
        {pattern.is_active
          ? "El patrón dejará de aparecer disponible al crear o editar grupos."
          : "El patrón volverá a estar disponible al crear o editar grupos."}
      </ConfirmActionDialog>

      <ConfirmDeleteDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        title="Eliminar patrón"
        entityName={pattern.name}
        isPending={deleteSmsTrainingModulePattern.isPending}
        onConfirm={() =>
          deleteSmsTrainingModulePattern.mutateAsync({
            id: pattern.id,
            company: selectedCompany!.slug,
          })
        }
      />
    </>
  );
};

export default SmsTrainingModulePatternDropdownActions;
