"use client";

import { format } from "date-fns";
import { buildSystemGroup } from "@/lib/menus/system";
import { buildAdministrationGroup } from "@/lib/menus/administration";
import { buildDashboardGroup } from "@/lib/menus/dashboard";
import { buildDevelopmentGroup } from "@/lib/menus/development";
import { buildEngineeringGroup } from "@/lib/menus/engineering";
import { buildGeneralGroup } from "@/lib/menus/general";
import { filterMenuGroups, resolveActive } from "@/lib/menus/helpers";
import { buildHumanResourcesGroup } from "@/lib/menus/human-resources";
import { buildMaintenanceGroup } from "@/lib/menus/maintenance";
import { buildOperationGroup } from "@/lib/menus/operation";
import { buildPlanificationGroup } from "@/lib/menus/planification";
import { buildPurchasesGroups } from "@/lib/menus/purchases";
import { buildQualityControlGroup } from "@/lib/menus/quality-control";
import {
  buildQuickActionGroups,
  buildMasterQuickActionGroups,
} from "@/lib/menus/quick-actions";
import { buildProfileGroup } from "@/lib/menus/profile";
import { buildSettingsGroup } from "@/lib/menus/settings";
import { buildSmsGroup } from "@/lib/menus/sms";
import { buildSupervisorGroup } from "@/lib/menus/supervisor";
import type { Group } from "@/lib/menus/types";
import { buildWarehouseGroup } from "@/lib/menus/warehouse";
import type { Company } from "@/types";
import { companyNow } from "@/lib/date";

/**
 * Todos los grupos sin filtrar por roles ni módulos. El sidebar siempre debe
 * usar `getMenuList`; esto es para quien necesite el mapa completo de rutas a
 * etiquetas, como las migajas de `PageHeader`.
 */
export function buildMenuGroups(
  pathname: string,
  currentCompany: Company | null,
  userRoles: string[] = [],
): Group[] {
  const context = {
    pathname,
    currentCompany,
    date: format(companyNow(), "yyyy-MM-dd"),
    userRoles,
  };

  // Sin compañía solo sobreviven Perfil y Sistema, que son de master; el resto
  // de los grupos depende del tenant y armaría hrefs sin slug al que apuntar.
  if (!currentCompany) {
    return resolveActive(
      [buildProfileGroup(context), buildSystemGroup(context)],
      pathname,
    );
  }

  return resolveActive(
    [
      buildDashboardGroup(context),
      buildGeneralGroup(context),
      buildDevelopmentGroup(context),
      buildSmsGroup(context),
      ...buildPurchasesGroups(context),
      buildWarehouseGroup(context),
      buildPlanificationGroup(context),
      buildQualityControlGroup(context),
      buildOperationGroup(context),
      buildMaintenanceGroup(context),
      buildEngineeringGroup(context),
      buildAdministrationGroup(context),
      buildHumanResourcesGroup(context),
      buildSettingsGroup(context),
      buildProfileGroup(context),
      buildSystemGroup(context),
      buildSupervisorGroup(context),
    ],
    pathname,
  );
}

export function getQuickActionGroups(
  currentCompany: Company | null,
  userRoles: string[],
  availableTables?: string[] | null,
): Group[] {
  const context = {
    pathname: "",
    currentCompany,
    date: format(companyNow(), "yyyy-MM-dd"),
    userRoles,
  };

  // Sistema es de master: sus acciones existen también sin empresa elegida.
  return filterMenuGroups(
    [
      ...(currentCompany ? buildQuickActionGroups(context) : []),
      ...buildMasterQuickActionGroups(context),
    ],
    { currentCompany, userRoles, availableTables },
  );
}

export function getMenuList(
  pathname: string,
  currentCompany: Company | null,
  userRoles: string[],
  availableTables?: string[] | null,
): Group[] {
  return filterMenuGroups(
    buildMenuGroups(pathname, currentCompany, userRoles),
    {
      currentCompany,
      userRoles,
      availableTables,
    },
  );
}
