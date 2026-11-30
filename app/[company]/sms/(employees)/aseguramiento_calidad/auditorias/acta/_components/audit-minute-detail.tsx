"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  Calendar,
  ClipboardCheck,
  FileText,
  Loader2,
  MapPin,
  Pencil,
  Trash2,
  User,
  Users,
} from "lucide-react";

import { useDeleteAuditMinute } from "@/actions/sms/audit_minutes/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  AUDIT_NONCONFORMITY_CATEGORY_LABELS,
} from "@/lib/sms/audit-minute";
import { formalName } from "@/lib/person-name";
import { dateFormat } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import type {
  AuditMinute,
  AuditMinuteMember,
  AuditMinuteMemberRole,
} from "@/types/sms/audit-minute";

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
    {children}
  </span>
);

function memberName(member: AuditMinuteMember): string {
  return member.name?.trim() || formalName(member.employee) || "—";
}

function membersByRole(minute: AuditMinute, roles: AuditMinuteMemberRole[]) {
  return minute.members.filter((member) => roles.includes(member.role));
}

export function AuditMinuteDetail({
  minute,
  auditNumber,
}: {
  minute: AuditMinute;
  auditNumber: string;
}) {
  const router = useRouter();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const { deleteAuditMinute } = useDeleteAuditMinute();
  const [openDelete, setOpenDelete] = useState(false);

  const auditDetailPath = minute.audit?.number
    ? `/${company}/sms/aseguramiento_calidad/auditorias/ver/${encodeURIComponent(minute.audit.number)}`
    : `/${company}/sms/aseguramiento_calidad/auditorias`;
  const actaPath = `/${company}/sms/aseguramiento_calidad/auditorias/acta/${encodeURIComponent(auditNumber)}`;

  const handleDelete = async () => {
    if (!company) return;

    await deleteAuditMinute.mutateAsync({ company, auditNumber });
    setOpenDelete(false);
    router.push(auditDetailPath);
  };

  const leadAuditor = membersByRole(minute, ["LEAD_AUDITOR"]);
  const auditors = membersByRole(minute, ["AUDITOR"]);
  const observers = membersByRole(minute, ["OBSERVER"]);
  const experts = membersByRole(minute, ["TECHNICAL_EXPERT"]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {minute.control_number}
          </h1>
          <p className="text-sm text-muted-foreground">
            Acta de auditoría — {minute.audit?.number ?? ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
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
              <Button variant="outline" size="sm">
                <Trash2 className="mr-2 size-4 text-destructive" />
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
                equipo auditor, no conformidades y observaciones. La auditoría
                se conserva.
              </DialogDescription>

              <DialogFooter className="flex flex-col-reverse gap-2 md:gap-0">
                <Button
                  className="bg-rose-400 hover:border hover:border-black hover:bg-white hover:text-black"
                  onClick={() => setOpenDelete(false)}
                  type="button"
                >
                  Cancelar
                </Button>

                <Button
                  disabled={deleteAuditMinute.isPending}
                  className="transition-all hover:border hover:border-black hover:bg-white hover:text-black"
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

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="border-b border-border/60 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="size-4 text-muted-foreground" />
            Datos generales
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-1">
            <SectionLabel>Fecha de elaboración</SectionLabel>
            <span className="flex items-center gap-2 text-sm">
              <Calendar className="size-3.5 text-muted-foreground" />
              {minute.elaboration_date
                ? dateFormat(minute.elaboration_date, "PPP")
                : "—"}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <SectionLabel>Fecha de la auditoría</SectionLabel>
            <span className="flex items-center gap-2 text-sm">
              <Calendar className="size-3.5 text-muted-foreground" />
              {minute.audit_date ? dateFormat(minute.audit_date, "PPP") : "—"}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <SectionLabel>Lugar</SectionLabel>
            <span className="flex items-center gap-2 text-sm">
              <MapPin className="size-3.5 text-muted-foreground" />
              {minute.place}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <SectionLabel>Empresa auditada</SectionLabel>
            <span className="text-sm">{minute.audited_company_name}</span>
          </div>

          <div className="flex flex-col gap-1">
            <SectionLabel>Responsable del auditado</SectionLabel>
            <span className="flex items-center gap-2 text-sm">
              <User className="size-3.5 text-muted-foreground" />
              {minute.audited_responsible_name} —{" "}
              {minute.audited_responsible_position}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <SectionLabel>Registrada por</SectionLabel>
            <span className="text-sm">{minute.registered_by ?? "—"}</span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="border-b border-border/60 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="size-4 text-muted-foreground" />
            Equipo auditor
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 pt-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <SectionLabel>Auditor líder</SectionLabel>
            {leadAuditor.length === 0 ? (
              <span className="text-sm text-muted-foreground">—</span>
            ) : (
              <ul className="flex flex-col gap-1 text-sm">
                {leadAuditor.map((member) => (
                  <li key={member.id}>{memberName(member)}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <SectionLabel>Auditores</SectionLabel>
            {auditors.length === 0 ? (
              <span className="text-sm text-muted-foreground">—</span>
            ) : (
              <ul className="flex flex-col gap-1 text-sm">
                {auditors.map((member) => (
                  <li key={member.id}>{memberName(member)}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <SectionLabel>Observadores</SectionLabel>
            {observers.length === 0 ? (
              <span className="text-sm text-muted-foreground">
                Sin observadores
              </span>
            ) : (
              <ul className="flex flex-col gap-1 text-sm">
                {observers.map((member) => (
                  <li key={member.id}>{memberName(member)}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <SectionLabel>Experto técnico</SectionLabel>
            {experts.length === 0 ? (
              <span className="text-sm text-muted-foreground">
                Sin experto técnico
              </span>
            ) : (
              <ul className="flex flex-col gap-1 text-sm">
                {experts.map((member) => (
                  <li key={member.id}>{memberName(member)}</li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="border-b border-border/60 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardCheck className="size-4 text-muted-foreground" />
            Información de la auditoría
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 pt-4">
          {[
            { label: "Descripción", value: minute.description },
            { label: "Objetivo", value: minute.objective },
            { label: "Alcance", value: minute.scope },
            { label: "Criterio", value: minute.criterion },
          ].map((item) => (
            <div key={item.label} className="flex flex-col gap-1">
              <SectionLabel>{item.label}</SectionLabel>
              <p className="whitespace-pre-wrap text-sm">{item.value}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="border-b border-border/60 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardCheck className="size-4 text-muted-foreground" />
            No conformidades
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 pt-4">
          {minute.nonconformities.length === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              No se registraron no conformidades.
            </p>
          ) : (
            minute.nonconformities.map((item, index) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-md border border-border/40 p-3"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {index + 1}.
                  </span>
                  {item.category ? (
                    <Badge
                      variant="outline"
                      className={
                        item.category === "MAJOR"
                          ? "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-400"
                          : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-400"
                      }
                    >
                      {AUDIT_NONCONFORMITY_CATEGORY_LABELS[item.category]}
                    </Badge>
                  ) : null}
                </div>
                <p className="whitespace-pre-wrap text-sm">
                  {item.description}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="border-b border-border/60 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardCheck className="size-4 text-muted-foreground" />
            Observaciones
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 pt-4">
          {minute.observations.length === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              No se registraron observaciones.
            </p>
          ) : (
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm">
              {minute.observations.map((item) => (
                <li key={item.id} className="whitespace-pre-wrap">
                  {item.description}
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-xs">
        <CardHeader className="border-b border-border/60 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardCheck className="size-4 text-muted-foreground" />
            Conclusiones
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <p className="whitespace-pre-wrap text-sm">{minute.conclusions}</p>
        </CardContent>
      </Card>
    </div>
  );
}
