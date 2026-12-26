"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { PanelLeftOpen, PanelLeftClose } from "lucide-react";

import { AnimatePresence, motion } from "motion/react";

import { cn } from "@/lib/utils";

import { GuestMenu } from "@/components/sidebar/GuestMenu";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import Logo from "@/components/misc/Logo";

export function GuestSheetMenu() {
  const [open, setOpen] = useState(false);

  const pathname = usePathname();

  /**
   * El GuestNavbar es persistente, así que este Sheet ya no se desmonta
   * al navegar. Se cierra explícitamente al cambiar de ruta, comparando
   * contra la ruta previa durante el render: ver la nota en SheetMenu.
   */
  const [lastPathname, setLastPathname] = useState(pathname);

  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="lg:hidden" asChild>
        <motion.button
          type="button"
          aria-label="Abrir menú de navegación"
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
            Accesos disponibles para invitados
          </SheetDescription>
          <div className="flex justify-center items-center mt-4 mb-2 px-4 py-4 rounded-md">
            <Link href="/" className="flex items-center justify-center">
              <Logo width={120} height={120} />
            </Link>
          </div>
        </SheetHeader>

        {/* MENU */}
        <GuestMenu isOpen />
      </SheetContent>
    </Sheet>
  );
}
