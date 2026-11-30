"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { CollapseMenuButton } from "@/components/sidebar/CollapseMenuButton";
import { MenuBulkControls } from "@/components/sidebar/MenuBulkControls";
import { MenuSkeleton } from "@/components/sidebar/MenuSkeleton";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useMenuInputs } from "@/hooks/helpers/use-session-snapshot";
import { getMenuList } from "@/lib/menu-list";
import {
  collapsedGroupsKey,
  getGroupOpen,
  getSidebarScroll,
  setGroupOpen,
  setSidebarScroll,
} from "@/lib/sidebar-state";

interface MenuProps {
  isOpen: boolean | undefined;
  /** Distingue la barra de escritorio del panel móvil al recordar el scroll. */
  scrollKey?: string;
}

// Devuelve {} en el servidor, donde no hay localStorage: el primer render debe
// coincidir con el del cliente o Next reporta un hydration mismatch.
function readCollapsedGroups(storageKey: string): Record<string, boolean> {
  if (typeof window === "undefined") return {};

  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

export function Menu({ isOpen, scrollKey = "sidebar" }: MenuProps) {
  const pathname = usePathname();
  const { selectedCompany } = useCompanyStore();
  const storageKey = useMemo(
    () => collapsedGroupsKey(selectedCompany?.slug),
    [selectedCompany?.slug],
  );

  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});
  // La clave cambia al cambiar de empresa, y cada empresa recuerda sus propios
  // grupos cerrados. Se ajusta durante el render en vez de en un efecto: así no
  // hay un primer pintado con los grupos abiertos que luego salta al estado real.
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  if (loadedKey !== storageKey) {
    setLoadedKey(storageKey);
    setCollapsedGroups(readCollapsedGroups(storageKey));
  }

  const {
    roles: userRoles,
    tables,
    ready,
  } = useMenuInputs(selectedCompany?.slug);
  const isSuperUser = userRoles.includes("SUPERUSER");

  const toggleGroup = (groupLabel: string) => {
    setCollapsedGroups((prev) => {
      const next = {
        ...prev,
        [groupLabel]: !prev[groupLabel],
      };

      localStorage.setItem(storageKey, JSON.stringify(next));

      return next;
    });
  };

  // Memoize the menu list to prevent unnecessary recalculations
  const menuList = useMemo(
    () => getMenuList(pathname, selectedCompany, userRoles, tables),
    [pathname, selectedCompany, userRoles, tables],
  );

  // Los submenús guardan su propio estado, así que además de persistirlo para
  // los que no están montados (grupo plegado) se les avisa a los que sí lo
  // están. Cada orden lleva un id nuevo para no reaplicarse al remontarse.
  const [bulkCommand, setBulkCommand] = useState<{
    id: number;
    open: boolean;
  } | null>(null);

  // Qué submenús (los que cuelgan de una opción) hay en la lista. Con
  // `visibleOnly` se descartan los de un grupo plegado, que no se ven.
  const submenuKeys = (visibleOnly: boolean) =>
    menuList.flatMap(({ groupLabel, menus }) => {
      if (visibleOnly && groupLabel && collapsedGroups[groupLabel]) return [];

      return menus
        .filter((menu) => menu.submenus.length > 0)
        .map((menu) => `${storageKey}:${groupLabel}:${menu.label}`);
    });

  const setGroupsCollapsed = (collapsed: boolean) => {
    const next = { ...collapsedGroups };

    for (const { groupLabel } of menuList) {
      if (groupLabel) next[groupLabel] = collapsed;
    }

    localStorage.setItem(storageKey, JSON.stringify(next));
    setCollapsedGroups(next);
  };

  const setSubmenusOpen = (open: boolean) => {
    for (const key of submenuKeys(false)) setGroupOpen(key, open);

    setBulkCommand((prev) => ({ id: (prev?.id ?? 0) + 1, open }));
  };

  // Por niveles, de afuera hacia adentro: primero se abren los grupos y, con
  // otro clic, los submenús de sus opciones. Plegar es el camino inverso:
  // primero se cierran los submenús y, con otro clic, los grupos.
  const expandOneLevel = () => {
    const someGroupFolded = menuList.some(
      ({ groupLabel }) => groupLabel && collapsedGroups[groupLabel],
    );

    if (someGroupFolded) setGroupsCollapsed(false);
    else setSubmenusOpen(true);
  };

  const collapseOneLevel = () => {
    const someSubmenuOpen = submenuKeys(true).some((key) => getGroupOpen(key));

    if (someSubmenuOpen) setSubmenusOpen(false);
    else setGroupsCollapsed(true);
  };

  // La posición del scroll se recuerda aparte del componente: si el menú se
  // remonta o la lista de opciones cambia de tamaño (el navegador recorta el
  // scroll al encogerse el contenido), se vuelve donde el usuario estaba.
  const scrollRef = useRef<HTMLDivElement>(null);
  const userScrollingRef = useRef(false);
  const userScrollTimerRef = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    const saved = getSidebarScroll(scrollKey);
    if (el && saved > 0 && el.scrollTop !== saved) el.scrollTop = saved;
  }, [menuList, scrollKey, ready]);

  // Se rearma con cada `scroll` mientras el usuario sigue moviendo (arrastre de
  // la barra, inercia táctil), así la ventana no corta un gesto largo.
  const markUserScroll = () => {
    userScrollingRef.current = true;
    window.clearTimeout(userScrollTimerRef.current);
    userScrollTimerRef.current = window.setTimeout(() => {
      userScrollingRef.current = false;
    }, 200);
  };

  // Solo se guarda el scroll que origina el usuario: el recorte automático del
  // navegador también dispara `scroll` y pisaría la posición buena.
  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    if (userScrollingRef.current) {
      setSidebarScroll(scrollKey, event.currentTarget.scrollTop);
      markUserScroll();
    }
  };

  const getItemClassName = (active: boolean) =>
    cn(
      // my-0.5 en vez de m-1: el margen lateral recortaba cada item por
      // ambos lados y lo desalineaba del encabezado de grupo, que no lo lleva.
      // pl-4 fijo en ambos estados: con el ancho de la barra colapsada el icono
      // queda centrado sin moverse, así que plegar solo recorta la etiqueta.
      "group relative my-0.5 h-11 w-full justify-start overflow-hidden rounded-xl border pl-4 pr-2 text-[13px] transition-colors duration-200",
      "border-transparent bg-transparent text-muted-foreground hover:border-border/70 hover:bg-muted/40 hover:text-foreground",
      active &&
        "border-border/80 bg-muted/60 text-foreground shadow-xs shadow-black/5",
    );

  if (!ready) return <MenuSkeleton isOpen={isOpen} />;

  return (
    // Scroll nativo en vez de ScrollArea de Radix: el thumb virtual de Radix
    // se recalcula en JS y el menú bajaba a tirones. El nativo hereda la
    // inercia y el suavizado del sistema.
    <div
      // Con otra empresa el menú se monta de cero: sin esto conservaría la
      // posición del scroll y los submenús abiertos de la anterior.
      key={storageKey}
      ref={scrollRef}
      onScroll={handleScroll}
      onWheel={markUserScroll}
      onTouchMove={markUserScroll}
      onPointerDown={markUserScroll}
      onKeyDown={markUserScroll}
      className="flex-1 overflow-y-auto overscroll-contain scrollbar-modern"
    >
      <nav className="mt-6 w-full" aria-label="Navegación principal">
        {isSuperUser && isOpen !== false && (
          <MenuBulkControls
            onExpand={expandOneLevel}
            onCollapse={collapseOneLevel}
          />
        )}
        <ul className="flex flex-col items-start gap-2 px-1 pb-4">
          {menuList.map(({ groupLabel, menus }, index) => {
            const isCollapsed = collapsedGroups[groupLabel] ?? false;

            return (
              <li
                className={cn("w-full", groupLabel ? "pt-3" : "")}
                key={groupLabel || `group-${index}`}
              >
                {groupLabel ? (
                  <div className="relative mx-2 mb-2 h-7">
                    <TooltipProvider>
                      <Tooltip delayDuration={100}>
                        <TooltipTrigger asChild>
                          <div
                            aria-hidden={isOpen !== false}
                            className={cn(
                              "absolute inset-0 flex items-center justify-center transition-opacity duration-200",
                              isOpen === false
                                ? "opacity-100"
                                : "pointer-events-none opacity-0",
                            )}
                          >
                            <span className="h-px w-8 rounded-full bg-border" />
                          </div>
                        </TooltipTrigger>
                        {isOpen === false && (
                          <TooltipContent side="right" className="rounded-lg">
                            <p>{groupLabel}</p>
                          </TooltipContent>
                        )}
                      </Tooltip>
                    </TooltipProvider>

                    <button
                      type="button"
                      tabIndex={isOpen === false ? -1 : 0}
                      onClick={() =>
                        isSuperUser && groupLabel && toggleGroup(groupLabel)
                      }
                      className={cn(
                        "group absolute inset-0 flex w-full items-center gap-3 rounded-xl px-2 transition-opacity duration-200",
                        "overflow-hidden",
                        isOpen === false && "pointer-events-none opacity-0",

                        // SOLO interactivo si es superuser
                        isSuperUser ? "cursor-pointer" : "cursor-default",
                      )}
                    >
                      {/* Hover SOLO para superuser */}
                      {isSuperUser && (
                        <span className="absolute inset-0 rounded-xl opacity-0 transition-opacity duration-200 group-hover:opacity-100 bg-muted/30" />
                      )}

                      <p
                        className={cn(
                          // min-w-0 shrink en vez de un max-w fijo: el encabezado
                          // usa el ancho que haya y solo trunca si de verdad falta.
                          "relative z-10 min-w-0 shrink truncate text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground/90 transition-colors",

                          // SOLO hover effect si es superuser
                          isSuperUser && "group-hover:text-foreground",
                        )}
                      >
                        {groupLabel}
                      </p>

                      <span
                        className={cn(
                          "relative z-10 h-px flex-1 bg-border/60 transition-colors",

                          // hover SOLO si es superuser
                          isSuperUser && "group-hover:bg-border/80",
                        )}
                      />

                      {isSuperUser && (
                        <ChevronDown
                          className={cn(
                            "relative z-10 size-3 shrink-0 text-muted-foreground transition-all duration-200 group-hover:text-foreground/90",
                            isCollapsed && "-rotate-90",
                          )}
                        />
                      )}
                    </button>
                  </div>
                ) : (
                  <p className="pb-2"></p>
                )}

                {(!isSuperUser || !isCollapsed) &&
                  menus.map(({ href, label, icon: Icon, active, submenus }) =>
                    submenus.length === 0 ? (
                      <div className="w-full" key={`${label}|${href}`}>
                        <TooltipProvider disableHoverableContent>
                          <Tooltip delayDuration={100}>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                className={getItemClassName(active)}
                                asChild
                              >
                                <Link
                                  href={href}
                                  aria-current={active ? "page" : undefined}
                                >
                                  <span
                                    className={cn(
                                      "absolute left-0 top-1/2 h-6 w-0.75 -translate-y-1/2 rounded-r-full bg-primary opacity-0 transition-opacity duration-200",
                                      active && "opacity-100",
                                    )}
                                  />
                                  <span
                                    className={cn(
                                      "flex size-8 shrink-0 items-center justify-center rounded-lg border border-transparent bg-muted/30 text-muted-foreground transition-all duration-200 group-hover:border-border/60 group-hover:bg-background/70 group-hover:text-foreground",
                                      active && "glass-control text-foreground",
                                      "mr-3",
                                    )}
                                  >
                                    <Icon size={18} />
                                  </span>
                                  <p
                                    className={cn(
                                      "min-w-0 flex-1 truncate text-left text-[13px] font-medium transition-opacity duration-200",
                                      isOpen === false && "opacity-0",
                                    )}
                                  >
                                    {label}
                                  </p>
                                </Link>
                              </Button>
                            </TooltipTrigger>

                            {isOpen === false && (
                              <TooltipContent
                                side="right"
                                className="rounded-lg"
                              >
                                {label}
                              </TooltipContent>
                            )}
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    ) : (
                      <div className="w-full" key={`${label}|${href}`}>
                        <CollapseMenuButton
                          stateKey={`${storageKey}:${groupLabel}:${label}`}
                          icon={Icon}
                          label={label}
                          active={active}
                          submenus={submenus}
                          isOpen={isOpen}
                          command={bulkCommand}
                        />
                      </div>
                    ),
                  )}
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
