"use client";

import { Loader2 } from "lucide-react";

import { useGetAudits } from "@/hooks/sms/audits/useGetAudits";
import type { Audit } from "@/types/sms/audit";
import { columns } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/auditorias/columns";
import { DataTable } from "@/app/[company]/sms/(employees)/aseguramiento_calidad/auditorias/data-table";

function getSearchText(audit: Audit) {
  return [
    audit.number,
    audit.audited_company_name,
    audit.evaluated_area,
    audit.auditor_name,
    audit.audit_type,
    audit.minute?.control_number,
  ]
    .filter(Boolean)
    .join(" ");
}

export function AuditsView({ company }: { company?: string }) {
  const { data: audits, isLoading, isError } = useGetAudits(company);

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
        Ha ocurrido un error al cargar las auditorías.
      </p>
    );
  }

  return (
    <DataTable
      columns={columns}
      data={audits ?? []}
      createHref={`/${company}/sms/aseguramiento_calidad/auditorias/crear`}
      createLabel="Nueva auditoría"
      searchPlaceholder="Buscar por número, empresa, área o auditor..."
      getSearchText={getSearchText}
      emptyTitle="No se encontró ninguna auditoría"
      emptyDescription="Ajuste la búsqueda o cree una nueva auditoría con el botón de arriba."
    />
  );
}
