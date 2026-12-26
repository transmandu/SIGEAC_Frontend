"use client";

import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface CourseRowAction {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  tone?: "default" | "blue" | "red";
  disabled?: boolean;
  hidden?: boolean;
}

interface CoursesRowActionsProps {
  actions: CourseRowAction[];
  label?: string;
}

const DESKTOP_TONE: Record<NonNullable<CourseRowAction["tone"]>, string> = {
  default:
    "text-slate-600 hover:bg-muted hover:text-foreground dark:text-slate-300",
  blue: "text-blue-600 hover:bg-blue-500/10 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300",
  red: "text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300",
};

const MOBILE_TONE: Record<NonNullable<CourseRowAction["tone"]>, string> = {
  default: "text-foreground hover:bg-muted",
  blue: "text-blue-700 hover:bg-blue-500/10 dark:text-blue-300",
  red: "text-rose-700 hover:bg-rose-500/10 dark:text-rose-300",
};

/**
 * Menú de acciones por fila propio del bloque `general/cursos`:
 * tira horizontal de iconos con tooltip en escritorio y lista vertical
 * icono + texto en móvil.
 */
export function CoursesRowActions({
  actions,
  label = "Abrir acciones",
}: CoursesRowActionsProps) {
  const [open, setOpen] = useState(false);
  const visible = actions.filter((a) => !a.hidden);

  if (visible.length === 0) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          onClick={(e) => e.stopPropagation()}
          className="size-8 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground max-md:size-10"
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={6}
        collisionPadding={12}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
        className="w-auto p-1.5 max-md:w-52 max-md:bg-popover"
      >
        {/* Escritorio: tira de iconos con tooltip */}
        <TooltipProvider delayDuration={180}>
          <div className="hidden items-center gap-1 md:flex">
            {visible.map((action) => {
              const Icon = action.icon;
              return (
                <Tooltip key={action.label}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      disabled={action.disabled}
                      aria-label={action.label}
                      onClick={() => {
                        setOpen(false);
                        action.onSelect();
                      }}
                      className={cn(
                        "flex size-8 cursor-pointer items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                        DESKTOP_TONE[action.tone ?? "default"],
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">{action.label}</TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </TooltipProvider>

        {/* Móvil: lista vertical icono + texto */}
        <div className="flex flex-col gap-0.5 md:hidden">
          {visible.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                disabled={action.disabled}
                onClick={() => {
                  setOpen(false);
                  action.onSelect();
                }}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                  MOBILE_TONE[action.tone ?? "default"],
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{action.label}</span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
