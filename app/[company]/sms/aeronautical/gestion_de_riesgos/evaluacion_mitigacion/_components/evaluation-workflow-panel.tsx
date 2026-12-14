import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RiskAssessment } from "@/types/sms/mantenimiento";

import { EvaluationControlsTab } from "./evaluation-controls-tab";
import {
  EvaluationWorkflowPanelProps,
  getNextIncompleteStep,
  getWorkflowSteps,
  WorkflowTabValue,
} from "./evaluation-workflow-helpers";
import { EvaluationWorkflowHeader } from "./evaluation-workflow-header";
import { EvaluationMeasuresTab } from "./evaluation-measures-tab";
import { EvaluationPlanTab } from "./evaluation-plan-tab";
import { EvaluationPostAnalysisTab } from "./evaluation-post-analysis-tab";
import {
  EvaluationWorkflowStepper,
  getWorkflowStepMeta,
  WORKFLOW_STEPS,
} from "./evaluation-workflow-stepper";
import {
  EvaluationWorkflowMobileSummary,
  EvaluationWorkflowSummary,
} from "./evaluation-workflow-summary";

export function EvaluationWorkflowPanel({
  company,
  selectedNotification,
  currentMitigationPlan,
  currentPlanAnalysis,
  currentPostMitigationAnalysis,
  currentMeasures,
  onChangeNotification,
}: EvaluationWorkflowPanelProps) {
  const hasPlanAndAnalysis = Boolean(
    currentMitigationPlan && currentPlanAnalysis,
  );
  const hasPostMitigationAnalysis = Boolean(currentPostMitigationAnalysis);

  const steps = useMemo(
    () =>
      getWorkflowSteps({
        hasPlanAndAnalysis,
        hasPostMitigationAnalysis,
        currentMeasures,
      }),
    [hasPlanAndAnalysis, hasPostMitigationAnalysis, currentMeasures],
  );

  const [activeStep, setActiveStep] = useState<WorkflowTabValue>(() =>
    getNextIncompleteStep(steps),
  );

  const [isPlanFormOpen, setIsPlanFormOpen] = useState(false);
  const [isRiskAssessmentFormOpen, setIsRiskAssessmentFormOpen] =
    useState(false);
  const [isPostAnalysisFormOpen, setIsPostAnalysisFormOpen] = useState(false);
  const [measureEditorId, setMeasureEditorId] = useState<number | "new" | null>(
    null,
  );
  const [controlEditorKey, setControlEditorKey] = useState<string | null>(null);
  const [expandedMeasureIds, setExpandedMeasureIds] = useState<number[]>([]);
  const [expandedControlIds, setExpandedControlIds] = useState<number[]>([]);
  const [assessmentDraft, setAssessmentDraft] = useState<RiskAssessment | null>(
    null,
  );

  const currentRiskAssessment =
    assessmentDraft || selectedNotification.risk_assessment || null;
  const hasRiskAssessment = Boolean(currentRiskAssessment);

  const activeState = steps.find((step) => step.id === activeStep) ?? steps[0];
  const activeMeta = getWorkflowStepMeta(activeStep);
  const currentIndex = WORKFLOW_STEPS.findIndex(
    (step) => step.id === activeStep,
  );
  const previousMeta =
    currentIndex > 0 ? WORKFLOW_STEPS[currentIndex - 1] : null;
  const previousState = previousMeta
    ? steps.find((step) => step.id === previousMeta.id)
    : null;
  const nextPendingState = activeState?.complete
    ? WORKFLOW_STEPS.filter((step) => step.step > activeMeta.step)
        .map((step) => steps.find((item) => item.id === step.id))
        .find((state) => state?.available && !state.complete)
    : undefined;
  const nextPendingMeta = nextPendingState
    ? getWorkflowStepMeta(nextPendingState.id)
    : null;

  const goToStep = (step: WorkflowTabValue) => {
    setActiveStep(step);
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <Card className="min-w-0 overflow-hidden">
          <EvaluationWorkflowHeader
            selectedNotification={selectedNotification}
            onChangeNotification={onChangeNotification}
          />

          <div className="border-b border-border/60 px-4 py-3 sm:px-5">
            <EvaluationWorkflowStepper
              steps={steps}
              activeStep={activeStep}
              onStepChange={goToStep}
            />
          </div>

          <CardContent className="space-y-5 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-4">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold leading-tight">
                  {activeMeta.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {activeMeta.hint}
                </p>
              </div>
            </div>

            {activeStep === "plan" ? (
              <EvaluationPlanTab
                company={company}
                selectedNotification={selectedNotification}
                currentMitigationPlan={currentMitigationPlan}
                currentPlanAnalysis={currentPlanAnalysis}
                currentRiskAssessment={currentRiskAssessment}
                hasRiskAssessment={hasRiskAssessment}
                hasPlanAndAnalysis={hasPlanAndAnalysis}
                isRiskAssessmentFormOpen={isRiskAssessmentFormOpen}
                isPlanFormOpen={isPlanFormOpen}
                setIsRiskAssessmentFormOpen={setIsRiskAssessmentFormOpen}
                setIsPlanFormOpen={setIsPlanFormOpen}
                onAssessmentSaved={setAssessmentDraft}
              />
            ) : null}

            {activeStep === "measures" ? (
              <EvaluationMeasuresTab
                hasPlanAndAnalysis={hasPlanAndAnalysis}
                currentMitigationPlan={currentMitigationPlan}
                currentMeasures={currentMeasures}
                measureEditorId={measureEditorId}
                expandedMeasureIds={expandedMeasureIds}
                setMeasureEditorId={setMeasureEditorId}
                setExpandedMeasureIds={setExpandedMeasureIds}
                onGoToStep={goToStep}
              />
            ) : null}

            {activeStep === "controls" ? (
              <EvaluationControlsTab
                company={company}
                hasPlanAndAnalysis={hasPlanAndAnalysis}
                currentMeasures={currentMeasures}
                controlEditorKey={controlEditorKey}
                expandedControlIds={expandedControlIds}
                setControlEditorKey={setControlEditorKey}
                setExpandedControlIds={setExpandedControlIds}
                onGoToStep={goToStep}
              />
            ) : null}

            {activeStep === "post-analysis" ? (
              <EvaluationPostAnalysisTab
                selectedNotification={selectedNotification}
                currentMitigationPlan={currentMitigationPlan}
                currentPlanAnalysis={currentPlanAnalysis}
                currentPostMitigationAnalysis={currentPostMitigationAnalysis}
                currentMeasures={currentMeasures}
                hasPlanAndAnalysis={hasPlanAndAnalysis}
                hasPostMitigationAnalysis={hasPostMitigationAnalysis}
                isPostAnalysisFormOpen={isPostAnalysisFormOpen}
                setIsPostAnalysisFormOpen={setIsPostAnalysisFormOpen}
                onGoToStep={goToStep}
              />
            ) : null}

            <div className="flex flex-col-reverse gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-muted-foreground">
                {activeState?.complete ? (
                  <>
                    <CheckCircle2 className="size-3.5 text-emerald-600" />
                    {!nextPendingMeta
                      ? "Puedes revisar los pasos anteriores."
                      : "Paso completado. Puedes revisar o continuar."}
                  </>
                ) : (
                  "Completa este paso para habilitar el siguiente."
                )}
              </p>

              <div className="flex justify-end gap-2 sm:shrink-0">
                {previousMeta ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => goToStep(previousMeta.id)}
                    disabled={!previousState?.available}
                  >
                    <ArrowLeft className="mr-2 size-4" />
                    Anterior
                  </Button>
                ) : null}

                {nextPendingMeta && nextPendingState ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => goToStep(nextPendingState.id)}
                  >
                    Continuar: {nextPendingMeta.shortTitle}
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                ) : null}

                {!activeState?.available ? (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Lock className="size-3" />
                    Bloqueado
                  </span>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>

        <EvaluationWorkflowMobileSummary
          currentPlanAnalysis={currentPlanAnalysis}
          currentPostMitigationAnalysis={currentPostMitigationAnalysis}
          currentMeasures={currentMeasures}
          steps={steps}
        />
      </div>

      <EvaluationWorkflowSummary
        currentPlanAnalysis={currentPlanAnalysis}
        currentPostMitigationAnalysis={currentPostMitigationAnalysis}
        currentMeasures={currentMeasures}
        steps={steps}
      />
    </div>
  );
}
