"use client";

import {
  Analysis,
  HazardNotification,
  MitigationMeasure,
  MitigationPlan,
} from "@/types/sms/mantenimiento";

import { getMeasureControls } from "./workflow-helpers";

export type WorkflowTabValue =
  "plan" | "measures" | "controls" | "post-analysis";

export type WorkflowStepState = {
  id: WorkflowTabValue;
  available: boolean;
  complete: boolean;
};

export type EvaluationWorkflowPanelProps = {
  company: string;
  selectedNotification: HazardNotification;
  currentMitigationPlan: MitigationPlan | null;
  currentPlanAnalysis: Analysis | null;
  currentPostMitigationAnalysis: Analysis | null;
  currentMeasures: MitigationMeasure[];
  /**
   * Sólo existe cuando el panel se usa en el listado de notificaciones. En la
   * evaluación de peligros de una solicitud de cambio el selector de peligro
   * vive en la página, así que el botón "Cambiar notificación" no aplica.
   */
  onChangeNotification?: () => void;
};

export const getProbabilityLabel = (value?: string | number | null) => {
  const labelMap: Record<string, string> = {
    "1": "EXTREMADAMENTE IMPROBABLE",
    "2": "IMPROBABLE",
    "3": "REMOTO",
    "4": "OCASIONAL",
    "5": "FRECUENTE",
  };

  return labelMap[String(value || "")] || (value ? String(value) : null);
};

export const getTotalControls = (measures: MitigationMeasure[]) =>
  measures.reduce(
    (total, measure) => total + getMeasureControls(measure).length,
    0,
  );

export const getWorkflowSteps = ({
  hasPlanAndAnalysis,
  hasPostMitigationAnalysis,
  currentMeasures,
}: {
  hasPlanAndAnalysis: boolean;
  hasPostMitigationAnalysis: boolean;
  currentMeasures: MitigationMeasure[];
}): WorkflowStepState[] => {
  const hasMeasures = currentMeasures.length > 0;
  const hasControls = getTotalControls(currentMeasures) > 0;
  const canAdvance = hasPlanAndAnalysis;

  return [
    {
      id: "plan",
      available: true,
      complete: hasPlanAndAnalysis,
    },
    {
      id: "measures",
      available: canAdvance,
      complete: canAdvance && hasMeasures,
    },
    {
      id: "controls",
      available: canAdvance && hasMeasures,
      complete: canAdvance && hasMeasures && hasControls,
    },
    {
      id: "post-analysis",
      // El análisis residual se evalúa sobre las medidas ya definidas. Los
      // controles son evidencia de seguimiento, no un requisito para estimar.
      available: canAdvance && hasMeasures,
      complete: hasPostMitigationAnalysis,
    },
  ];
};

export const getNextIncompleteStep = (
  steps: WorkflowStepState[],
): WorkflowTabValue => {
  const next = steps.find((step) => step.available && !step.complete);

  if (next) {
    return next.id;
  }

  return [...steps].reverse().find((step) => step.available)?.id ?? "plan";
};

export const toggleNumericId = (ids: number[], id: number) =>
  ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];

export const getAttachmentFileName = (
  path?: string | null,
  fallback = "archivo-adjunto",
) => {
  if (!path) {
    return fallback;
  }

  const parts = path.split("/");
  return parts[parts.length - 1] || fallback;
};

type PreviewKind = "image" | "pdf" | "unsupported";

export const getAttachmentPreviewKind = (path?: string | null): PreviewKind => {
  const extension = path?.split(".").pop()?.toLowerCase();

  if (!extension) {
    return "unsupported";
  }

  if (["png", "jpg", "jpeg", "webp", "gif", "bmp", "svg"].includes(extension)) {
    return "image";
  }

  if (extension === "pdf") {
    return "pdf";
  }

  return "unsupported";
};

export const getAttachmentMimeType = (path?: string | null) => {
  const extension = path?.split(".").pop()?.toLowerCase();

  switch (extension) {
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    case "bmp":
      return "image/bmp";
    case "svg":
      return "image/svg+xml";
    case "pdf":
      return "application/pdf";
    default:
      return undefined;
  }
};
