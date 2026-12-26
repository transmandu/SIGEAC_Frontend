"use client";

import { useState } from "react";
import { Pencil, Trash2, UsersRound } from "lucide-react";

import { useDeleteSmsTrainingGroup } from "@/actions/general/cursos/training-groups";
import { CoursesRowActions } from "@/app/[company]/general/cursos/_components/CoursesRowActions";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { CreateSmsTrainingGroupForm } from "@/components/forms/general/CreateSmsTrainingGroupForm";
import { Dialog } from "@/components/ui/dialog";
import { useCompanyStore } from "@/stores/CompanyStore";
import { SmsTrainingGroup } from "@/types";

const SmsTrainingGroupDropdownActions = ({
  group,
}: {
  group: SmsTrainingGroup;
}) => {
  const [openEdit, setOpenEdit] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const { selectedCompany } = useCompanyStore();
  const { deleteSmsTrainingGroup } = useDeleteSmsTrainingGroup();

  return (
    <>
      <CoursesRowActions
        label={`Acciones del grupo ${group.name}`}
        actions={[
          {
            label: "Editar grupo",
            icon: Pencil,
            tone: "blue",
            onSelect: () => setOpenEdit(true),
          },
          {
            label: "Eliminar grupo",
            icon: Trash2,
            tone: "red",
            onSelect: () => setOpenDelete(true),
          },
        ]}
      />

      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <FormDialogContent
          icon={UsersRound}
          title="Editar grupo de capacitación"
          description={
            <>
              Modifique los cargos incluidos en{" "}
              <span className="font-medium text-foreground">{group.name}</span>.
            </>
          }
          className="sm:max-w-120"
        >
          <CreateSmsTrainingGroupForm
            group={group}
            onSuccess={() => setOpenEdit(false)}
          />
        </FormDialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        title="Eliminar grupo de capacitación"
        entityName={group.name}
        isPending={deleteSmsTrainingGroup.isPending}
        onConfirm={() =>
          deleteSmsTrainingGroup.mutateAsync({
            id: group.id,
            company: selectedCompany!.slug,
          })
        }
      />
    </>
  );
};

export default SmsTrainingGroupDropdownActions;
