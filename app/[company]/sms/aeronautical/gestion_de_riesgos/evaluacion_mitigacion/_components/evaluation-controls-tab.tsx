"use client";

import { Dispatch, SetStateAction } from "react";
import { Plus } from "lucide-react";

import CreateFollowUpControl from "@/components/forms/mantenimiento/sms/CreateFollowUpControl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MitigationMeasure } from "@/types/sms/mantenimiento";

import { toggleNumericId } from "./evaluation-workflow-helpers";
import { FollowUpControlCard } from "./follow-up-control-card";
import { WorkflowLockedState } from "./evaluation-workflow-shared";
import type { WorkflowTabValue } from "./evaluation-workflow-helpers";
import { getMeasureControls } from "./workflow-helpers";

type EvaluationControlsTabProps = {
  company: string;
  hasPlanAndAnalysis: boolean;
  currentMeasures: MitigationMeasure[];
  controlEditorKey: string | null;
  expandedControlIds: number[];
  setControlEditorKey: Dispatch<SetStateAction<string | null>>;
  setExpandedControlIds: Dispatch<SetStateAction<number[]>>;
  onGoToStep: (step: WorkflowTabValue) => void;
};

export function EvaluationControlsTab({
  company,
  hasPlanAndAnalysis,
  currentMeasures,
  controlEditorKey,
  expandedControlIds,
  setControlEditorKey,
  setExpandedControlIds,
  onGoToStep,
}: EvaluationControlsTabProps) {
  if (!hasPlanAndAnalysis) {
    return (
      <WorkflowLockedState
        message="Primero registra el plan y el análisis de riesgo del paso 1."
        actionLabel="Ir al plan"
        onAction={() => onGoToStep("plan")}
      />
    );
  }

  if (!currentMeasures.length) {
    return (
      <WorkflowLockedState
        message="Necesitas al menos una medida de mitigación registrada en el paso 2."
        actionLabel="Ir a medidas"
        onAction={() => onGoToStep("measures")}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="divide-y divide-border/60">
        {currentMeasures.map((measure, index) => {
          const controls = getMeasureControls(measure);
          const createControlKey = `new-${measure.id}`;
          const isCreatingControl = controlEditorKey === createControlKey;

          return (
            <section key={measure.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm font-medium">
                      {measure.description}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {controls.length}{" "}
                      {controls.length === 1
                        ? "control registrado"
                        : "controles registrados"}
                    </p>
                  </div>
                </div>

                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <Badge variant="outline" className="font-normal">
                    {controls.length}
                  </Badge>
                  {!isCreatingControl ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-full sm:w-auto"
                      onClick={() => setControlEditorKey(createControlKey)}
                    >
                      <Plus className="mr-2 size-4" />
                      Agregar control
                    </Button>
                  ) : null}
                </div>
              </div>

              {isCreatingControl ? (
                <div className="mt-3 rounded-lg bg-primary/5 p-4 sm:ml-8.5">
                  <p className="mb-3 text-sm font-medium">
                    Nuevo control de seguimiento
                  </p>
                  <CreateFollowUpControl
                    mitigationMeasureId={measure.id}
                    onSuccess={() => setControlEditorKey(null)}
                    onCancel={() => setControlEditorKey(null)}
                  />
                </div>
              ) : null}

              {controls.length ? (
                <div className="mt-3 divide-y divide-border/50 sm:ml-8.5">
                  {controls.map((control, controlIndex) => {
                    const editControlKey = `edit-${control.id}`;
                    const isEditing = controlEditorKey === editControlKey;
                    const isExpanded = expandedControlIds.includes(control.id);

                    return (
                      <FollowUpControlCard
                        key={control.id}
                        company={company}
                        control={control}
                        index={controlIndex}
                        measureId={measure.id}
                        isExpanded={isExpanded}
                        isEditing={isEditing}
                        onToggleExpand={() =>
                          setExpandedControlIds((ids) =>
                            toggleNumericId(ids, control.id),
                          )
                        }
                        onToggleEdit={() => {
                          setControlEditorKey((value) =>
                            value === editControlKey ? null : editControlKey,
                          );
                          setExpandedControlIds((ids) =>
                            ids.includes(control.id)
                              ? ids
                              : [...ids, control.id],
                          );
                        }}
                        onCloseEdit={() => setControlEditorKey(null)}
                      />
                    );
                  })}
                </div>
              ) : !isCreatingControl ? (
                <p className="mt-2 text-sm text-muted-foreground sm:ml-8.5">
                  Sin controles de seguimiento registrados.
                </p>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
