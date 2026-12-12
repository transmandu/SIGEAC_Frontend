"use client";

import { ArrowLeftRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatDate } from "@/lib/utils";
import { HazardNotification } from "@/types/sms/mantenimiento";

import { getNotificationSource, getWorkflowStatus } from "./workflow-helpers";

type EvaluationWorkflowHeaderProps = {
  selectedNotification: HazardNotification;
  onChangeNotification?: () => void;
};

const REPORT_TYPE_LABELS: Record<string, string> = {
  RVP: "Reporte voluntario",
  ROS: "Reporte obligatorio",
};

export function EvaluationWorkflowHeader({
  selectedNotification,
  onChangeNotification,
}: EvaluationWorkflowHeaderProps) {
  const workflowStatus = getWorkflowStatus(selectedNotification);

  // En la evaluación de un peligro de cambio no hay tipo de reporte ni fecha de
  // recepción; se arma la línea sólo con los datos que existen para no imprimir
  // separadores sueltos ni "Fecha inválida".
  const meta = [
    REPORT_TYPE_LABELS[selectedNotification.report_type] ||
      selectedNotification.report_type ||
      selectedNotification.danger_type,
    selectedNotification.reception_date
      ? `Recepción ${formatDate(selectedNotification.reception_date)}`
      : null,
    selectedNotification.identification_area,
  ].filter(Boolean);

  return (
    <CardHeader className="border-b">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5 sm:flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-lg">
              {getNotificationSource(selectedNotification)}
            </CardTitle>
            <Badge className={cn("border", workflowStatus.className)}>
              {workflowStatus.label}
            </Badge>
          </div>

          {meta.length ? (
            <CardDescription>{meta.join(" · ")}</CardDescription>
          ) : null}

          <p className="line-clamp-2 text-sm text-muted-foreground">
            {selectedNotification.description}
          </p>
        </div>

        {onChangeNotification ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full shrink-0 sm:w-auto"
            onClick={onChangeNotification}
          >
            <ArrowLeftRight className="mr-2 h-4 w-4" />
            Cambiar notificación
          </Button>
        ) : null}
      </div>
    </CardHeader>
  );
}
