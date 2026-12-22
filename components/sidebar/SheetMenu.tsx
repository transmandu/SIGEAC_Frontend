"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { PanelLeftOpen, PanelLeftClose } from "lucide-react";

import { AnimatePresence, motion } from "motion/react";

import { cn } from "@/lib/utils";
import { Menu } from "@/components/sidebar/Menu";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { NavbarContextSwitcher } from "@/components/selects/NavbarContextSwitcher";
import {
  ContextSwitcherOverlay,
  SwitcherInitialMode,
} from "@/components/selects/ContextSwitcherOverlay";
import { useAuth } from "@/contexts/AuthContext";
import { useGetUserLocations } from "@/hooks/sistema/usuario/useGetUserLocations";

import { useCompanyStore } from "@/stores/CompanyStore";

import Logo from "@/components/misc/Logo";

export function SheetMenu() {
  const { user } = useAuth();
  const { selectedCompany, selectedStation } = useCompanyStore();
  const { data: locations } = useGetUserLocations(selectedCompany?.slug);

  const [open, setOpen] = useState(false);
  const [switcherState, setSwitcherState] = useState<{
    open: boolean;
    mode: SwitcherInitialMode;
    sessionId: number;
  }>({
    open: false,
    mode: "company",
    sessionId: 0,
  });

  const pathname = usePathname();

  /**
   * El Navbar es persistente, así que este Sheet ya no se desmonta al
   * navegar. Se cierra explícitamente al cambiar de ruta, comparando contra
   * la ruta previa durante el render: en un efecto, el Sheet llegaba a
   * pintarse abierto sobre la página nueva antes de cerrarse.
   */
  const [lastPathname, setLastPathname] = useState(pathname);

  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger className="lg:hidden" asChild>
          <motion.button
            whileTap={{
              scale: 0.92,
            }}
            transition={{
              duration: 0.18,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={cn(
              "glass-control",
              "relative flex items-center justify-center",
              "h-9 w-9 rounded-lg",
              "border",
              "border-slate-400/60! hover:border-blue-400/30! dark:border-slate-600/60!",
              "text-foreground/80",
              "hover:text-foreground",
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              {open ? (
                <motion.div
                  key="close"
                  initial={{
                    opacity: 0,
                    rotate: -90,
                    scale: 0.8,
                  }}
                  animate={{
                    opacity: 1,
                    rotate: 0,
                    scale: 1,
                  }}
                  exit={{
                    opacity: 0,
                    rotate: 90,
                    scale: 0.8,
                  }}
                  transition={{
                    duration: 0.22,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </motion.div>
              ) : (
                <motion.div
                  key="open"
                  initial={{
                    opacity: 0,
                    rotate: 90,
                    scale: 0.8,
                  }}
                  animate={{
                    opacity: 1,
                    rotate: 0,
                    scale: 1,
                  }}
                  exit={{
                    opacity: 0,
                    rotate: -90,
                    scale: 0.8,
                  }}
                  transition={{
                    duration: 0.22,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute"
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        </SheetTrigger>

        <SheetContent
          side="left"
          className="max-sm:w-4/5 sm:max-w-72 px-3 h-full flex flex-col"
        >
          {/* HEADER */}
          <SheetHeader>
            <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
            <SheetDescription className="sr-only">
              Seleccione una empresa y navegue por las secciones del sistema.
            </SheetDescription>
            <div className="flex justify-center items-center mt-4 mb-2 px-4 py-4 rounded-md">
              <Link
                href={`/${selectedCompany?.slug ?? ""}/dashboard`}
                className="flex items-center justify-center"
              >
                <Logo width={120} height={120} />
              </Link>
            </div>
          </SheetHeader>

          {/* COMPANY SELECT */}
          <div className="mt-2">
            <NavbarContextSwitcher
              stacked
              onRequestOpen={(mode) => {
                setOpen(false);
                setSwitcherState((prev) => ({
                  open: true,
                  mode,
                  sessionId: prev.sessionId + 1,
                }));
              }}
            />
          </div>

          {/* MENU / STATE */}
          {selectedCompany && selectedStation ? (
            <Menu isOpen scrollKey="sheet" />
          ) : (
            <p className="text-sm text-muted-foreground text-center mt-10">
              Por favor, seleccione una <strong>Empresa</strong> y una{" "}
              <strong>Estacion</strong>.
            </p>
          )}
        </SheetContent>
      </Sheet>

      <ContextSwitcherOverlay
        open={switcherState.open}
        sessionId={switcherState.sessionId}
        initialMode={switcherState.mode}
        companies={user?.companies ?? []}
        currentCompany={selectedCompany}
        currentStationId={selectedStation}
        currentStations={locations ?? []}
        onClose={() => setSwitcherState((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}
