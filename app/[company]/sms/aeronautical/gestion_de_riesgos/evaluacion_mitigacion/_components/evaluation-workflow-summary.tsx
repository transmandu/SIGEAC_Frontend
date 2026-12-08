"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { cn, getResult } from "@/lib/utils";
import { Analysis, MitigationMeasure } from "@/types/sms/mantenimiento";

import type { WorkflowStepState } from "./evaluation-workflow-helpers";
import { getWorkflowStepMeta } from "./evaluation-workflow-stepper";

type RiskLevel = "INTOLERABLE" | "TOLERABLE" | "ACEPTABLE" | "UNKNOWN";

const RISK_STYLES: Record<
  RiskLevel,
  { label: string; badge: string; dot: string }
> = {
  INTOLERABLE: {
    label: "Intolerable",
    badge:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
    dot: "bg-red-500",
  },
  TOLERABLE: {
    label: "Tolerable",
    badge:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    dot: "bg-amber-400",
  },
  ACEPTABLE: {
    label: "Aceptable",
    badge:
      "border-green-200 bg-green-50 text-green-700 dark:border-green-900/60 dark:bg-green-950/40 dark:text-green-300",
    dot: "bg-green-500",
  },
  UNKNOWN: {
    label: "Sin evaluar",
    badge: "border-border bg-muted/30 text-muted-foreground",
    dot: "bg-muted-foreground/40",
  },
};

function riskMeta(analysis?: Analysis | null) {
  if (!analysis) {
    return { result: null, meta: RISK_STYLES.UNKNOWN };
  }

  const result = `${analysis.probability}${analysis.severity}`.toUpperCase();
  const level = (getResult(result) ?? "UNKNOWN") as RiskLevel;

  return { result, meta: RISK_STYLES[level] };
}

function RiskTile({
  label,
  analysis,
}: {
  label: string;
  analysis?: Analysis | null;
}) {
  const { result, meta } = riskMeta(analysis);

  return (
    <div className="rounded-lg bg-muted/30 px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
          {label}
        </p>
        <span className={cn("size-2 rounded-full", meta.dot)} />
      </div>
      <p className="mt-1 text-xl font-semibold leading-none tabular-nums">
        {result ?? "—"}
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground">{meta.label}</p>
    </div>
  );
}

function SummaryContent({
  currentPlanAnalysis,
  currentPostMitigationAnalysis,
  currentMeasures,
  steps,
}: {
  currentPlanAnalysis: Analysis | null;
  currentPostMitigationAnalysis: Analysis | null;
  currentMeasures: MitigationMeasure[];
  steps: WorkflowStepState[];
}) {
  const totalControls = currentMeasures.reduce(
    (total, measure) => total + (measure.follow_up_controls?.length ?? 0),
    0,
  );
  const completedSteps = steps.filter((step) => step.complete).length;
  const nextStep = steps.find((step) => step.available && !step.complete);
  const nextMeta = nextStep ? getWorkflowStepMeta(nextStep.id) : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <RiskTile label="Inicial" analysis={currentPlanAnalysis} />
        <RiskTile label="Residual" analysis={currentPostMitigationAnalysis} />
      </div>

      <Separator />

      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
            Medidas
          </dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums">
            {currentMeasures.length}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
            Controles
          </dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums">
            {totalControls}
          </dd>
        </div>
      </dl>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Avance del flujo</span>
          <span className="font-medium tabular-nums">{completedSteps}/4</span>
        </div>
        <Progress
          value={(completedSteps / 4) * 100}
          className="h-1.5"
          aria-label={`${completedSteps} de 4 pasos completados`}
        />
      </div>

      {nextMeta ? (
        <div className="rounded-lg bg-muted/30 px-3 py-2.5">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
            Siguiente pendiente
          </p>
          <p className="mt-0.5 text-sm font-medium">{nextMeta.title}</p>
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <p className="text-xs font-medium">
            Ciclo de gestión completo. El riesgo residual ya está evaluado.
          </p>
        </div>
      )}
    </div>
  );
}

export function EvaluationWorkflowSummary({
  currentPlanAnalysis,
  currentPostMitigationAnalysis,
  currentMeasures,
  steps,
}: {
  currentPlanAnalysis: Analysis | null;
  currentPostMitigationAnalysis: Analysis | null;
  currentMeasures: MitigationMeasure[];
  steps: WorkflowStepState[];
}) {
  return (
    <Card className="hidden h-fit xl:sticky xl:top-6 xl:block">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Resumen del riesgo</CardTitle>
        <CardDescription>
          Vista rápida del avance y del riesgo antes y después de las medidas.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SummaryContent
          currentPlanAnalysis={currentPlanAnalysis}
          currentPostMitigationAnalysis={currentPostMitigationAnalysis}
          currentMeasures={currentMeasures}
          steps={steps}
        />
      </CardContent>
    </Card>
  );
}

export function EvaluationWorkflowMobileSummary({
  currentPlanAnalysis,
  currentPostMitigationAnalysis,
  currentMeasures,
  steps,
}: {
  currentPlanAnalysis: Analysis | null;
  currentPostMitigationAnalysis: Analysis | null;
  currentMeasures: MitigationMeasure[];
  steps: WorkflowStepState[];
}) {
  const initial = riskMeta(currentPlanAnalysis);
  const residual = riskMeta(currentPostMitigationAnalysis);

  return (
    <details className="group rounded-xl border border-border/60 bg-card xl:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="text-sm font-medium">Resumen del riesgo</span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="tabular-nums">{initial.result ?? "—"}</span>
          <ArrowRight className="size-3" />
          <span className="tabular-nums">{residual.result ?? "—"}</span>
        </span>
      </summary>
      <div className="border-t px-4 py-4">
        <SummaryContent
          currentPlanAnalysis={currentPlanAnalysis}
          currentPostMitigationAnalysis={currentPostMitigationAnalysis}
          currentMeasures={currentMeasures}
          steps={steps}
        />
      </div>
    </details>
  );
}
