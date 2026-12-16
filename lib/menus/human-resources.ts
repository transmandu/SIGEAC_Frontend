import { isPathWithin } from "@/lib/menus/helpers";
import type { GroupDef, MenuContext } from "@/lib/menus/types";
import { UserRound } from "lucide-react";

export function buildHumanResourcesGroup({
  pathname,
  currentCompany,
}: MenuContext): GroupDef {
  const slug = currentCompany?.slug;

  return {
    groupLabel: "Recursos Humanos",
    moduleValue: "human_resources",
    menus: [
      {
        href: `/${slug}/recursos_humanos/empleados`,
        label: "Empleados",
        active: isPathWithin(pathname, `/${slug}/recursos_humanos/empleados`),
        icon: UserRound,
        requiresTables: ["employees"],
        keywords: ["personal", "trabajadores", "ficha laboral", "rrhh"],
        submenus: [],
      },
    ],
  };
}
