import { ChevronsDownUp, ChevronsUpDown } from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface MenuBulkControlsProps {
  onExpand: () => void;
  onCollapse: () => void;
}

const BUTTON_CLASS =
  "flex size-7 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors duration-200 hover:border-border/70 hover:bg-muted/40 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/20";

/**
 * Desplegar y plegar el menú de a un nivel por clic: los grupos y, un clic más
 * adentro, los submenús. Solo el SUPERUSER, que es quien puede plegar grupos,
 * ve toda la lista y la necesita para orientarse.
 */
export function MenuBulkControls({
  onExpand,
  onCollapse,
}: MenuBulkControlsProps) {
  return (
    <div className="mx-2 flex h-7 items-center gap-1">
      <span className="h-px flex-1 bg-border/60" />

      <TooltipProvider disableHoverableContent>
        <Tooltip delayDuration={100}>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label="Desplegar un nivel"
              onClick={onExpand}
              className={BUTTON_CLASS}
            >
              <ChevronsUpDown className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="rounded-lg">
            Desplegar un nivel
          </TooltipContent>
        </Tooltip>

        <Tooltip delayDuration={100}>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label="Plegar un nivel"
              onClick={onCollapse}
              className={BUTTON_CLASS}
            >
              <ChevronsDownUp className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="rounded-lg">
            Plegar un nivel
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
