"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";

/** Roles que pueden abrir el detalle de las filas agrupadas del inventario de consulta. */
const INVENTORY_DETAIL_ROLES: readonly string[] = [
  "ENGINEERING",
  "JEFE_PLANIFICACION",
  "ANALISTA_PLANIFICACION",
  "JEFE_MANTENIMIENTO",
];

/** El resto de usuarios solo ve el stock: la fila agrupada no abre detalle. */
export const useCanViewInventoryDetails = (): boolean => {
  const { user } = useAuth();
  const isSuperuser = useIsSuperuser();

  return (
    isSuperuser ||
    !!user?.roles?.some((role) => INVENTORY_DETAIL_ROLES.includes(role.name))
  );
};
