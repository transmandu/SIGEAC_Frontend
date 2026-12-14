"use client";

import { ChevronDown, ChevronUp, PencilLine } from "lucide-react";

import CreateMitigationMeasure from "@/components/forms/mantenimiento/sms/CreateMitigationMeasure";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { MitigationMeasure } from "@/types/sms/mantenimiento";

import { MeasureDetails } from "./evaluation-workflow-shared";

type MeasureCardProps = {
  measure: MitigationMeasure;
  index: number;
  controlsCount: number;
  isExpanded: boolean;
  isEditing: boolean;
  mitigationPlanId: number;
  onToggleExpand: () => void;
  onToggleEdit: () => void;
  onCloseEdit: () => void;
};

export function MeasureCard({
  measure,
  index,
  controlsCount,
  isExpanded,
  isEditing,
  mitigationPlanId,
  onToggleExpand,
  onToggleEdit,
  onCloseEdit,
}: MeasureCardProps) {
  return (
    <div className="py-3.5 first:pt-0 last:pb-0">
      <button
        type="button"
        onClick={onToggleExpand}
        aria-expanded={isExpanded}
        className="flex w-full items-start justify-between gap-3 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">
            {index + 1}
          </span>
          <div className="min-w-0 space-y-1">
            <p className="line-clamp-2 text-sm font-medium">
              {measure.description}
            </p>
            <p className="text-xs text-muted-foreground">
              Responsable: {measure.implementation_responsible}
              <span className="mx-1.5">·</span>
              Fecha: {formatDate(measure.estimated_date)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Badge variant="outline" className="font-normal">
            {controlsCount} control{controlsCount === 1 ? "" : "es"}
          </Badge>
          {isExpanded ? (
            <ChevronUp className="size-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="size-4 text-muted-foreground" />
          )}
        </div>
      </button>

      {isExpanded ? (
        <div className="mt-3 space-y-4 rounded-lg bg-muted/30 p-3.5 sm:ml-8.5">
          <MeasureDetails measure={measure} />

          {isEditing ? (
            <div className="border-t border-border/60 pt-4">
              <CreateMitigationMeasure
                mitigationPlanId={mitigationPlanId}
                initialData={measure}
                onSuccess={onCloseEdit}
                onCancel={onCloseEdit}
              />
            </div>
          ) : (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onToggleEdit}
              >
                <PencilLine className="mr-2 size-4" />
                Editar medida
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
