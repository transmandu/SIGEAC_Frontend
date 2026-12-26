"use client";

import { useState } from "react";

import { fullScreenOnMobile } from "@/components/dialogs/shared/FormDialogContent";
import { TagBadge } from "@/components/misc/TagBadge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface ActionStep {
  title: string;
  role?: string;
  items: string[];
}

interface HangarActionPlanDialogProps {
  title: string;
  actionSteps: ActionStep[];
  children: React.ReactNode;
}

/**
 * Diálogo de pasos del plan de respuesta exclusivo del portal SMS de Hangar 74.
 * Replica `ActionPlanDialog` con acentos amarillos corporativos sin modificar
 * el diálogo global usado por Transmandu.
 */
export function HangarActionPlanDialog({
  title,
  actionSteps,
  children,
}: HangarActionPlanDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <div
        onClick={() => setIsOpen(true)}
        className="flex w-full cursor-pointer items-stretch"
      >
        {children}
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent
          aria-describedby={undefined}
          className={cn(
            "overflow-y-auto p-4 sm:max-h-[85dvh] sm:w-[calc(100%-2rem)] sm:max-w-2xl sm:p-6 lg:max-w-4xl",
            fullScreenOnMobile,
          )}
        >
          <DialogHeader>
            <DialogTitle className="pr-8 text-center text-lg font-semibold sm:text-xl md:text-2xl">
              {title}
            </DialogTitle>
          </DialogHeader>

          <div className="mt-4 space-y-4">
            {actionSteps.map((step, index) => (
              <Card
                key={index}
                className="rounded-xl border border-slate-200 border-l-4 border-l-amber-500 bg-white shadow-xs dark:border-slate-700/60 dark:border-l-amber-400 dark:bg-slate-900/60"
              >
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-semibold text-slate-950 sm:size-8 sm:text-sm">
                      {index + 1}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="mb-1.5 text-sm font-bold leading-tight sm:mb-2.5 sm:text-base md:text-lg">
                        {step.title}
                      </h3>

                      {step?.role && (
                        <TagBadge tone="amber" className="mb-2">
                          {step.role}
                        </TagBadge>
                      )}

                      <ol className="space-y-2">
                        {step.items.map((item, itemIndex) => (
                          <li
                            key={itemIndex}
                            className="flex items-start text-xs sm:text-sm md:text-base"
                          >
                            <span className="mt-0.5 mr-2 shrink-0 font-bold text-amber-600 tabular-nums dark:text-amber-400">
                              {itemIndex + 1}.
                            </span>
                            <span className="w-full whitespace-normal wrap-break-word leading-relaxed">
                              {item}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
