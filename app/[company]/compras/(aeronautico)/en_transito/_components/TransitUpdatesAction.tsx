"use client";

import { useState } from "react";
import { NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { TransitArticle } from "@/types/purchase";
import { TransitUpdatesDialog } from "./TransitUpdatesDialog";

/**
 * Bitácora de tránsito. Se ofrece mientras el artículo viaja y, ya en
 * recepción, solo si dejó novedades que consultar.
 */
export function TransitUpdatesAction({ article }: { article: TransitArticle }) {
  const [open, setOpen] = useState(false);

  const count = article.transit_updates_count ?? 0;
  const inTransit = article.status?.toUpperCase() === "TRANSIT";
  const idle = article.transit_idle;

  if (!inTransit && count === 0) return null;

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Seguimiento de tránsito${count > 0 ? `, ${count} ${count === 1 ? "novedad" : "novedades"}` : ""}${idle ? `, sin noticias hace ${article.transit_idle_days} días` : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(true);
              }}
              className={cn(
                "relative h-7 w-7 max-md:size-8",
                idle
                  ? "text-amber-600 dark:text-amber-400"
                  : count > 0
                    ? "text-primary"
                    : "text-muted-foreground",
              )}
            >
              <NotebookPen className="size-3.5" />
              {(count > 0 || idle) && (
                <span
                  className={cn(
                    "absolute -top-0.5 -right-0.5 grid size-4 place-items-center rounded-full text-[10px] font-semibold text-white",
                    idle ? "bg-amber-500" : "bg-primary",
                  )}
                >
                  {count > 0 ? count : "!"}
                </span>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">
            {idle
              ? `Sin noticias del envío hace ${article.transit_idle_days} días: registre una novedad`
              : inTransit
                ? "Seguimiento de tránsito: registre novedades del envío"
                : "Seguimiento de tránsito (solo consulta)"}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {open && (
        <TransitUpdatesDialog
          articleId={article.id}
          open={open}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
}
