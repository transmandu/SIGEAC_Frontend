"use client";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { useState } from "react";
import { Eye, Pencil, Trash2, UserRound } from "lucide-react";
import { useDeleteClient } from "@/actions/aerolinea/clientes/actions";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import {
  SettingsRowActions,
  type RowAction,
} from "@/components/dropdowns/SettingsRowActions";
import { EditClientForm } from "@/components/forms/aerolinea/clientes/EditClientForm";
import { DialogButton } from "@/components/misc/DialogButton";
import { Dialog } from "@/components/ui/dialog";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { AirlineClient } from "@/types";
import { formatPhone } from "@/lib/phone";

const Field = ({
  label,
  value,
  className,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) => (
  <div className={className}>
    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
      {label}
    </p>
    <p className="text-sm font-medium">{value}</p>
  </div>
);

const ClientDropdownActions = ({ client }: { client: AirlineClient }) => {
  const { selectedCompany } = useCompanyStore();
  const { deleteClient } = useDeleteClient();
  const [openDetails, setOpenDetails] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);

  const actions: RowAction[] = [
    {
      key: "details",
      label: "Ver detalle",
      icon: Eye,
      onSelect: () => setOpenDetails(true),
    },
    {
      key: "edit",
      label: "Editar cliente",
      icon: Pencil,
      tone: "blue",
      onSelect: () => setOpenEdit(true),
    },
    {
      key: "delete",
      label: "Eliminar cliente",
      icon: Trash2,
      tone: "red",
      onSelect: () => setOpenDelete(true),
    },
  ];

  return (
    <>
      <SettingsRowActions actions={actions} tourId="clientes-actions" />

      <Dialog open={openDetails} onOpenChange={setOpenDetails}>
        <FormDialogContent
          icon={UserRound}
          title={client.name}
          description={
            <>
              {client.dni_type}-{client.dni}
            </>
          }
          footer={
            <DialogButton
              tone="secondary"
              onClick={() => setOpenDetails(false)}
            >
              Cerrar
            </DialogButton>
          }
          lockOutside={false}
          className="sm:max-w-md"
        >
          <div className="grid grid-cols-1 gap-4 py-2 sm:grid-cols-2">
            <Field label="Teléfono" value={formatPhone(client.phone) || "—"} />
            <Field label="Correo" value={client.email || "—"} />
            <Field
              label="Días de crédito"
              value={`${client.pay_credit_days ?? 0} días`}
            />
            <Field
              label="Dirección"
              value={client.address || "—"}
              className="sm:col-span-2"
            />
          </div>
        </FormDialogContent>
      </Dialog>

      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <FormDialogContent
          icon={UserRound}
          title="Editar cliente"
          description={
            <>
              Modifique lo necesario de{" "}
              <span className="font-medium text-foreground">{client.name}</span>{" "}
              ; solo se guardará lo que cambie.
            </>
          }
          className="sm:max-w-3xl"
        >
          <EditClientForm client={client} onClose={() => setOpenEdit(false)} />
        </FormDialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        title="Eliminar cliente"
        entityName={client.name}
        isPending={deleteClient.isPending}
        onConfirm={() =>
          deleteClient.mutateAsync({
            id: client.id.toString(),
            company: selectedCompany!.slug,
          })
        }
      />
    </>
  );
};

export default ClientDropdownActions;
