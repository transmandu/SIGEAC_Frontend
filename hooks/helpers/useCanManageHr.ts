"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";

const hasAnyRole = (
  roles: { name: string }[] | undefined,
  allowed: readonly string[],
): boolean =>
  Boolean(
    roles?.some((role) => allowed.includes(role.name.toUpperCase())),
  );

/**
 * Permite gestionar empleados, enlaces públicos, solicitudes de registro e
 * historial laboral (SUPERUSER, JEFE_RRHH o ASISTENTE_RRHH).
 *
 * No habilita la gestión de cuentas de usuario (`/users`), que sigue siendo
 * exclusiva de `useIsSuperuser()`.
 */
export const useCanManageHr = (): boolean => {
  const isSuperuser = useIsSuperuser();
  const { user } = useAuth();

  return (
    isSuperuser || hasAnyRole(user?.roles, ["JEFE_RRHH", "ASISTENTE_RRHH"])
  );
};

/**
 * Eliminación permanente de un empleado (irreversible): solo SUPERUSER o JEFE_RRHH.
 */
export const useCanDeleteEmployee = (): boolean => {
  const isSuperuser = useIsSuperuser();
  const { user } = useAuth();

  return isSuperuser || hasAnyRole(user?.roles, ["JEFE_RRHH"]);
};
