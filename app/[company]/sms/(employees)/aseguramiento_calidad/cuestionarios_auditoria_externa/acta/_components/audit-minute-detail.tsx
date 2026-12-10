"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Loader2,
  MapPin,
  Pencil,
  ShieldCheck,
  Trash2,
  UserRound,
  UserRoundCheck,
  UserRoundPen,
  Users,
} from "lucide-react";

import { useDeleteAuditMinute } from "@/actions/sms/audit_minutes/actions";
import {
  DetailEmpty,
  DetailSection,
  detailLabelClass,
} from "@/app/[company]/sms/(employees)/aseguramiento_calidad/cuestionarios_auditoria_externa/_components/detail-section";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AUDIT_MINUTE_ROLE_LABELS,
  AUDIT_MINUTE_TYPE_LABELS,
  AUDIT_NONCONFORMITY_CATEGORY_LABELS,
} from "@/lib/sms/audit-minute";
import { formalName, initialsOf } from "@/lib/person-name";
import { cn, dateFormat } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import type {
  AuditMinute,
  AuditMinuteMember,
  AuditMinuteMemberRole,
  AuditNonconformityCategory,
} from "@/types/sms/audit-minute";

function memberName(member: AuditMinuteMember): string {
  return member.name?.trim() || formalName(member.employee) || "—";
}

function initialsFor(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function memberInitials(member: AuditMinuteMember): string {
  return member.employee
    ? initialsOf(member.employee)
    : initialsFor(memberName(member));
}

function membersByRole(minute: AuditMinute, roles: AuditMinuteMemberRole[]) {
  return minute.members.filter((member) => roles.includes(member.role));
}

const NONCONFORMITY_STYLES: Record<
  AuditNonconformityCategory,
  { accent: string; badge: string }
> = {
  MAJOR: {
    accent: "bg-red-500/80",
    badge:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-400",
  },
  MINOR: {
    accent: "bg-amber-500/80",
    badge:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-400",
  },
};

function TeamGroup({
  label,
  members,
}: {
  label: string;
  members: AuditMinuteMember[];
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className={detailLabelClass}>{label}</p>
        {members.length > 0 ? (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {members.length}
          </span>
        ) : null}
      </div>

      {members.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin asignar</p>
      ) : (
        <ul className="space-y-2">
          {members.map((member) => {
            const name = memberName(member);

            return (
              <li key={member.id} className="flex items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">
                  {memberInitials(member)}
                </span>
                <span className="min-w-0 truncate text-sm">{name}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function HeroMeta({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <span className="sr-only">{label}: </span>
      {value}
    </span>
  );
}

export function AuditMinuteDetail({
  minute,
  questionnaireNumber,
}: {
  minute: AuditMinute;
  questionnaireNumber: string;
}) {
  const router = useRouter();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const { deleteAuditMinute } = useDeleteAuditMinute();
  const [openDelete, setOpenDelete] = useState(false);

  const auditDetailPath = minute.questionnaire?.number
    ? `/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa/ver/${encodeURIComponent(minute.questionnaire.number)}`
    : `/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa`;
  const actaPath = `/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa/acta/${encodeURIComponent(questionnaireNumber)}`;

  const handleDelete = async () => {
    if (!company) return;

    await deleteAuditMinute.mutateAsync({ company, questionnaireNumber });
    setOpenDelete(false);
    router.push(auditDetailPath);
  };

  const leadAuditor = membersByRole(minute, ["LEAD_AUDITOR"]);
  const auditors = membersByRole(minute, ["AUDITOR"]);
  const observers = membersByRole(minute, ["OBSERVER"]);
  const experts = membersByRole(minute, ["TECHNICAL_EXPERT"]);
  const totalMembers =
    leadAuditor.length + auditors.length + observers.length + experts.length;

  const findingsCount = minute.findings.length;
  const nonconformitiesCount = minute.nonconformities.length;
  const observationsCount = minute.observations.length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader currentLabel={minute.control_number} />

      <section className="overflow-hidden rounded-lg border border-border/60 bg-card text-card-foreground shadow-xs">
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="gap-1 border-primary/20 bg-primary/5 text-primary"
              >
                <ShieldCheck className="size-3.5" />
                Acta de auditoría
              </Badge>

              {minute.questionnaire?.number ? (
                <Badge variant="outline" className="font-mono">
                  {minute.questionnaire.number}
                </Badge>
              ) : null}
            </div>

            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
                {minute.control_number}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {minute.audited_company_name}
                {minute.audited_area
                  ? ` · ${minute.audited_area}`
                  : minute.questionnaire?.evaluated_area
                    ? ` · ${minute.questionnaire.evaluated_area}`
                    : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              <HeroMeta
                icon={CalendarDays}
                label="Elaboración"
                value={
                  minute.elaboration_date
                    ? dateFormat(minute.elaboration_date, "PPP")
                    : "—"
                }
              />
              <HeroMeta
                icon={CalendarDays}
                label="Fecha de auditoría"
                value={
                  minute.audit_date ? dateFormat(minute.audit_date, "PPP") : "—"
                }
              />
              <HeroMeta icon={MapPin} label="Lugar" value={minute.place} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            <Button variant="outline" size="sm" asChild>
              <Link href={auditDetailPath}>
                <ArrowLeft className="mr-2 size-4" />
                Volver
              </Link>
            </Button>

            <Button variant="outline" size="sm" asChild>
              <Link href={`${actaPath}/editar`}>
                <Pencil className="mr-2 size-4" />
                Editar
              </Link>
            </Button>

            <Dialog open={openDelete} onOpenChange={setOpenDelete}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="mr-2 size-4" />
                  Eliminar
                </Button>
              </DialogTrigger>

              <DialogContent>
                <DialogHeader className="border-b border-border/60 pb-2">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-500">
                      <Trash2 className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold leading-tight">
                        Eliminar acta
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {minute.control_number}
                      </p>
                    </div>
                  </div>
                </DialogHeader>

                <DialogDescription className="text-sm text-muted-foreground">
                  Esta acción es irreversible y elimina el acta junto con su
                  equipo auditor, hallazgos, no conformidades y observaciones.
                  El cuestionario se conserva.
                </DialogDescription>

                <DialogFooter className="flex flex-col-reverse gap-2 md:gap-0">
                  <Button
                    variant="outline"
                    onClick={() => setOpenDelete(false)}
                    type="button"
                  >
                    Cancelar
                  </Button>

                  <Button
                    variant="destructive"
                    disabled={deleteAuditMinute.isPending}
                    onClick={handleDelete}
                    type="button"
                  >
                    {deleteAuditMinute.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      "Confirmar"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <DetailSection icon={FileText} title="Datos de la auditoría">
            <dl className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <dt className={detailLabelClass}>Unidad Corporativa</dt>
                <dd className="text-sm leading-6">
                  {minute.audited_company_name}
                </dd>
              </div>

              <div className="space-y-1.5">
                <dt className={detailLabelClass}>Tipo de auditoría</dt>
                <dd className="text-sm leading-6">
                  {AUDIT_MINUTE_TYPE_LABELS[minute.audit_type] ??
                    minute.audit_type}
                </dd>
              </div>

              <div className="space-y-1.5">
                <dt className={detailLabelClass}>Servicio</dt>
                <dd className="text-sm leading-6">{minute.service || "—"}</dd>
              </div>

              <div className="space-y-1.5">
                <dt className={detailLabelClass}>Área auditada</dt>
                <dd className="text-sm leading-6">
                  {minute.audited_area ??
                    minute.questionnaire?.evaluated_area ??
                    "—"}
                </dd>
              </div>

              <div className="space-y-1.5">
                <dt className={detailLabelClass}>
                  Representante de la organización
                </dt>
                <dd className="text-sm leading-6">
                  {minute.organization_representative || "—"}
                </dd>
              </div>

              <div className="space-y-1.5">
                <dt className={detailLabelClass}>Número de auditoría</dt>
                <dd className="text-sm leading-6">
                  {minute.questionnaire?.number ?? "—"}
                </dd>
              </div>
            </dl>
          </DetailSection>

          <DetailSection
            icon={Users}
            title="Equipo auditor"
            action={
              totalMembers > 0 ? (
                <Badge variant="secondary" className="tabular-nums">
                  {totalMembers}
                </Badge>
              ) : undefined
            }
          >
            <div className="space-y-5">
              <TeamGroup
                label={AUDIT_MINUTE_ROLE_LABELS.LEAD_AUDITOR}
                members={leadAuditor}
              />
              <TeamGroup
                label={AUDIT_MINUTE_ROLE_LABELS.AUDITOR}
                members={auditors}
              />
              <TeamGroup
                label={AUDIT_MINUTE_ROLE_LABELS.OBSERVER}
                members={observers}
              />
              <TeamGroup
                label={AUDIT_MINUTE_ROLE_LABELS.TECHNICAL_EXPERT}
                members={experts}
              />
            </div>
          </DetailSection>

          <DetailSection
            icon={FileText}
            title="Información de la auditoría"
            description="Contexto, objetivo, alcance y criterio evaluado."
          >
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className={detailLabelClass}>Descripción</p>
                <p className="whitespace-pre-wrap text-sm leading-6">
                  {minute.description}
                </p>
              </div>

              <div className="grid gap-5 border-t border-border/60 pt-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <p className={detailLabelClass}>Objetivo</p>
                  <p className="whitespace-pre-wrap text-sm leading-6">
                    {minute.objective}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className={detailLabelClass}>Alcance</p>
                  <p className="whitespace-pre-wrap text-sm leading-6">
                    {minute.scope}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-border/60 pt-5">
                <p className={detailLabelClass}>Criterio</p>
                <p className="whitespace-pre-wrap text-sm leading-6">
                  {minute.criterion}
                </p>
              </div>
            </div>
          </DetailSection>

          <DetailSection
            icon={FileText}
            title="Hallazgos"
            action={
              findingsCount > 0 ? (
                <Badge variant="secondary" className="tabular-nums">
                  {findingsCount}
                </Badge>
              ) : undefined
            }
          >
            {minute.findings_description ? (
              <div className="mb-4 space-y-1.5">
                <p className={detailLabelClass}>Descripción de los hallazgos</p>
                <p className="whitespace-pre-wrap text-sm leading-6">
                  {minute.findings_description}
                </p>
              </div>
            ) : null}

            {findingsCount === 0 ? (
              <DetailEmpty icon={FileText}>
                No se registraron hallazgos.
              </DetailEmpty>
            ) : (
              <ol className="space-y-3">
                {minute.findings.map((item, index) => (
                  <li key={item.id} className="flex gap-3">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold tabular-nums text-muted-foreground">
                      {index + 1}
                    </span>
                    <p className="whitespace-pre-wrap text-sm leading-6">
                      {item.description}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </DetailSection>

          <DetailSection
            icon={ClipboardCheck}
            title="No conformidades"
            action={
              nonconformitiesCount > 0 ? (
                <Badge variant="secondary" className="tabular-nums">
                  {nonconformitiesCount}
                </Badge>
              ) : undefined
            }
          >
            {nonconformitiesCount === 0 ? (
              <DetailEmpty icon={ClipboardCheck}>
                No se registraron no conformidades.
              </DetailEmpty>
            ) : (
              <ol className="space-y-3">
                {minute.nonconformities.map((item, index) => {
                  const styles = item.category
                    ? NONCONFORMITY_STYLES[item.category]
                    : null;

                  return (
                    <li
                      key={item.id}
                      className="relative overflow-hidden rounded-lg border border-border/60 bg-card p-4 pl-5"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-y-0 left-0 w-1",
                          styles?.accent ?? "bg-muted-foreground/30",
                        )}
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex size-6 items-center justify-center rounded-full bg-muted text-[11px] font-semibold tabular-nums text-muted-foreground">
                          {index + 1}
                        </span>

                        {item.category ? (
                          <Badge variant="outline" className={styles?.badge}>
                            {AUDIT_NONCONFORMITY_CATEGORY_LABELS[item.category]}
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Sin categoría</Badge>
                        )}
                      </div>

                      <p className="mt-2.5 whitespace-pre-wrap text-sm leading-6">
                        {item.description}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </DetailSection>

          <DetailSection icon={ClipboardCheck} title="Conclusiones">
            <div className="rounded-lg border border-primary/15 bg-primary/[0.04] p-4">
              <p className="whitespace-pre-wrap text-sm leading-6">
                {minute.conclusions}
              </p>
            </div>
          </DetailSection>

          <DetailSection
            icon={ClipboardCheck}
            title="Observaciones"
            action={
              observationsCount > 0 ? (
                <Badge variant="secondary" className="tabular-nums">
                  {observationsCount}
                </Badge>
              ) : undefined
            }
          >
            {observationsCount === 0 ? (
              <DetailEmpty icon={ClipboardCheck}>
                No se registraron observaciones.
              </DetailEmpty>
            ) : (
              <ol className="space-y-3">
                {minute.observations.map((item, index) => (
                  <li key={item.id} className="flex gap-3">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold tabular-nums text-muted-foreground">
                      {index + 1}
                    </span>
                    <p className="whitespace-pre-wrap text-sm leading-6">
                      {item.description}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </DetailSection>
        </div>

        <aside className="min-w-0 space-y-5 xl:sticky xl:top-6 xl:self-start">
          <DetailSection icon={UserRound} title="Registro y responsables">
            <dl className="space-y-4">
              <div className="space-y-1">
                <dt
                  className={cn(detailLabelClass, "flex items-center gap-1.5")}
                >
                  <UserRound className="size-3.5" />
                  Responsable del auditado
                </dt>
                <dd className="text-sm leading-6">
                  {formalName(minute.audited_responsible_employee) || "—"}
                </dd>
                <dd className="text-xs text-muted-foreground">
                  {minute.audited_responsible_employee?.job_title?.name ?? "—"}
                </dd>
              </div>

              <div className="space-y-1 border-t border-border/60 pt-4">
                <dt
                  className={cn(detailLabelClass, "flex items-center gap-1.5")}
                >
                  <UserRoundCheck className="size-3.5" />
                  Registrada por
                </dt>
                <dd className="text-sm leading-6">
                  {minute.registered_by ?? "—"}
                </dd>
              </div>

              <div className="space-y-1 border-t border-border/60 pt-4">
                <dt
                  className={cn(detailLabelClass, "flex items-center gap-1.5")}
                >
                  <UserRoundPen className="size-3.5" />
                  Última actualización
                </dt>
                <dd className="text-sm leading-6">
                  {minute.updated_by ?? "—"}
                </dd>
              </div>
            </dl>
          </DetailSection>
        </aside>
      </div>
    </div>
  );
}
