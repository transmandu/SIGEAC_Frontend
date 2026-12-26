"use client";

import Image from "next/image";
import Link from "next/link";

import Logo from "@/components/misc/Logo";
import { GuestMenu } from "@/components/sidebar/GuestMenu";
import { SidebarToggle } from "@/components/sidebar/SidebarToggle";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useGuestSidebarToggle } from "@/hooks/helpers/use-guest-sidebar-toggle";
import { cn } from "@/lib/utils";

export function GuestSidebar() {
  const isOpen = useGuestSidebarToggle((state) => state.isOpen);
  const setIsOpen = useGuestSidebarToggle((state) => state.setIsOpen);

  return (
    <aside
      className={cn(
        "fixed top-0 left-0 z-20 h-dvh -translate-x-full lg:translate-x-0",
        "transition-[width] ease-in-out duration-300",
        isOpen === false ? "w-22.5" : "w-72",
      )}
    >
      <SidebarToggle isOpen={isOpen} setIsOpen={setIsOpen} />

      {/* El scroll vive en GuestMenu, no aquí: anidarlos daba dos barras. */}
      <div className="glass-panel relative flex h-full flex-col overflow-hidden px-2 py-4">
        {/* LOGO CONTAINER */}
        <div className="relative mt-4 mb-1 h-24 shrink-0">
          {/* Plegada, la barra mide 74 px útiles y el logo horizontal queda
              ilegible: se muestra solo el avión de la marca, igual que en Sidebar. */}
          <TooltipProvider disableHoverableContent>
            <Tooltip delayDuration={100}>
              <TooltipTrigger asChild>
                <Link
                  href="/"
                  aria-label="Inicio"
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <span
                    className={cn(
                      "absolute px-4 transition-opacity duration-200",
                      isOpen === false
                        ? "pointer-events-none opacity-0"
                        : "opacity-100",
                    )}
                  >
                    <Logo width={120} height={120} />
                  </span>
                  {[
                    { src: "/plane.png", theme: "dark:hidden" },
                    { src: "/plane-dark.png", theme: "hidden dark:block" },
                  ].map(({ src, theme }) => (
                    <Image
                      key={src}
                      src={src}
                      alt=""
                      width={64}
                      height={64}
                      draggable={false}
                      loading="eager"
                      className={cn(
                        "pointer-events-none absolute size-16 max-w-none select-none transition-opacity duration-200",
                        theme,
                        isOpen === false ? "opacity-100" : "opacity-0",
                      )}
                    />
                  ))}
                </Link>
              </TooltipTrigger>
              {isOpen === false && (
                <TooltipContent side="right" className="rounded-lg">
                  Inicio
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        </div>

        <GuestMenu isOpen={isOpen} />
      </div>
    </aside>
  );
}
