"use client";

import { Boxes, FilePlus2, Package, Plane, Plus } from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { CreateAeronauticalRequisitionForm } from "@/components/forms/mantenimiento/compras/CreateAeronauticalRequisitionForm";
import { CreateGeneralRequisitionForm } from "@/components/forms/mantenimiento/compras/CreateGeneralRequisitionForm";
import { CreateWarehouseRequisitionForm } from "@/components/forms/mantenimiento/compras/CreateWarehouseRequisitionForm";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import {
  SegmentedTabs,
  SegmentedTabsContent,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";
import { cn } from "@/lib/utils";

type TabType = "AERONAUTICAL" | "WAREHOUSE" | "GENERAL";

const TAB_CONFIG: Record<
  TabType,
  { label: string; icon: typeof Plane }
> = {
  AERONAUTICAL: { label: "Aeronáutica", icon: Plane },
  WAREHOUSE: { label: "Almacén", icon: Boxes },
  GENERAL: { label: "General", icon: Package },
};

export function GeneralModuleRequisitionDialog() {
  const { user } = useAuth();
  const [open, setOpen] = useActionDialog("crear-solicitud");

  const userRoles = user?.roles?.map((role) => role.name) ?? [];
  const hasRole = (...roles: string[]) =>
    roles.some((role) => userRoles.includes(role));

  const isWarehouseUser = hasRole("JEFE_ALMACEN", "ANALISTA_ALMACEN");
  const isMaintenanceUser = hasRole(
    "ANALISTA_PLANIFICACION",
    "JEFE_PLANIFICACION",
    "JEFE_MANTENIMIENTO",
    "ENGINEERING",
  );
  const isPurchasingUser = hasRole(
    "SUPERUSER",
    "ANALISTA_COMPRAS",
    "JEFE_COMPRAS",
  );

  const showWarehouse = isWarehouseUser || isPurchasingUser;
  const showAeronautical = isMaintenanceUser || isPurchasingUser;
  const showGeneral = !isWarehouseUser || isPurchasingUser;

  const tabs: TabType[] = [
    ...(showAeronautical ? (["AERONAUTICAL"] as const) : []),
    ...(showWarehouse ? (["WAREHOUSE"] as const) : []),
    ...(showGeneral ? (["GENERAL"] as const) : []),
  ];

  const defaultTab = tabs[0] ?? "GENERAL";
  const singleWarehouse = tabs.length === 1 && showWarehouse;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <ActionTriggerButton className="max-sm:w-full">
          <Plus className="mr-1.5 size-4" />
          Nueva solicitud
        </ActionTriggerButton>
      </DialogTrigger>

      <FormDialogContent
        className={cn("sm:max-w-215", isWarehouseUser && "sm:max-w-240")}
        icon={FilePlus2}
        title="Nueva solicitud de compra"
        description={
          singleWarehouse
            ? "Cree una solicitud para reponer artículos de almacén."
            : "Seleccione el tipo de solicitud que desea crear."
        }
      >
        {tabs.length === 1 ? (
          <>
            {showWarehouse && (
              <CreateWarehouseRequisitionForm
                onClose={() => setOpen(false)}
                itemLabelSize={isWarehouseUser ? "lg" : "default"}
              />
            )}

            {!showWarehouse && showAeronautical && (
              <CreateAeronauticalRequisitionForm
                onClose={() => setOpen(false)}
              />
            )}

            {!showWarehouse && !showAeronautical && showGeneral && (
              <CreateGeneralRequisitionForm
                isEditing={false}
                onClose={() => setOpen(false)}
              />
            )}
          </>
        ) : (
          <SegmentedTabs defaultValue={defaultTab}>
            <SegmentedTabsList className="mb-4">
              {tabs.map((tab) => {
                const { label, icon: Icon } = TAB_CONFIG[tab];
                return (
                  <SegmentedTabsTrigger key={tab} value={tab}>
                    <Icon className="size-4" />
                    {label}
                  </SegmentedTabsTrigger>
                );
              })}
            </SegmentedTabsList>

            {showAeronautical && (
              <SegmentedTabsContent value="AERONAUTICAL" className="mt-4">
                <CreateAeronauticalRequisitionForm
                  onClose={() => setOpen(false)}
                />
              </SegmentedTabsContent>
            )}

            {showWarehouse && (
              <SegmentedTabsContent value="WAREHOUSE" className="mt-4">
                <CreateWarehouseRequisitionForm
                  onClose={() => setOpen(false)}
                  itemLabelSize={isWarehouseUser ? "lg" : "default"}
                />
              </SegmentedTabsContent>
            )}

            {showGeneral && (
              <SegmentedTabsContent value="GENERAL" className="mt-4">
                <CreateGeneralRequisitionForm
                  isEditing={false}
                  onClose={() => setOpen(false)}
                />
              </SegmentedTabsContent>
            )}
          </SegmentedTabs>
        )}
      </FormDialogContent>
    </Dialog>
  );
}
