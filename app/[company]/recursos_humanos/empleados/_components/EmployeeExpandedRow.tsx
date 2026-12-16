"use client";

import type { ReactNode } from "react";
import {
  Contact,
  IdCard,
  KeyRound,
  Users,
  type LucideIcon,
} from "lucide-react";

import {
  EDUCATION_LEVEL_LABELS,
  MARITAL_STATUS_LABELS,
} from "@/components/forms/general/employeeSchema";
import { TagBadge } from "@/components/misc/TagBadge";
import { fullAddress } from "@/lib/address";
import { formatCalendarDate } from "@/lib/date";
import { END_TYPE_META } from "@/lib/employee-lifecycle";
import { locationLabel } from "@/lib/locations";
import { fullName } from "@/lib/person-name";
import { formatPhone } from "@/lib/phone";
import type { Employee } from "@/types";

const GENDER_LABEL: Record<string, string> = {
  MALE: "Hombre",
  FEMALE: "Mujer",
};

const Row = ({ label, value }: { label: string; value?: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 py-1.5 max-sm:flex-col max-sm:gap-0">
    <dt className="shrink-0 text-[13px] text-muted-foreground">{label}</dt>
    <dd className="min-w-0 text-right text-sm font-medium wrap-anywhere text-foreground max-sm:text-left max-sm:text-base">
      {value || "—"}
    </dd>
  </div>
);

const Group = ({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) => (
  <section className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700/60 dark:bg-slate-900/40">
    <h4 className="mb-1 flex items-center gap-2 text-[13px] font-semibold text-foreground/80">
      <Icon className="size-4 text-muted-foreground" />
      {title}
    </h4>
    <dl className="divide-y divide-border/60">{children}</dl>
  </section>
);

/** Lo que la fila no muestra: datos personales, contacto, trabajo y acceso al sistema. */
export function EmployeeExpandedRow({ employee }: { employee: Employee }) {
  const period = employee.period;
  const endMeta = period?.end_type ? END_TYPE_META[period.end_type] : null;
  const rifLabel = employee.rif
    ? `${employee.rif_type ? `${employee.rif_type}-` : ""}${employee.rif}`
    : null;
  const completeAddress = fullAddress(employee);
  const references = employee.personal_references ?? [];

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-3">
        <Group icon={IdCard} title="Datos personales">
          <Row label="Género" value={GENDER_LABEL[employee.gender]} />
          <Row label="Tipo de sangre" value={employee.blood_type} />
          <Row
            label="Nacimiento"
            value={formatCalendarDate(employee.birth_date, "date", "")}
          />
          {employee.marital_status && (
            <Row
              label="Estado civil"
              value={
                MARITAL_STATUS_LABELS[employee.marital_status] ??
                employee.marital_status
              }
            />
          )}
          {employee.education_level && (
            <Row
              label="Nivel académico"
              value={
                EDUCATION_LEVEL_LABELS[employee.education_level] ??
                employee.education_level
              }
            />
          )}
          {rifLabel && (
            <Row
              label="RIF"
              value={<span className="font-mono">{rifLabel}</span>}
            />
          )}
        </Group>

        <Group icon={Contact} title="Contacto">
          <Row label="Correo" value={employee.email} />
          <Row label="Teléfono" value={formatPhone(employee.phone)} />
          <Row label="Dirección" value={completeAddress || null} />
        </Group>

        <Group icon={KeyRound} title="Trabajo y acceso">
          <Row
            label="Sede"
            value={employee.location ? locationLabel(employee.location) : null}
          />
          <Row
            label="Ingreso"
            value={formatCalendarDate(
              period?.started_at ?? employee.start_date,
              "date",
              "",
            )}
          />
          {!employee.isActive && (
            <>
              <Row
                label="Egreso"
                value={formatCalendarDate(
                  period?.ended_at ?? employee.end_date,
                  "date",
                  "",
                )}
              />
              <Row
                label="Motivo"
                value={
                  endMeta ? (
                    <TagBadge tone={endMeta.tone}>{endMeta.label}</TagBadge>
                  ) : null
                }
              />
              {period?.end_reason && (
                <Row label="Detalle" value={period.end_reason} />
              )}
            </>
          )}
          <Row label="Usuario" value={employee.user?.username} />
        </Group>
      </div>

      {references.length > 0 && (
        <Group icon={Users} title="Referencias personales / Emergencia">
          {references.map((ref, idx) => {
            const refName = ref.full_name || fullName(ref);
            const refAddr = ref.full_address || fullAddress(ref);
            const metaParts = [
              ref.relationship,
              ref.years_known !== null && ref.years_known !== undefined
                ? `${ref.years_known} ${ref.years_known === 1 ? "año" : "años"}`
                : null,
            ].filter(Boolean);

            return (
              <Row
                key={ref.id ?? idx}
                label={
                  metaParts.length > 0
                    ? `${refName} (${metaParts.join(" · ")})`
                    : refName
                }
                value={
                  <span className="flex flex-col items-end max-sm:items-start">
                    <span className="tabular-nums">
                      {formatPhone(ref.phone)}
                    </span>
                    {refAddr && (
                      <span className="text-xs font-normal text-muted-foreground">
                        {refAddr}
                      </span>
                    )}
                  </span>
                }
              />
            );
          })}
        </Group>
      )}
    </div>
  );
}
