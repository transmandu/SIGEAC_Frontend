"use client";

import { ArrowRight, History, UserRound } from "lucide-react";

import {
  EDUCATION_LEVEL_LABELS,
  MARITAL_STATUS_LABELS,
} from "@/components/forms/general/employeeSchema";
import type {
  EmployeeChangeLogFieldDiff,
  EmployeeChangeLogItem,
} from "@/hooks/recursos_humanos/useGetEmployeeChangeLogs";
import { formatCalendarDate } from "@/lib/date";
import { formatPhone } from "@/lib/phone";

const GENDER_LABEL: Record<string, string> = {
  MALE: "Hombre",
  FEMALE: "Mujer",
};

const PHOTO_LABEL: Record<string, string> = {
  present: "Foto registrada",
  updated: "Foto actualizada",
};

function formatFieldValue(
  field: string,
  raw: EmployeeChangeLogFieldDiff["from"],
  display?: string | null,
): string | null {
  if (display && display.trim() !== "") {
    return display;
  }

  if (raw === null || raw === undefined || raw === "") {
    return null;
  }

  const value = String(raw);

  if (field === "phone") {
    return formatPhone(value) || value;
  }

  if (field === "birth_date") {
    return formatCalendarDate(value, "date", value);
  }

  if (field === "gender") {
    return GENDER_LABEL[value.toUpperCase()] ?? value;
  }

  if (field === "marital_status") {
    return MARITAL_STATUS_LABELS[value.toUpperCase()] ?? value;
  }

  if (field === "education_level") {
    return EDUCATION_LEVEL_LABELS[value.toUpperCase()] ?? value;
  }

  if (field === "profile_photo") {
    return PHOTO_LABEL[value] ?? value;
  }

  if (field === "user_id") {
    return "Usuario eliminado";
  }

  return value;
}

/** Detalle expandido de un registro de actividad: cada campo modificado (antes → después). */
export function EmployeeChangeLogExpandedRow({
  log,
}: {
  log: EmployeeChangeLogItem;
}) {
  const isCreation = log.action === "CREATED";

  return (
    <div className="space-y-3">
      <section className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700/60 dark:bg-slate-900/40">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-[13px] font-semibold text-foreground/80">
            <History className="size-4 text-muted-foreground" />
            {isCreation
              ? "Datos registrados al crear la ficha"
              : "Detalle de cambios"}
          </h4>

          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <UserRound className="size-3.5" />
            <span>
              {log.actor.full_name
                ? `${log.actor.full_name} (@${log.actor.username})`
                : `@${log.actor.username}`}
            </span>
          </span>
        </div>

        {log.changes.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">
            Sin detalle de campos registrado.
          </p>
        ) : (
          <dl className="divide-y divide-border/60">
            {log.changes.map((change) => {
              const before = formatFieldValue(
                change.field,
                change.from,
                change.from_display,
              );
              const after = formatFieldValue(
                change.field,
                change.to,
                change.to_display,
              );

              return (
                <div
                  key={change.field}
                  className="grid gap-1 py-2 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-baseline sm:gap-4"
                >
                  <dt className="text-[13px] font-medium text-muted-foreground">
                    {change.label}
                  </dt>
                  <dd className="flex min-w-0 flex-wrap items-center gap-2 text-sm wrap-anywhere">
                    {isCreation ? (
                      <span className="font-medium text-slate-800 dark:text-slate-100">
                        {after ?? "Sin dato"}
                      </span>
                    ) : (
                      <>
                        {before ? (
                          <span className="text-muted-foreground line-through decoration-muted-foreground/50">
                            {before}
                          </span>
                        ) : (
                          <span className="italic text-muted-foreground">
                            Sin dato previo
                          </span>
                        )}
                        <ArrowRight
                          aria-hidden
                          className="size-3.5 shrink-0 text-muted-foreground"
                        />
                        {after ? (
                          <span className="font-medium text-slate-800 dark:text-slate-100">
                            {after}
                          </span>
                        ) : (
                          <span className="italic text-muted-foreground">
                            Sin dato
                          </span>
                        )}
                      </>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
      </section>
    </div>
  );
}
