"use client";

import { Check, Lock } from "lucide-react";

import { cn } from "@/lib/utils";

import type {
  WorkflowStepState,
  WorkflowTabValue,
} from "./evaluation-workflow-helpers";

export type WorkflowStepMeta = {
  id: WorkflowTabValue;
  step: number;
  title: string;
  shortTitle: string;
  hint: string;
};

export const WORKFLOW_STEPS: WorkflowStepMeta[] = [
  {
    id: "plan",
    step: 1,
    title: "Analizar y planificar",
    shortTitle: "Plan",
    hint: "Estima el riesgo inicial y documenta el plan de mitigación.",
  },
  {
    id: "measures",
    step: 2,
    title: "Definir medidas",
    shortTitle: "Medidas",
    hint: "Concreta acciones, responsables y fechas para controlar el riesgo.",
  },
  {
    id: "controls",
    step: 3,
    title: "Registrar controles",
    shortTitle: "Controles",
    hint: "Añade evidencia del seguimiento de cada medida.",
  },
  {
    id: "post-analysis",
    step: 4,
    title: "Evaluar riesgo residual",
    shortTitle: "Residual",
    hint: "Compara el riesgo después de aplicar las medidas y cierra el ciclo.",
  },
];

export const getWorkflowStepMeta = (id: WorkflowTabValue) =>
  WORKFLOW_STEPS.find((step) => step.id === id) ?? WORKFLOW_STEPS[0];

export function EvaluationWorkflowStepper({
  steps,
  activeStep,
  onStepChange,
}: {
  steps: WorkflowStepState[];
  activeStep: WorkflowTabValue;
  onStepChange: (step: WorkflowTabValue) => void;
}) {
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {WORKFLOW_STEPS.map((step) => {
        const state = steps.find((item) => item.id === step.id);
        const isActive = activeStep === step.id;
        const isAvailable = state?.available ?? false;
        const isComplete = state?.complete ?? false;

        return (
          <li key={step.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onStepChange(step.id)}
              disabled={!isAvailable}
              aria-current={isActive ? "step" : undefined}
              aria-label={`Paso ${step.step}: ${step.title}`}
              title={
                isAvailable
                  ? step.hint
                  : "Completa el paso anterior para habilitar este paso."
              }
              className={cn(
                "flex w-full items-start gap-1.5 rounded-lg border px-2 py-2 text-left transition-colors",
                isActive
                  ? "border-primary bg-primary/5"
                  : "border-border/60 bg-background",
                isAvailable
                  ? "hover:border-primary/50 hover:bg-muted/30"
                  : "cursor-not-allowed opacity-55",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
                  isComplete
                    ? "bg-emerald-600 text-white dark:bg-emerald-500"
                    : isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {isComplete ? (
                  <Check className="size-3" />
                ) : isAvailable ? (
                  step.step
                ) : (
                  <Lock className="size-2.5" />
                )}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-semibold">
                  {step.shortTitle}
                </span>
                <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">
                  {isComplete
                    ? "Listo"
                    : isAvailable
                      ? isActive
                        ? "En curso"
                        : "Pendiente"
                      : "Bloqueado"}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
