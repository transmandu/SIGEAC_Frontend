"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";

const COURSE_MANAGER_ROLES = new Set(["JEFE_SMS", "ANALISTA_SMS"]);

/**
 * Fuente única de verdad en el cliente para saber si el usuario puede
 * gestionar cursos, certificados y matriz de capacitación:
 * `SUPERUSER` (rol global vía `useIsSuperuser`) o `JEFE_SMS` / `ANALISTA_SMS`.
 */
export const useCanManageCourses = (): boolean => {
  const { user } = useAuth();
  const isSuperuser = useIsSuperuser();

  if (isSuperuser) return true;

  return Boolean(
    user?.roles?.some((role) =>
      COURSE_MANAGER_ROLES.has(role.name?.toUpperCase() ?? ""),
    ),
  );
};
