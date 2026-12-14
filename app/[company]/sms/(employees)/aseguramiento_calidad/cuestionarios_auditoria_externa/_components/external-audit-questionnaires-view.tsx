"use client";

import { Loader2 } from "lucide-react";

import { useGetExternalAuditQuestionnaires } from "@/hooks/sms/external_audit_questionnaires/useGetExternalAuditQuestionnaires";
import type { ExternalAuditQuestionnaire } from "@/types/sms/external-audit-questionnaire";
import { columns } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/cuestionarios_auditoria_externa/columns";
import { DataTable } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/cuestionarios_auditoria_externa/data-table";

function getSearchText(questionnaire: ExternalAuditQuestionnaire) {
  return [
    questionnaire.number,
    questionnaire.audited_company_name,
    questionnaire.evaluated_area,
    questionnaire.auditor_name,
    questionnaire.audit_type,
    questionnaire.minute?.control_number,
  ]
    .filter(Boolean)
    .join(" ");
}

export function ExternalAuditQuestionnairesView({
  company,
}: {
  company?: string;
}) {
  const {
    data: questionnaires,
    isLoading,
    isError,
  } = useGetExternalAuditQuestionnaires(company);

  if (isLoading) {
    return (
      <div className="flex w-full items-center justify-center py-24">
        <Loader2 className="size-10 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        Ha ocurrido un error al cargar los cuestionarios.
      </p>
    );
  }

  return (
    <DataTable
      columns={columns}
      data={questionnaires ?? []}
      createHref={`/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa/crear`}
      createLabel="Nuevo cuestionario"
      searchPlaceholder="Buscar por número, empresa, área o auditor..."
      getSearchText={getSearchText}
      emptyTitle="No se encontró ningún cuestionario de auditoría externa"
      emptyDescription="Ajuste la búsqueda o cree un nuevo cuestionario con el botón de arriba."
    />
  );
}
