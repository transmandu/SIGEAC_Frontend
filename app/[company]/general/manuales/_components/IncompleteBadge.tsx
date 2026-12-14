"use client";

import { AlertTriangle } from "lucide-react";

import { TagBadge } from "@/components/misc/TagBadge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MISSING_FIELD_LABELS } from "@/lib/maintenanceCatalogLabels";
import { cn } from "@/lib/utils";
import type { CatalogService } from "@/types/maintenanceCatalog";

export function IncompleteBadge({
  service,
  className,
}: {
  service: Pick<CatalogService, "is_incomplete" | "missing_fields">;
  className?: string;
}) {
  if (!service.is_incomplete) return null;

  const missingText = service.missing_fields
    .map((field) => MISSING_FIELD_LABELS[field])
    .join(", ");

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">
            <TagBadge tone="amber" className={cn("gap-1", className)}>
              <AlertTriangle className="size-3 shrink-0" />
              Incompleto
            </TagBadge>
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          Falta: {missingText}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
