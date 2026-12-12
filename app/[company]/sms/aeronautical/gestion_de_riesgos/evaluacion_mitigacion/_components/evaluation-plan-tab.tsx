"use client";

import { useState } from "react";
import { PencilLine, Plus, Sparkles } from "lucide-react";

import CreateMitigationPlanAnalysis from "@/components/forms/mantenimiento/sms/CreateMitigationPlanAnalysis";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn, getResult } from "@/lib/utils";
import {
  Analysis,
  HazardNotification,
  MitigationPlan,
  RiskAssessment,
} from "@/types/sms/mantenimiento";

import { RiskAssessmentForm } from "./risk-assessment-form";
import {
  EmptyWorkflowState,
  PlanSummary,
  RiskAssessmentSummary,
} from "./evaluation-workflow-shared";

type EvaluationPlanTabProps = {
  company: string;
  selectedNotification: HazardNotification;
  currentMitigationPlan: MitigationPlan | null;
  currentPlanAnalysis: Analysis | null;
  currentRiskAssessment: RiskAssessment | null;
  hasRiskAssessment: boolean;
  hasPlanAndAnalysis: boolean;
  isRiskAssessmentFormOpen: boolean;
  isPlanFormOpen: boolean;
  setIsRiskAssessmentFormOpen: (
    open: boolean | ((value: boolean) => boolean),
  ) => void;
  setIsPlanFormOpen: (open: boolean | ((value: boolean) => boolean)) => void;
  onAssessmentSaved: (assessment: RiskAssessment | null) => void;
};

const RISK_LEVEL_CLASSES: Record<string, string> = {
  INTOLERABLE:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
  TOLERABLE:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
  ACEPTABLE:
    "border-green-200 bg-green-50 text-green-700 dark:border-green-900/60 dark:bg-green-950/40 dark:text-green-300",
};

function InitialRiskSummary({ analysis }: { analysis: Analysis | null }) {
  if (!analysis) {
    return (
      <p className="text-sm text-muted-foreground">
        El riesgo inicial se calcula con la probabilidad y la severidad que
        registres en el plan.
      </p>
    );
  }

  const result = `${analysis.probability}${analysis.severity}`.toUpperCase();
  const level = getResult(result);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-2xl font-semibold leading-none tabular-nums">
        {result}
      </span>
      <Badge
        variant="outline"
        className={level ? RISK_LEVEL_CLASSES[level] : undefined}
      >
        {level ?? "Sin clasificar"}
      </Badge>
      <span className="text-xs text-muted-foreground">
        Probabilidad {analysis.probability} · Severidad {analysis.severity}
      </span>
    </div>
  );
}

export function EvaluationPlanTab({
  company,
  selectedNotification,
  currentMitigationPlan,
  currentPlanAnalysis,
  currentRiskAssessment,
  hasRiskAssessment,
  hasPlanAndAnalysis,
  isRiskAssessmentFormOpen,
  isPlanFormOpen,
  setIsRiskAssessmentFormOpen,
  setIsPlanFormOpen,
  onAssessmentSaved,
}: EvaluationPlanTabProps) {
  const [showAssessmentDetail, setShowAssessmentDetail] = useState(false);
  const assessmentAnalysis: Analysis | null = currentRiskAssessment?.severity
    ? {
        id: currentRiskAssessment.id,
        probability: String(currentRiskAssessment.probability),
        severity: currentRiskAssessment.severity,
        result:
          currentRiskAssessment.result ??
          `${currentRiskAssessment.probability}${currentRiskAssessment.severity}`,
        type: "assessment",
      }
    : null;
  const initialRiskAnalysis = currentPlanAnalysis ?? assessmentAnalysis;

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 sm:flex-1">
            <p className="text-sm font-medium">Riesgo inicial</p>
            <p className="text-xs text-muted-foreground">
              Estimación de referencia antes de aplicar las medidas.
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            variant={isRiskAssessmentFormOpen ? "ghost" : "outline"}
            className="w-full shrink-0 sm:w-auto"
            onClick={() => {
              if (!isRiskAssessmentFormOpen) setShowAssessmentDetail(false);
              setIsRiskAssessmentFormOpen((value) => !value);
            }}
          >
            <Sparkles className="mr-2 size-4" />
            {isRiskAssessmentFormOpen
              ? "Cerrar cuestionario"
              : hasRiskAssessment
                ? "Editar cuestionario"
                : "Usar cuestionario"}
          </Button>
        </div>

        <InitialRiskSummary analysis={initialRiskAnalysis} />

        {hasRiskAssessment && !isRiskAssessmentFormOpen ? (
          <button
            type="button"
            onClick={() => setShowAssessmentDetail((value) => !value)}
            className="text-xs font-medium text-primary underline underline-offset-4"
          >
            {showAssessmentDetail
              ? "Ocultar detalle del cuestionario"
              : "Ver detalle del cuestionario"}
          </button>
        ) : null}

        {hasRiskAssessment &&
        showAssessmentDetail &&
        !isRiskAssessmentFormOpen ? (
          <div className="rounded-lg bg-muted/30 p-4">
            <RiskAssessmentSummary assessment={currentRiskAssessment} />
          </div>
        ) : null}

        {isRiskAssessmentFormOpen ? (
          <div className="rounded-lg bg-muted/20 p-4">
            <RiskAssessmentForm
              company={company}
              selectedNotification={selectedNotification}
              currentAssessment={currentRiskAssessment}
              onSaved={(assessment) => {
                onAssessmentSaved(assessment);
                setIsRiskAssessmentFormOpen(false);
              }}
            />
          </div>
        ) : null}
      </section>

      <Separator />

      <section className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 sm:flex-1">
            <p className="text-sm font-medium">Plan de mitigación</p>
            <p className="text-xs text-muted-foreground">
              Documenta el enfoque, las consecuencias y la valoración del
              riesgo.
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            className="w-full shrink-0 sm:w-auto"
            variant={
              isPlanFormOpen
                ? "ghost"
                : hasPlanAndAnalysis
                  ? "outline"
                  : "default"
            }
            onClick={() => setIsPlanFormOpen((value) => !value)}
          >
            {isPlanFormOpen ? (
              "Cerrar"
            ) : hasPlanAndAnalysis ? (
              <>
                <PencilLine className="mr-2 size-4" />
                Editar plan
              </>
            ) : (
              <>
                <Plus className="mr-2 size-4" />
                Registrar plan
              </>
            )}
          </Button>
        </div>

        {isPlanFormOpen ? (
          <div className="rounded-lg bg-muted/20 p-4">
            <CreateMitigationPlanAnalysis
              key={`plan-${selectedNotification.id}-${currentMitigationPlan?.id || "new"}-${currentPlanAnalysis?.id || "new"}`}
              hazardNotification={selectedNotification}
              initialData={{
                mitigationPlan: currentMitigationPlan,
                analysis: currentPlanAnalysis,
              }}
              suggestedAnalysis={
                currentRiskAssessment?.severity
                  ? {
                      probability: String(currentRiskAssessment.probability),
                      severity: currentRiskAssessment.severity,
                    }
                  : null
              }
              onSuccess={() => setIsPlanFormOpen(false)}
              onCancel={() => setIsPlanFormOpen(false)}
            />
          </div>
        ) : hasPlanAndAnalysis ? (
          <div className="rounded-lg bg-muted/20 p-4">
            <PlanSummary
              mitigationPlan={currentMitigationPlan}
              analysis={currentPlanAnalysis}
            />
          </div>
        ) : (
          <EmptyWorkflowState message="Todavía no hay un plan de mitigación registrado. Regístralo para continuar con las medidas." />
        )}
      </section>
    </div>
  );
}
