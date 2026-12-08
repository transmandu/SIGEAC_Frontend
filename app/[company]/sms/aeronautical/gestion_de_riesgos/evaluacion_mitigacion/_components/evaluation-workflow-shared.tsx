"use client";

import { ArrowRight, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import {
  Analysis,
  MitigationMeasure,
  MitigationPlan,
  RiskAssessment,
} from "@/types/sms/mantenimiento";

import { getProbabilityLabel } from "./evaluation-workflow-helpers";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { formatInstant } from "@/lib/date";

export function SummaryField({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80">
        {label}
      </p>
      <p className="text-sm leading-6">
        {value || "Sin información registrada"}
      </p>
    </div>
  );
}

export function EmptyWorkflowState({
  message,
  children,
}: {
  message: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-border/70 bg-muted/20 p-5 text-sm text-muted-foreground">
      <p>{message}</p>
      {children}
    </div>
  );
}

export function WorkflowLockedState({
  message,
  actionLabel,
  onAction,
}: {
  message: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-border/70 bg-muted/20 p-5">
      <div className="flex items-start gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Lock className="size-4" />
        </span>
        <div>
          <p className="text-sm font-medium">Este paso está bloqueado</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{message}</p>
        </div>
      </div>
      <Button type="button" size="sm" variant="outline" onClick={onAction}>
        {actionLabel}
        <ArrowRight className="ml-2 size-4" />
      </Button>
    </div>
  );
}

export function PlanSummary({
  mitigationPlan,
  analysis,
}: {
  mitigationPlan: MitigationPlan | null;
  analysis: Analysis | null;
}) {
  if (!mitigationPlan || !analysis) {
    return (
      <EmptyWorkflowState message="Todavía no hay plan y análisis registrados para esta notificación." />
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <SummaryField
        label="Área responsable"
        value={mitigationPlan.area_responsible}
      />
      <SummaryField label="Resultado del análisis" value={analysis.result} />
      <SummaryField
        label="Consecuencia a evaluar"
        value={mitigationPlan.consequence_to_evaluate}
      />
      <SummaryField
        label="Posibles consecuencias"
        value={mitigationPlan.possible_consequences}
      />
      <SummaryField label="Probabilidad" value={analysis.probability} />
      <SummaryField label="Severidad" value={analysis.severity} />
      <div className="md:col-span-2">
        <SummaryField
          label="Descripción del plan"
          value={mitigationPlan.description}
        />
      </div>
    </div>
  );
}

export function RiskAssessmentSummary({
  assessment,
}: {
  assessment: RiskAssessment | null;
}) {
  const timeZone = useCompanyTimezone();

  if (!assessment) {
    return (
      <EmptyWorkflowState message="Todavía no hay una evaluación estimada guardada para esta notificación." />
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <SummaryField
        label="Probabilidad"
        value={getProbabilityLabel(assessment.probability)}
      />
      <SummaryField
        label="Severidad"
        value={assessment.severity || "Pendiente de cálculo"}
      />
      <SummaryField
        label="Resultado"
        value={assessment.result || "Pendiente de cálculo"}
      />
      <SummaryField
        label="Última actualización"
        value={
          assessment.updated_at
            ? formatInstant(assessment.updated_at, timeZone, "date")
            : "Sin registro"
        }
      />
    </div>
  );
}

export function MeasureDetails({ measure }: { measure: MitigationMeasure }) {
  return (
    <div className="grid gap-3 border-t pt-4 md:grid-cols-2">
      <SummaryField
        label="Responsable"
        value={measure.implementation_responsible}
      />
      <SummaryField
        label="Supervisor"
        value={measure.implementation_supervisor}
      />
      <SummaryField
        label="Fecha estimada"
        value={formatDate(measure.estimated_date)}
      />
      <SummaryField
        label="Fecha de ejecución"
        value={
          measure.execution_date
            ? formatDate(measure.execution_date)
            : "Pendiente"
        }
      />
      <div className="md:col-span-2">
        <SummaryField
          label="Descripción completa"
          value={measure.description}
        />
      </div>
    </div>
  );
}
