"use client";

import { Dispatch, SetStateAction } from "react";
import { ArrowRight, Info, Plus } from "lucide-react";

import CreateMitigationMeasure from "@/components/forms/mantenimiento/sms/CreateMitigationMeasure";
import { Button } from "@/components/ui/button";
import { MitigationMeasure, MitigationPlan } from "@/types/sms/mantenimiento";

import {
  EmptyWorkflowState,
  WorkflowLockedState,
} from "./evaluation-workflow-shared";
import { toggleNumericId } from "./evaluation-workflow-helpers";
import { MeasureCard } from "./measure-card";
import type { WorkflowTabValue } from "./evaluation-workflow-helpers";
import { getMeasureControls } from "./workflow-helpers";

type EvaluationMeasuresTabProps = {
  hasPlanAndAnalysis: boolean;
  currentMitigationPlan: MitigationPlan | null;
  currentMeasures: MitigationMeasure[];
  measureEditorId: number | "new" | null;
  expandedMeasureIds: number[];
  setMeasureEditorId: Dispatch<SetStateAction<number | "new" | null>>;
  setExpandedMeasureIds: Dispatch<SetStateAction<number[]>>;
  onGoToStep: (step: WorkflowTabValue) => void;
};

export function EvaluationMeasuresTab({
  hasPlanAndAnalysis,
  currentMitigationPlan,
  currentMeasures,
  measureEditorId,
  expandedMeasureIds,
  setMeasureEditorId,
  setExpandedMeasureIds,
  onGoToStep,
}: EvaluationMeasuresTabProps) {
  const isCreating = measureEditorId === "new";

  if (!hasPlanAndAnalysis || !currentMitigationPlan) {
    return (
      <WorkflowLockedState
        message="Primero registra el plan y el análisis de riesgo del paso 1."
        actionLabel="Ir al plan"
        onAction={() => onGoToStep("plan")}
      />
    );
  }

  return (
    <div className="space-y-4">
      {currentMeasures.length > 0 || isCreating ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {currentMeasures.length
              ? `${currentMeasures.length} ${
                  currentMeasures.length === 1
                    ? "medida registrada"
                    : "medidas registradas"
                }`
              : "Nueva medida"}
          </p>

          {!isCreating && currentMeasures.length > 0 ? (
            <Button
              type="button"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => setMeasureEditorId("new")}
            >
              <Plus className="mr-2 size-4" />
              Agregar medida
            </Button>
          ) : null}
        </div>
      ) : null}

      {isCreating ? (
        <div className="rounded-lg bg-primary/5 p-4">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium">Nueva medida de mitigación</p>
              <p className="text-xs text-muted-foreground">
                Define una acción concreta, su responsable y su fecha.
              </p>
            </div>
          </div>
          <CreateMitigationMeasure
            mitigationPlanId={currentMitigationPlan.id}
            onSuccess={() => setMeasureEditorId(null)}
            onCancel={() => setMeasureEditorId(null)}
          />
        </div>
      ) : null}

      {currentMeasures.length ? (
        <div className="divide-y divide-border/60">
          {currentMeasures.map((measure, index) => {
            const controls = getMeasureControls(measure);
            const isEditing = measureEditorId === measure.id;
            const isExpanded = expandedMeasureIds.includes(measure.id);

            return (
              <MeasureCard
                key={measure.id}
                measure={measure}
                index={index}
                controlsCount={controls.length}
                isExpanded={isExpanded}
                isEditing={isEditing}
                mitigationPlanId={currentMitigationPlan.id}
                onToggleExpand={() =>
                  setExpandedMeasureIds((ids) =>
                    toggleNumericId(ids, measure.id),
                  )
                }
                onToggleEdit={() => {
                  setMeasureEditorId((value) =>
                    value === measure.id ? null : measure.id,
                  );
                  setExpandedMeasureIds((ids) =>
                    ids.includes(measure.id) ? ids : [...ids, measure.id],
                  );
                }}
                onCloseEdit={() => setMeasureEditorId(null)}
              />
            );
          })}
        </div>
      ) : !isCreating ? (
        <EmptyWorkflowState message="Registra la primera medida para que el plan tenga acciones concretas.">
          <Button
            type="button"
            size="sm"
            className="mt-3"
            onClick={() => setMeasureEditorId("new")}
          >
            <Plus className="mr-2 size-4" />
            Agregar primera medida
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </EmptyWorkflowState>
      ) : null}

      {currentMeasures.length ? (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Info className="size-3" />
          Los controles de seguimiento se registran en el paso 3, por cada
          medida.
        </p>
      ) : null}
    </div>
  );
}
