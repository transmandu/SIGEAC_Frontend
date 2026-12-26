"use client";

import { Building2, MapPin } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface DestinationEntry {
  key: string;
  icon: typeof Building2;
  label: string;
  value: string;
  tooltip: string;
}

export const DestinationChip = ({
  icon: Icon,
  value,
  tooltip,
}: DestinationEntry) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <span className="inline-flex max-w-44 cursor-default items-center gap-1.5 rounded-md border border-border/50 bg-muted/35 px-2.5 py-1 text-xs transition-colors hover:bg-muted/60 dark:bg-slate-800/60">
        <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        <span className="truncate font-medium text-foreground">{value}</span>
      </span>
    </TooltipTrigger>
    <TooltipContent side="top" className="text-xs">
      {tooltip}
    </TooltipContent>
  </Tooltip>
);

export const DestinationBlock = ({
  entries,
}: {
  entries: DestinationEntry[];
  wrap?: boolean;
}) => {
  if (entries.length === 0) {
    return (
      <span className="text-xs text-muted-foreground/60 select-none">
        Sin destino específico
      </span>
    );
  }

  if (entries.length <= 2) {
    return (
      <div className="flex max-w-64 flex-wrap items-center justify-center gap-1.5">
        {entries.map((entry) => (
          <DestinationChip {...entry} key={entry.key} />
        ))}
      </div>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/35 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
        >
          <MapPin className="size-3.5 shrink-0 opacity-75" />
          <span>{entries.length} destinos</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="center"
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-64 max-w-[calc(100vw-2rem)] space-y-2 rounded-xl p-3"
      >
        {entries.map((entry) => (
          <div key={entry.key} className="flex items-start gap-2 text-xs">
            <entry.icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <span className="block text-muted-foreground">{entry.label}</span>
              <span className="block font-medium text-foreground wrap-anywhere">
                {entry.value}
              </span>
            </div>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
};
