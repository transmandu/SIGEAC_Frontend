"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";

/** Roles autorizados para crear, editar, eliminar y asignar etiquetas de inventario. */
const INVENTORY_TAG_MANAGER_ROLES: readonly string[] = [
  "JEFE_ALMACEN",
  "JEFE_MANTENIMIENTO",
  "ANALISTA_ALMACEN",
];

export const useCanManageInventoryTags = (): boolean => {
  const { user } = useAuth();
  const isSuperuser = useIsSuperuser();

  return (
    isSuperuser ||
    !!user?.roles?.some((role) =>
      INVENTORY_TAG_MANAGER_ROLES.includes(role.name),
    )
  );
};
