"use client";

import { useState } from "react";
import { MoreHorizontal, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const desktopItemBase =
  "group relative flex items-center justify-center size-9 rounded-xl transition-all duration-150 hover:bg-muted active:scale-95";
const desktopIconBase =
  "size-4 transition-transform duration-150 group-hover:scale-110";

export type ItemAction = {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  tone?: "default" | "primary" | "danger";
  /** Las acciones que el rol no puede usar no se ofrecen en vez de fallar. */
  hidden?: boolean;
};

const toneClass = {
  default: "text-foreground",
  primary: "text-primary",
  danger: "text-rose-600 dark:text-rose-400",
};

/**
 * Menú de acciones alineado a `SettingsRowActions`: barra horizontal de iconos
 * con tooltip en escritorio y lista vertical icono + texto en móvil.
 */
export function ItemActions({
  actions,
  label,
}: {
  actions: ItemAction[];
  /** Nombre accesible del disparador: "Acciones de <elemento>". */
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const visible = actions.filter((action) => !action.hidden);

  if (visible.length === 0) return null;

  return (
    <TooltipProvider delayDuration={120}>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 rounded-xl touch-manipulation max-md:size-10 max-md:active:scale-90"
            aria-label={label}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="center"
          sideOffset={4}
          collisionPadding={12}
          className="flex items-center justify-center gap-1 overflow-visible rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700/60 dark:bg-slate-900 max-md:min-w-44 max-md:flex-col max-md:items-stretch max-md:gap-0.5 max-md:p-1"
        >
          {visible.map(
            ({ label: actionLabel, icon: Icon, onSelect, tone }, index) => (
              <Tooltip key={actionLabel}>
                <TooltipTrigger asChild>
                  <span
                    className="motion-safe:max-md:animate-item-in max-md:w-full"
                    style={{ animationDelay: `${60 + index * 35}ms` }}
                  >
                    <DropdownMenuItem
                      asChild
                      className="p-0 focus:bg-transparent"
                    >
                      <button
                        type="button"
                        aria-label={actionLabel}
                        onClick={() => {
                          setOpen(false);
                          onSelect();
                        }}
                        className={cn(
                          desktopItemBase,
                          "touch-manipulation max-md:h-11 max-md:w-full max-md:justify-start max-md:gap-2.5 max-md:rounded-lg max-md:px-3 max-md:text-sm max-md:font-medium",
                          toneClass[tone ?? "default"],
                        )}
                      >
                        <Icon className={cn(desktopIconBase, "shrink-0")} />
                        <span className="hidden max-md:inline">
                          {actionLabel}
                        </span>
                      </button>
                    </DropdownMenuItem>
                  </span>
                </TooltipTrigger>
                <TooltipContent className="max-md:hidden text-xs">
                  {actionLabel}
                </TooltipContent>
              </Tooltip>
            ),
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </TooltipProvider>
  );
}
