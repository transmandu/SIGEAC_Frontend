"use client";

import { Award, Calendar } from "lucide-react";

import { type CertificateGroup } from "@/app/[company]/general/cursos/certificados/columns";
import CertificatesDropDownActions from "@/components/dropdowns/aerolinea/sms/CertificatesDropDownActions";
import { formatCalendarDate } from "@/lib/date";
import { fullName } from "@/lib/person-name";

interface EmployeeCertificatesSubRowProps {
  group: CertificateGroup;
  companySlug: string;
}

export function EmployeeCertificatesSubRow({
  group,
  companySlug,
}: EmployeeCertificatesSubRowProps) {
  const certs = group.certificates;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
      <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-4 py-2 text-xs font-medium text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Award className="size-3.5 text-primary" />
          Certificados de {fullName(group.employee)}
        </span>
        <span className="tabular-nums">
          {certs.length} {certs.length === 1 ? "registro" : "registros"}
        </span>
      </div>

      <ul className="divide-y divide-border/60">
        {certs.map((cert) => (
          <li
            key={cert.id}
            className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-muted/25 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {cert.course?.name || "Sin nombre"}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-muted-foreground">
                {cert.course?.start_date && (
                  <span>
                    Inicio:{" "}
                    <span className="font-medium text-foreground">
                      {formatCalendarDate(cert.course.start_date, "date", "—")}
                    </span>
                  </span>
                )}
                {cert.course?.end_date && (
                  <span>
                    Fin:{" "}
                    <span className="font-medium text-foreground">
                      {formatCalendarDate(cert.course.end_date, "date", "—")}
                    </span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="size-3 opacity-70" />
                  Cargado:{" "}
                  {formatCalendarDate(cert.completion_date, "long", "—")}
                </span>
              </div>
            </div>

            <div
              className="flex shrink-0 items-center justify-end"
              onClick={(e) => e.stopPropagation()}
            >
              <CertificatesDropDownActions
                certificate={cert}
                companySlug={companySlug}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
