"use client";

import { CheckIcon, ListFilter, ListRestart } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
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

export interface FilterMenuGroup {
  title: string;
  options: { label: string; value: string }[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

export function FilterMenu({
  groups,
  onReset,
  iconOnly,
  className,
}: {
  groups: FilterMenuGroup[];
  /** Limpia todos los grupos en una sola actualización atómica (evita pisar cierres de estado). */
  onReset?: () => void;
  iconOnly?: boolean;
  className?: string;
}) {
  const active = groups.reduce((total, g) => total + g.selected.length, 0);

  const toggle = (group: FilterMenuGroup, value: string) =>
    group.onChange(
      group.selected.includes(value)
        ? group.selected.filter((v) => v !== value)
        : [...group.selected, value],
    );

  const trigger = (
    <Button
      type="button"
      variant="outline"
      aria-label="Filtros"
      className={cn(
        "relative h-8 shrink-0 rounded-md border-slate-200/80 bg-white/80 text-xs font-medium text-foreground shadow-xs transition-colors max-sm:h-10 max-sm:text-base dark:border-slate-700/60 dark:bg-slate-900/60",
        "hover:border-primary/40 hover:bg-background hover:text-primary",
        "focus-visible:ring-2 focus-visible:ring-primary/20",
        iconOnly ? "size-8 px-0 max-sm:size-10" : "px-3",
        active > 0 && "border-primary/40 text-primary",
        className,
      )}
    >
      <ListFilter className={cn("size-3.5", !iconOnly && "mr-1.5")} />
      {!iconOnly && "Filtros"}
      {active > 0 && (
        <span
          className={cn(
            "grid size-4 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground tabular-nums",
            iconOnly ? "absolute -right-1 -top-1" : "ml-1.5",
          )}
        >
          {active}
        </span>
      )}
    </Button>
  );

  return (
    <Popover>
      {iconOnly ? (
        <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>{trigger}</PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs max-md:hidden">
              Filtros
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ) : (
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      )}

      <PopoverContent
        className="w-60 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-popover p-0 shadow-lg dark:border-slate-700/60"
        align="center"
        sideOffset={8}
        collisionPadding={12}
      >
        <Command>
          <CommandList>
            {groups.map((group, index) => (
              <div key={group.title}>
                {index > 0 && <CommandSeparator />}
                <CommandGroup heading={group.title}>
                  {group.options.map((option) => {
                    const isSelected = group.selected.includes(option.value);

                    return (
                      <CommandItem
                        key={option.value}
                        value={`${group.title} ${option.label}`}
                        onSelect={() => toggle(group, option.value)}
                      >
                        <div
                          className={cn(
                            "mr-2 flex size-4 shrink-0 items-center justify-center rounded-sm border border-primary",
                            isSelected
                              ? "bg-primary text-primary-foreground"
                              : "opacity-50 [&_svg]:invisible",
                          )}
                        >
                          <CheckIcon className="size-3.5" aria-hidden="true" />
                        </div>
                        {option.label}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </div>
            ))}

            {active > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    onSelect={() => {
                      if (onReset) {
                        onReset();
                      } else {
                        groups.forEach((g) => g.onChange([]));
                      }
                    }}
                    className="justify-center text-center"
                  >
                    <ListRestart className="mr-2 size-4" />
                    Restablecer filtros
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
