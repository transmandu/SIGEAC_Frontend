"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  ClipboardCheck,
  Download,
  FileText,
  Loader2,
  User,
} from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetAudit } from "@/hooks/sms/audits/useGetAudit";
import { downloadDocumentFile } from "@/lib/Library/download-helper";
import { AUDIT_FINDING_LABELS, AUDIT_TYPE_LABELS } from "@/lib/sms/audit";
import { dateFormat } from "@/lib/utils";
import { notifyError } from "@/lib/notify-error";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { Audit, AuditAnswer, AuditFindingKind } from "@/types/sms/audit";
import { toast } from "sonner";

function groupAnswers(answers: AuditAnswer[]) {
  const groups: Array<{
    code: string;
    name: string;
    items: AuditAnswer[];
  }> = [];

  answers.forEach((answer) => {
    const group = groups.find((item) => item.code === answer.section_code);

    if (group) {
      group.items.push(answer);
    } else {
      groups.push({
        code: answer.section_code,
        name: answer.section_name,
        items: [answer],
      });
    }
  });

  return groups;
}

function groupFindings(audit: Audit) {
  const order: AuditFindingKind[] = [
    "POSITIVE",
    "IMPROVEMENT",
    "NONCONFORMITY",
  ];

  return order
    .map((kind) => ({
      kind,
      items: audit.findings.filter((finding) => finding.kind === kind),
    }))
    .filter((group) => group.items.length > 0);
}

export function AuditDetail({ audit }: { audit: Audit }) {
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const basePath = `/${company}/sms/aseguramiento_calidad/auditorias/${audit.id}`;
  const actaBasePath = `/${company}/sms/aseguramiento_calidad/auditorias/acta/${encodeURIComponent(audit.number)}`;
  const groups = groupAnswers(audit.answers ?? []);
  const findings = groupFindings(audit);

  const total = audit.answers?.length ?? 0;
  const yes =
    audit.answers?.filter((answer) => answer.compliance === "SI").length ?? 0;
  const percent = total ? Math.round((yes / total) * 100) : 0;

  const handleDownload = async () => {
    if (!company || !audit.library_document_id) return;

    try {
      await downloadDocumentFile(
        `/${company}/library/documents/${audit.library_document_id}/download`,
        `${audit.number}.pdf`,
      );
      toast.success("Descarga iniciada");
    } catch (error) {
      notifyError(error, {
        action: "descargar el documento de la auditoría",
      });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {audit.number}
          </h1>
          <p className="text-sm text-muted-foreground">
            {audit.audited_company_name} — {audit.evaluated_area}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/${company}/sms/aseguramiento_calidad/auditorias`}>
              <ArrowLeft className="mr-2 size-4" />
              Volver
            </Link>
          </Button>

          {audit.library_document_id ? (
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="mr-2 size-4" />
              Documento
            </Button>
          ) : null}

          <Button variant="outline" size="sm" asChild>
            <Link href={audit.minute ? actaBasePath : `${actaBasePath}/crear`}>
              <ClipboardCheck className="mr-2 size-4" />
              {audit.minute ? "Ver acta" : "Crear acta"}
            </Link>
          </Button>

          <Button size="sm" asChild>
            <Link href={`${basePath}/editar`}>Editar</Link>
          </Button>
        </div>
      </div>

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="border-b border-border/60 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="size-4 text-muted-foreground" />
            Datos generales
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
              Fecha
            </span>
            <span className="flex items-center gap-2 text-sm">
              <Calendar className="size-3.5 text-muted-foreground" />
              {audit.audit_date ? dateFormat(audit.audit_date, "PPP") : "—"}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
              Tipo de auditoría
            </span>
            <span>
              <Badge variant="outline">
                {AUDIT_TYPE_LABELS[audit.audit_type] ?? audit.audit_type}
              </Badge>
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
              Responsable de la empresa auditada
            </span>
            <span className="flex items-center gap-2 text-sm">
              <User className="size-3.5 text-muted-foreground" />
              {audit.audited_company_responsible}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
              Auditor
            </span>
            <span className="flex items-center gap-2 text-sm">
              <User className="size-3.5 text-muted-foreground" />
              {audit.auditor_name}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
              Área evaluada
            </span>
            <span className="text-sm">{audit.evaluated_area}</span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
              Cumplimiento
            </span>
            <span className="text-sm font-medium tabular-nums">
              {yes}/{total} ({percent}%)
            </span>
          </div>

          <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-3">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
              Criterio a evaluar
            </span>
            <span className="whitespace-pre-wrap text-sm">
              {audit.evaluation_criterion}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="border-b border-border/60 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="size-4 text-muted-foreground" />
            Acta de Auditoría
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {audit.minute ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium">
                  {audit.minute.control_number}
                </p>
                <p className="text-xs text-muted-foreground">
                  {audit.minute.elaboration_date
                    ? dateFormat(audit.minute.elaboration_date, "PPP")
                    : "Acta registrada"}
                  {audit.minute.place ? ` — ${audit.minute.place}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href={actaBasePath}>Ver acta</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`${actaBasePath}/editar`}>Editar acta</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Esta auditoría aún no tiene un acta registrada.
              </p>
              <Button size="sm" asChild>
                <Link href={`${actaBasePath}/crear`}>Crear acta</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {groups.map((group) => (
        <Card key={group.code} className="border-border/60 shadow-xs">
          <CardHeader className="border-b border-border/60 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardCheck className="size-4 text-muted-foreground" />
              {group.code}. {group.name}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pt-4">
            {group.items.map((answer) => (
              <div
                key={answer.id}
                className="flex flex-col gap-2 rounded-md border border-border/40 p-3"
              >
                <p className="text-sm font-medium">
                  <span className="mr-2 font-mono text-xs text-muted-foreground">
                    {answer.code}
                  </span>
                  {answer.question}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <Badge
                    variant="outline"
                    className={
                      answer.compliance === "SI"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400"
                        : "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-400"
                    }
                  >
                    {answer.compliance === "SI" ? "Cumple" : "No cumple"}
                  </Badge>

                  {answer.observations ? (
                    <p className="text-sm text-muted-foreground">
                      {answer.observations}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="border-b border-border/60 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardCheck className="size-4 text-muted-foreground" />
            Hallazgos
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 pt-4">
          {findings.length === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              No se registraron hallazgos en esta auditoría.
            </p>
          ) : (
            findings.map((group) => (
              <div key={group.kind} className="flex flex-col gap-2">
                <h4 className="text-sm font-semibold">
                  {AUDIT_FINDING_LABELS[group.kind]}
                </h4>
                <ul className="flex flex-col gap-2">
                  {group.items.map((finding) => (
                    <li
                      key={finding.id}
                      className="rounded-md border border-border/40 p-3 text-sm"
                    >
                      {finding.description}
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function AuditDetailPage() {
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const id = params.id as string;

  const { data: audit, isLoading } = useGetAudit(selectedCompany?.slug, id);

  if (isLoading) {
    return (
      <ContentLayout title="Detalle de Auditoría">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </ContentLayout>
    );
  }

  if (!audit) {
    return (
      <ContentLayout title="Detalle de Auditoría">
        <div className="flex items-center justify-center py-20">
          <p className="text-sm text-muted-foreground">
            No se encontró la auditoría.
          </p>
        </div>
      </ContentLayout>
    );
  }

  return (
    <ContentLayout title="Detalle de Auditoría">
      <AuditDetail audit={audit} />
    </ContentLayout>
  );
}
