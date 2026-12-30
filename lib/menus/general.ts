import { WAREHOUSE_ROLES } from "@/lib/inventory-access";
import { isPathWithin } from "@/lib/menus/helpers";
import type { GroupDef, MenuContext } from "@/lib/menus/types";
import {
  CalendarRange,
  ClipboardList,
  PackageSearch,
  Presentation,
  ShieldCheck,
  BookCheck,
  BookOpen,
} from "lucide-react";

export function buildGeneralGroup({
  pathname,
  currentCompany,
}: MenuContext): GroupDef {
  const inventoryHref = `/${currentCompany?.slug}/general/inventario_articulos`;

  return {
    groupLabel: "General",
    menus: [
      {
        href: `/${currentCompany?.slug}/general/calendario`,
        label: "Calendario de Eventos",
        requiresTables: ["calendar_events"],
        active: isPathWithin(
          pathname,
          `/${currentCompany?.slug}/general/calendario`,
        ),
        icon: CalendarRange,
        roles: [],
        submenus: [],
      },
      {
        href: `/${currentCompany?.slug}/general/cursos`,
        label: "Cursos",
        requiresTables: ["courses"],
        roles: ["SUPERUSER", "JEFE_SMS", "ANALISTA_SMS"],
        active: isPathWithin(
          pathname,
          `/${currentCompany?.slug}/general/cursos`,
        ),
        icon: Presentation,
        submenus: [
          {
            href: `/${currentCompany?.slug}/general/cursos`,
            label: "Cursos",
            requiresTables: ["courses"],
            roles: ["SUPERUSER", "JEFE_SMS", "ANALISTA_SMS"],
          },
          {
            href: `/${currentCompany?.slug}/general/cursos/matriz-capacitacion`,
            label: "Programación de Personal Aeronáutico",
            requiresTables: ["courses"],
            roles: ["SUPERUSER", "JEFE_SMS", "ANALISTA_SMS"],
          },
          {
            href: `/${currentCompany?.slug}/general/cursos/estadisticas`,
            label: "Estadísticas",
            requiresTables: ["courses"],
            roles: ["SUPERUSER", "JEFE_SMS", "ANALISTA_SMS"],
          },
          {
            href: `/${currentCompany?.slug}/general/cursos/certificados`,
            label: "Certificados",
            requiresTables: ["certificates"],
            roles: ["SUPERUSER", "JEFE_SMS", "ANALISTA_SMS"],
          },

          {
            href: `/${currentCompany?.slug}/general/cursos/resumen`,
            label: "Resumen",
            requiresTables: ["courses"],
            roles: ["SUPERUSER", "JEFE_SMS", "ANALISTA_SMS"],
          },
        ],
      },
      {
        href: "",
        label: "SMS",
        active: isPathWithin(
          pathname,
          `/${currentCompany?.slug}/general/reporte`,
        ),
        icon: ShieldCheck,
        roles: [],
        submenus: [
          {
            href: `/${currentCompany?.slug}/general/reporte/voluntario`,
            label: "Reporte Voluntario",
            requiresTables: ["voluntary_reports"],
            roles: [],
          },
          {
            href: `/${currentCompany?.slug}/general/reporte/obligatorio`,
            label: "Reporte Obligatorio",
            requiresTables: ["obligatory_reports"],
            roles: [],
          },
          {
            href: `/${currentCompany?.slug}/general/reporte/codigos_qr`,
            label: "Códigos QR",
            roles: [],
          },
          {
            href: `/${currentCompany?.slug}/general/reporte/pagina_de_sms`,
            label: "Página Principal SMS",
            roles: [],
          },
        ],
      },
      {
        href: inventoryHref,
        label: "Inventario",
        requiresTables: ["general_articles"],
        active: isPathWithin(pathname, inventoryHref),
        icon: PackageSearch,
        roles: [],
        excludedRoles: [...WAREHOUSE_ROLES],
        submenus: [],
      },
      {
        href: `/${currentCompany?.slug}/general/requisiciones`,
        label: "Solicitudes de Compra",
        requiresTables: ["requisition_orders"],
        active: isPathWithin(
          pathname,
          `/${currentCompany?.slug}/general/requisiciones`,
        ),
        icon: ClipboardList,
        roles: [],
        excludedRoles: [
          "ANALISTA_COMPRAS",
          "JEFE_COMPRAS",
          "ASISTENTE_COMPRAS",
        ],
        submenus: [],
      },
      {
        href: `/${currentCompany?.slug}/general/manuales`,
        label: "Manuales de Mtto.",
        requiresTables: ["maintenance_catalog_manuals"],
        active: isPathWithin(
          pathname,
          `/${currentCompany?.slug}/general/manuales`,
        ),
        icon: BookOpen,
        roles: ["SUPERUSER"],
        requiresOmac: true,
        submenus: [],
      },
      {
        href: `/${currentCompany?.slug}/general/biblioteca`,
        label: "Biblioteca Digital",
        requiresTables: ["library_documents"],
        active: isPathWithin(
          pathname,
          `/${currentCompany?.slug}/general/biblioteca`,
        ),
        icon: BookCheck,
        roles: currentCompany?.isOMAC
          ? [
              "SUPERUSER",
              "JEFE_SMS",
              "ANALISTA_SMS",
              "COORDINADOR_SMS",
              "GERENTE_SMS",
            ]
          : [],
        submenus: [],
      },
    ],
  };
}
