"use client";

import { useState } from "react";
import {
  CheckCircle2,
  LockOpen,
  Loader2,
  PencilLine,
  Plus,
} from "lucide-react";

import CreateMitigationPlanAnalysis from "@/components/forms/mantenimiento/sms/CreateMitigationPlanAnalysis";
import CloseVoluntaryReportForm from "@/components/forms/mantenimiento/sms/CloseVoluntaryReportForm";
import { useOpenVoluntaryReport } from "@/actions/mantenimiento/sms/reporte_voluntario/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getResult } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  Analysis,
  HazardNotification,
  MitigationMeasure,
  MitigationPlan,
} from "@/types/sms/mantenimiento";

import { WorkflowLockedState } from "./evaluation-workflow-shared";
import type { WorkflowTabValue } from "./evaluation-workflow-helpers";

type EvaluationPostAnalysisTabProps = {
  selectedNotification: HazardNotification;
  currentMitigationPlan: MitigationPlan | null;
  currentPlanAnalysis: Analysis | null;
  currentPostMitigationAnalysis: Analysis | null;
  currentMeasures: MitigationMeasure[];
  hasPlanAndAnalysis: boolean;
  hasPostMitigationAnalysis: boolean;
  isPostAnalysisFormOpen: boolean;
  setIsPostAnalysisFormOpen: (
    open: boolean | ((value: boolean) => boolean),
  ) => void;
  onGoToStep: (step: WorkflowTabValue) => void;
};

const RISK_LEVEL_CLASSES: Record<string, string> = {
  INTOLERABLE:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
  TOLERABLE:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
  ACEPTABLE:
    "border-green-200 bg-green-50 text-green-700 dark:border-green-900/60 dark:bg-green-950/40 dark:text-green-300",
};

function RiskResultTile({
  label,
  analysis,
}: {
  label: string;
  analysis: Analysis | null;
}) {
  const result = analysis
    ? `${analysis.probability}${analysis.severity}`.toUpperCase()
    : null;
  const level = result ? getResult(result) : null;

  return (
    <div className="rounded-lg bg-muted/30 px-3.5 py-3">
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
        {label}
      </p>
      <div className="mt-1 flex flex-wrap items-baseline gap-2">
        <span className="text-2xl font-semibold leading-none tabular-nums">
          {result ?? "—"}
        </span>
        {level ? (
          <Badge variant="outline" className={RISK_LEVEL_CLASSES[level]}>
            {level}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground">Sin evaluar</span>
        )}
      </div>
      {analysis ? (
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          Probabilidad {analysis.probability} · Severidad {analysis.severity}
        </p>
      ) : null}
    </div>
  );
}

export function EvaluationPostAnalysisTab({
  selectedNotification,
  currentMitigationPlan,
  currentPlanAnalysis,
  currentPostMitigationAnalysis,
  currentMeasures,
  hasPlanAndAnalysis,
  hasPostMitigationAnalysis,
  isPostAnalysisFormOpen,
  setIsPostAnalysisFormOpen,
  onGoToStep,
}: EvaluationPostAnalysisTabProps) {
  const [isCloseReportOpen, setIsCloseReportOpen] = useState(false);
  const [isOpenReportOpen, setIsOpenReportOpen] = useState(false);
  const { selectedCompany } = useCompanyStore();
  const { openVoluntaryReport } = useOpenVoluntaryReport();
  const voluntaryReport = selectedNotification.voluntary_report;
  const voluntaryReportStatus = voluntaryReport?.status?.trim().toUpperCase();
  const canCloseReport = Boolean(
    voluntaryReport &&
    voluntaryReportStatus !== "CERRADO" &&
    hasPostMitigationAnalysis,
  );
  const canOpenReport = Boolean(
    voluntaryReport && voluntaryReportStatus === "CERRADO",
  );

  if (!hasPlanAndAnalysis) {
    return (
      <WorkflowLockedState
        message="Primero registra el plan y el análisis de riesgo del paso 1."
        actionLabel="Ir al plan"
        onAction={() => onGoToStep("plan")}
      />
    );
  }

  if (!currentMitigationPlan || !currentMeasures.length) {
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
      <div className="grid gap-3 sm:grid-cols-2">
        <RiskResultTile label="Riesgo inicial" analysis={currentPlanAnalysis} />
        <RiskResultTile
          label="Riesgo residual"
          analysis={currentPostMitigationAnalysis}
        />
      </div>

      <div className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 sm:flex-1">
          <p className="text-sm font-medium">Análisis después de las medidas</p>
          <p className="text-xs text-muted-foreground">
            Vuelve a valorar probabilidad y severidad con las medidas aplicadas.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          className="w-full shrink-0 sm:w-auto"
          variant={
            isPostAnalysisFormOpen
              ? "ghost"
              : hasPostMitigationAnalysis
                ? "outline"
                : "default"
          }
          onClick={() => setIsPostAnalysisFormOpen((value) => !value)}
        >
          {isPostAnalysisFormOpen ? (
            "Cerrar"
          ) : hasPostMitigationAnalysis ? (
            <>
              <PencilLine className="mr-2 size-4" />
              Editar análisis
            </>
          ) : (
            <>
              <Plus className="mr-2 size-4" />
              Registrar riesgo residual
            </>
          )}
        </Button>
      </div>

      {isPostAnalysisFormOpen ? (
        <div className="rounded-lg bg-muted/20 p-4">
          <CreateMitigationPlanAnalysis
            key={`post-analysis-${selectedNotification.id}-${currentMitigationPlan.id}-${currentPostMitigationAnalysis?.id || "new"}`}
            hazardNotification={selectedNotification}
            mode="analysis-only"
            mitigationPlanId={currentMitigationPlan.id}
            initialData={{
              mitigationPlan: currentMitigationPlan,
              analysis: currentPostMitigationAnalysis,
            }}
            onSuccess={() => setIsPostAnalysisFormOpen(false)}
            onCancel={() => setIsPostAnalysisFormOpen(false)}
          />
        </div>
      ) : hasPostMitigationAnalysis ? (
        <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3.5 py-3 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <p className="text-sm">
            El riesgo residual quedó registrado correctamente.
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Aún no hay un análisis de riesgo residual. Regístralo para cerrar el
          ciclo de evaluación.
        </p>
      )}

      {!isPostAnalysisFormOpen && (canCloseReport || canOpenReport) ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/20 p-4">
          <div>
            <p className="text-sm font-medium">Reporte voluntario</p>
            <p className="text-xs text-muted-foreground">
              {canCloseReport
                ? "Al cerrar el reporte se completa el ciclo de gestión."
                : "Este reporte está cerrado."}
            </p>
          </div>

          {canCloseReport ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => setIsCloseReportOpen(true)}
            >
              Cerrar reporte
            </Button>
          ) : null}

          {canOpenReport ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setIsOpenReportOpen(true)}
            >
              <LockOpen className="mr-2 size-4" />
              Abrir reporte
            </Button>
          ) : null}
        </div>
      ) : null}

      <Dialog open={isCloseReportOpen} onOpenChange={setIsCloseReportOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-center">
              Cerrar reporte voluntario
            </DialogTitle>
            <DialogDescription className="text-center">
              Adjunte el documento PDF de cierre y seleccione la fecha de
              cierre.
            </DialogDescription>
          </DialogHeader>

          {voluntaryReport ? (
            <CloseVoluntaryReportForm
              reportId={voluntaryReport.id}
              onSuccess={() => setIsCloseReportOpen(false)}
              onCancel={() => setIsCloseReportOpen(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={isOpenReportOpen} onOpenChange={setIsOpenReportOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-center">
              ¿Abrir reporte voluntario?
            </DialogTitle>
            <DialogDescription className="text-center">
              Al abrir el reporte, este volverá a estar disponible para gestión.
              ¿Está seguro de que desea continuar?
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpenReportOpen(false)}
              disabled={openVoluntaryReport.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={openVoluntaryReport.isPending}
              onClick={() => {
                if (!voluntaryReport) return;
                openVoluntaryReport.mutate(
                  {
                    company: selectedCompany?.slug || null,
                    id: voluntaryReport.id,
                  },
                  { onSuccess: () => setIsOpenReportOpen(false) },
                );
              }}
            >
              {openVoluntaryReport.isPending ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <LockOpen className="mr-2 size-4" />
              )}
              Confirmar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
