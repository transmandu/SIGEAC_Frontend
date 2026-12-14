"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  History,
  Lightbulb,
  Loader2,
  Sparkles,
  User,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import {
  DetailEmpty,
  DetailSection,
  detailLabelClass,
} from "@/app/[company]/sms/(employees)/aseguramiento_calidad/cuestionarios_auditoria_externa/_components/detail-section";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useGetExternalAuditQuestionnaire } from "@/hooks/sms/external_audit_questionnaires/useGetExternalAuditQuestionnaire";
import { downloadDocumentFile } from "@/lib/Library/download-helper";
import { notifyError } from "@/lib/notify-error";
import { fullName } from "@/lib/person-name";
import {
  EXTERNAL_AUDIT_QUESTIONNAIRE_FINDING_LABELS,
  EXTERNAL_AUDIT_QUESTIONNAIRE_TYPE_LABELS,
} from "@/lib/sms/external-audit-questionnaire";
import { cn, dateFormat } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import type {
  ExternalAuditQuestionnaire,
  ExternalAuditQuestionnaireAnswer,
  ExternalAuditQuestionnaireFindingKind,
} from "@/types/sms/external-audit-questionnaire";
import { toast } from "sonner";

function groupAnswers(answers: ExternalAuditQuestionnaireAnswer[]) {
  const groups: Array<{
    code: string;
    name: string;
    items: ExternalAuditQuestionnaireAnswer[];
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

function groupFindings(questionnaire: ExternalAuditQuestionnaire) {
  const order: ExternalAuditQuestionnaireFindingKind[] = [
    "POSITIVE",
    "IMPROVEMENT",
    "NONCONFORMITY",
  ];

  return order
    .map((kind) => ({
      kind,
      items: (questionnaire.findings ?? []).filter(
        (finding) => finding.kind === kind,
      ),
    }))
    .filter((group) => group.items.length > 0);
}

const FINDING_STYLES: Record<
  ExternalAuditQuestionnaireFindingKind,
  { icon: LucideIcon; accent: string; iconClass: string }
> = {
  POSITIVE: {
    icon: Sparkles,
    accent: "border-l-emerald-500/70",
    iconClass: "text-emerald-600 dark:text-emerald-400",
  },
  IMPROVEMENT: {
    icon: Lightbulb,
    accent: "border-l-amber-500/70",
    iconClass: "text-amber-600 dark:text-amber-400",
  },
  NONCONFORMITY: {
    icon: AlertTriangle,
    accent: "border-l-red-500/70",
    iconClass: "text-red-600 dark:text-red-400",
  },
};

function complianceTone(percent: number, total: number) {
  if (total === 0) {
    return {
      bar: "bg-muted-foreground/40",
      text: "text-muted-foreground",
    };
  }

  if (percent >= 90) {
    return {
      bar: "bg-emerald-500",
      text: "text-emerald-600 dark:text-emerald-400",
    };
  }

  if (percent >= 70) {
    return { bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" };
  }

  return { bar: "bg-red-500", text: "text-red-600 dark:text-red-400" };
}

export function ExternalAuditQuestionnaireDetail({
  questionnaire,
}: {
  questionnaire: ExternalAuditQuestionnaire;
}) {
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const basePath = `/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa/${questionnaire.id}`;
  const actaBasePath = `/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa/acta/${encodeURIComponent(questionnaire.number)}`;

  const answers = questionnaire.answers ?? [];
  const findingsList = questionnaire.findings ?? [];
  const sections = groupAnswers(answers);
  const findings = groupFindings(questionnaire);

  const total = answers.length;
  const yes = answers.filter((answer) => answer.compliance === "SI").length;
  const no = total - yes;
  const percent = total ? Math.round((yes / total) * 100) : 0;
  const tone = complianceTone(percent, total);

  const nonconformityFindings = findingsList.filter(
    (finding) => finding.kind === "NONCONFORMITY",
  ).length;

  const auditorName = questionnaire.auditor_employee
    ? fullName(questionnaire.auditor_employee, questionnaire.auditor_name)
    : questionnaire.auditor_name;

  const generalItems = [
    {
      icon: CalendarDays,
      label: "Fecha de auditoría",
      value: questionnaire.audit_date
        ? dateFormat(questionnaire.audit_date, "PPP")
        : "—",
    },
    {
      icon: ClipboardCheck,
      label: "Tipo de auditoría",
      value:
        EXTERNAL_AUDIT_QUESTIONNAIRE_TYPE_LABELS[questionnaire.audit_type] ??
        questionnaire.audit_type,
    },
    {
      icon: Building2,
      label: "Área evaluada",
      value: questionnaire.evaluated_area,
    },
    {
      icon: User,
      label: "Auditor",
      value: auditorName,
    },
    {
      icon: User,
      label: "Responsable de la empresa",
      value: questionnaire.audited_company_responsible,
    },
  ];

  const handleDownload = async () => {
    if (!company || !questionnaire.library_document_id) return;

    try {
      await downloadDocumentFile(
        `/${company}/library/documents/${questionnaire.library_document_id}/download`,
        `${questionnaire.number}.pdf`,
      );
      toast.success("Descarga iniciada");
    } catch (error) {
      notifyError(error, {
        action: "descargar el documento del cuestionario",
      });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader currentLabel={questionnaire.number} />

      <section className="overflow-hidden rounded-lg border border-border/60 bg-card text-card-foreground shadow-xs">
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1">
                <ClipboardCheck className="size-3.5" />
                Cuestionario de Auditoría Externa{" "}
                {EXTERNAL_AUDIT_QUESTIONNAIRE_TYPE_LABELS[
                  questionnaire.audit_type
                ] ?? questionnaire.audit_type}
              </Badge>

              {questionnaire.minute ? (
                <Badge
                  variant="outline"
                  className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400"
                >
                  Acta registrada
                </Badge>
              ) : (
                <Badge variant="secondary">Acta pendiente</Badge>
              )}
            </div>

            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
                {questionnaire.number}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {questionnaire.audited_company_name} ·{" "}
                {questionnaire.evaluated_area}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4 shrink-0" />
                {questionnaire.audit_date
                  ? dateFormat(questionnaire.audit_date, "PPP")
                  : "—"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <User className="size-4 shrink-0" />
                {auditorName}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            <Button variant="outline" size="sm" asChild>
              <Link
                href={`/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa`}
              >
                <ArrowLeft className="mr-2 size-4" />
                Volver
              </Link>
            </Button>

            {questionnaire.library_document_id ? (
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="mr-2 size-4" />
                Documento
              </Button>
            ) : null}

            <Button variant="outline" size="sm" asChild>
              <Link href={`${basePath}/editar`}>Editar</Link>
            </Button>

            {questionnaire.minute ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={actaBasePath}>
                  <FileText className="mr-2 size-4" />
                  Ver acta
                </Link>
              </Button>
            ) : (
              <Button size="sm" asChild>
                <Link href={`${actaBasePath}/crear`}>
                  <ClipboardCheck className="mr-2 size-4" />
                  Crear acta
                </Link>
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-4 border-t border-border/60 bg-muted/20 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
          <div className="space-y-2 sm:col-span-2">
            <div className="flex items-center justify-between gap-3">
              <span className={detailLabelClass}>Cumplimiento global</span>
              <span
                className={cn("text-sm font-semibold tabular-nums", tone.text)}
              >
                {percent}%
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className={cn("h-full rounded-full transition-all", tone.bar)}
                style={{ width: `${percent}%` }}
              />
            </div>

            <p className="text-xs text-muted-foreground">
              {total > 0
                ? `${yes} de ${total} preguntas cumplen`
                : "Sin preguntas registradas"}
            </p>
          </div>

          <div className="space-y-1 lg:border-l lg:border-border/60 lg:pl-5">
            <p className={detailLabelClass}>Preguntas</p>
            <p className="text-xl font-semibold tabular-nums">{total}</p>
            <p className="text-xs text-muted-foreground">{no} no cumplen</p>
          </div>

          <div className="space-y-1 lg:border-l lg:border-border/60 lg:pl-5">
            <p className={detailLabelClass}>Hallazgos</p>
            <p className="text-xl font-semibold tabular-nums">
              {findingsList.length}
            </p>
            <p className="text-xs text-muted-foreground">
              {nonconformityFindings} no conformidades
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <DetailSection
            icon={FileText}
            title="Datos generales"
            description="Información del cuestionario y del responsable evaluado."
          >
            <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {generalItems.map(({ icon: Icon, label, value }) => (
                <div key={label} className="min-w-0 space-y-1.5">
                  <dt
                    className={cn(
                      detailLabelClass,
                      "flex items-center gap-1.5",
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    {label}
                  </dt>
                  <dd className="text-sm leading-6">{value || "—"}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 space-y-1.5 border-t border-border/60 pt-5">
              <p className={detailLabelClass}>Criterio a evaluar</p>
              <p className="whitespace-pre-wrap text-sm leading-6">
                {questionnaire.evaluation_criterion || "—"}
              </p>
            </div>
          </DetailSection>

          {sections.length === 0 ? (
            <DetailSection
              icon={ClipboardCheck}
              title="Evaluación"
              description="Resultado de las preguntas del checklist."
            >
              <DetailEmpty icon={ClipboardCheck}>
                Este cuestionario no tiene preguntas respondidas.
              </DetailEmpty>
            </DetailSection>
          ) : null}

          {sections.map((group) => {
            const groupYes = group.items.filter(
              (answer) => answer.compliance === "SI",
            ).length;
            const groupPercent = group.items.length
              ? Math.round((groupYes / group.items.length) * 100)
              : 0;

            return (
              <DetailSection
                key={group.code}
                icon={ClipboardCheck}
                title={`${group.code}. ${group.name}`}
                action={
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                      {groupYes}/{group.items.length}
                    </span>
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          groupPercent === 100
                            ? "bg-emerald-500"
                            : groupPercent >= 70
                              ? "bg-amber-500"
                              : "bg-red-500",
                        )}
                        style={{ width: `${groupPercent}%` }}
                      />
                    </div>
                  </div>
                }
              >
                <ul className="divide-y divide-border/60">
                  {group.items.map((answer) => {
                    const complies = answer.compliance === "SI";

                    return (
                      <li key={answer.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-start gap-3">
                          <span
                            className={cn(
                              "mt-0.5 shrink-0",
                              complies
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-red-600 dark:text-red-400",
                            )}
                          >
                            {complies ? (
                              <CheckCircle2 className="size-4" aria-hidden />
                            ) : (
                              <XCircle className="size-4" aria-hidden />
                            )}
                            <span className="sr-only">
                              {complies ? "Cumple" : "No cumple"}
                            </span>
                          </span>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className="text-sm leading-6">
                              <span className="mr-2 font-mono text-[11px] text-muted-foreground">
                                {answer.code}
                              </span>
                              {answer.question}
                            </p>

                            {answer.observations ? (
                              <p className="rounded-md border border-border/60 bg-muted/30 px-2.5 py-1.5 text-xs leading-relaxed text-muted-foreground">
                                {answer.observations}
                              </p>
                            ) : null}
                          </div>

                          <Badge
                            variant="outline"
                            className={cn(
                              "hidden shrink-0 sm:inline-flex",
                              complies
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400"
                                : "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-400",
                            )}
                          >
                            {complies ? "Cumple" : "No cumple"}
                          </Badge>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </DetailSection>
            );
          })}

          <DetailSection
            icon={AlertTriangle}
            title="Hallazgos"
            description="Puntos positivos, oportunidades de mejora y no conformidades."
            action={
              findingsList.length > 0 ? (
                <Badge variant="secondary" className="tabular-nums">
                  {findingsList.length}
                </Badge>
              ) : undefined
            }
          >
            {findings.length === 0 ? (
              <DetailEmpty icon={AlertTriangle}>
                No se registraron hallazgos en este cuestionario.
              </DetailEmpty>
            ) : (
              <div className="space-y-5">
                {findings.map((group) => {
                  const styles = FINDING_STYLES[group.kind];
                  const Icon = styles.icon;

                  return (
                    <div key={group.kind} className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Icon className={cn("size-4", styles.iconClass)} />
                        <h4 className="text-sm font-semibold">
                          {
                            EXTERNAL_AUDIT_QUESTIONNAIRE_FINDING_LABELS[
                              group.kind
                            ]
                          }
                        </h4>
                        <Badge variant="secondary" className="tabular-nums">
                          {group.items.length}
                        </Badge>
                      </div>

                      <ul className="space-y-2">
                        {group.items.map((finding) => (
                          <li
                            key={finding.id}
                            className={cn(
                              "rounded-md border border-border/60 border-l-2 bg-card px-3.5 py-3 text-sm leading-6",
                              styles.accent,
                            )}
                          >
                            {finding.description}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </DetailSection>
        </div>

        <aside className="min-w-0 space-y-5 xl:sticky xl:top-6 xl:self-start">
          <DetailSection
            icon={FileText}
            title="Acta de auditoría"
            description={
              questionnaire.minute
                ? "Documento formal emitido para esta auditoría externa."
                : "Aún no se ha emitido el acta."
            }
          >
            {questionnaire.minute ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-border/60 bg-muted/30 p-3.5">
                  <p className="text-sm font-semibold">
                    {questionnaire.minute.control_number}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {questionnaire.minute.elaboration_date
                      ? dateFormat(questionnaire.minute.elaboration_date, "PPP")
                      : "Acta registrada"}
                    {questionnaire.minute.place
                      ? ` — ${questionnaire.minute.place}`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link href={actaBasePath}>Ver acta</Link>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`${actaBasePath}/editar`}>Editar acta</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Este cuestionario aún no tiene un acta registrada.
                </p>
                <Button size="sm" className="w-full" asChild>
                  <Link href={`${actaBasePath}/crear`}>
                    <ClipboardCheck className="mr-2 size-4" />
                    Crear acta
                  </Link>
                </Button>
              </div>
            )}
          </DetailSection>

          <DetailSection icon={History} title="Trazabilidad">
            <dl className="space-y-4">
              <div className="space-y-1">
                <dt className={detailLabelClass}>Registrada por</dt>
                <dd className="text-sm leading-6">
                  {questionnaire.registered_by ?? "—"}
                </dd>
              </div>

              <div className="space-y-1 border-t border-border/60 pt-4">
                <dt className={detailLabelClass}>Última actualización</dt>
                <dd className="text-sm leading-6">
                  {questionnaire.updated_by ?? "—"}
                </dd>
              </div>

              {questionnaire.updated_at ? (
                <div className="space-y-1 border-t border-border/60 pt-4">
                  <dt className={detailLabelClass}>Fecha de actualización</dt>
                  <dd className="text-sm leading-6">
                    {dateFormat(questionnaire.updated_at, "PPPp")}
                  </dd>
                </div>
              ) : null}
            </dl>
          </DetailSection>
        </aside>
      </div>
    </div>
  );
}

export function ExternalAuditQuestionnaireDetailPage() {
  const params = useParams();
  const { selectedCompany } = useCompanyStore();
  const id = params.id as string;

  const { data: questionnaire, isLoading } = useGetExternalAuditQuestionnaire(
    selectedCompany?.slug,
    id,
  );

  if (isLoading) {
    return (
      <ContentLayout title="Detalle del Cuestionario de Auditoría Externa">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </ContentLayout>
    );
  }

  if (!questionnaire) {
    return (
      <ContentLayout title="Detalle del Cuestionario de Auditoría Externa">
        <div className="flex items-center justify-center py-20">
          <p className="text-sm text-muted-foreground">
            No se encontró el cuestionario de auditoría externa.
          </p>
        </div>
      </ContentLayout>
    );
  }

  return (
    <ContentLayout title="Detalle del Cuestionario de Auditoría Externa">
      <ExternalAuditQuestionnaireDetail questionnaire={questionnaire} />
    </ContentLayout>
  );
}
