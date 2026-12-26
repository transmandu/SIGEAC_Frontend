"use client";

import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  FileText,
  HelpCircle,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import { useRedirectAuthenticatedSms } from "@/app/acceso_publico/[company]/sms/_components/useRedirectAuthenticatedSms";
import { GuestContentLayout } from "@/components/layout/GuestContentLayout";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { TagBadge } from "@/components/misc/TagBadge";
import { cn } from "@/lib/utils";

const SelectReportType = () => {
  const router = useRouter();
  const params = useParams();
  const company = (params.company as string) ?? "";
  const { isCheckingSession, isRedirecting } = useRedirectAuthenticatedSms(
    company,
    company ? `/${company}/general/reporte/pagina_de_sms` : null,
  );

  if (isCheckingSession || isRedirecting) {
    return (
      <GuestContentLayout title="Reportes SMS">
        <div className="flex h-[70vh] w-full items-center justify-center">
          <Loader2 className="size-12 origin-center animate-spin text-primary sm:size-20" />
        </div>
      </GuestContentLayout>
    );
  }

  const reportTypes = [
    {
      type: "voluntario",
      title: "Reporte voluntario",
      badge: "Preventivo",
      badgeTone: "emerald" as const,
      description:
        "Informe peligros, observaciones o condiciones inseguras de forma preventiva y confidencial para fortalecer la seguridad operacional.",
      icon: FileText,
      features: [
        "Completamente confidencial y opcionalmente anónimo",
        "Orientado a la prevención temprana de peligros",
        "Aporte directo a la mejora continua del SMS",
      ],
      buttonText: "Ir al reporte voluntario",
      cardSurface:
        "border-emerald-500/20 bg-linear-to-br from-emerald-500/[0.07] via-white to-white hover:border-emerald-500/45 hover:shadow-md dark:border-emerald-500/25 dark:from-emerald-500/[0.10] dark:via-slate-900/80 dark:to-slate-900/60 dark:hover:border-emerald-400/45",
      iconSurface:
        "bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400",
      checkClass: "text-emerald-600 dark:text-emerald-400",
    },
    {
      type: "obligatorio",
      title: "Reporte obligatorio",
      badge: "Normativo",
      badgeTone: "rose" as const,
      description:
        "Registre sucesos, incidentes o eventos operacionales ocurridos que requieren notificación y seguimiento obligatorio según normativa.",
      icon: AlertTriangle,
      features: [
        "Requerido por normativa aeronáutica vigente",
        "Registro formal de incidentes y eventos ocurridos",
        "Seguimiento e investigación obligatoria del SMS",
      ],
      buttonText: "Ir al reporte obligatorio",
      cardSurface:
        "border-rose-500/20 bg-linear-to-br from-rose-500/[0.07] via-white to-white hover:border-rose-500/45 hover:shadow-md dark:border-rose-500/25 dark:from-rose-500/[0.10] dark:via-slate-900/80 dark:to-slate-900/60 dark:hover:border-rose-400/45",
      iconSurface:
        "bg-rose-500/12 text-rose-600 ring-1 ring-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400",
      checkClass: "text-rose-600 dark:text-rose-400",
    },
  ];

  return (
    <GuestContentLayout title="Reportes SMS">
      <div className="mx-auto flex min-h-[calc(100dvh-11rem)] w-full max-w-4xl flex-col justify-center gap-6 py-4 sm:gap-8">
        {/* Cabecera centrada con contexto */}
        <header className="mx-auto flex max-w-2xl flex-col items-center space-y-3 text-center">
          <TagBadge tone="sky" icon={ShieldCheck}>
            Seguridad Operacional · {company.toUpperCase()}
          </TagBadge>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Canal de reportes de seguridad
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Seleccione el tipo de reporte que corresponde a la situación que
            desea informar. Su participación contribuye directamente a mantener
            operaciones seguras.
          </p>
        </header>

        {/* Tarjetas con tinte cromático suave */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
          {reportTypes.map((report) => {
            const IconComponent = report.icon;
            return (
              <section
                key={report.type}
                className={cn(
                  "flex h-full flex-col rounded-xl border p-5 shadow-xs transition-all duration-200 sm:p-6",
                  report.cardSurface,
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-xl",
                      report.iconSurface,
                    )}
                  >
                    <IconComponent className="size-5" />
                  </div>
                  <TagBadge tone={report.badgeTone} className="shrink-0">
                    {report.badge}
                  </TagBadge>
                </div>

                <div className="mt-4 space-y-1.5">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    {report.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {report.description}
                  </p>
                </div>

                <ul className="mt-5 flex-1 space-y-2.5 border-t border-border/50 pt-4">
                  {report.features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300"
                    >
                      <Check
                        className={cn(
                          "mt-0.5 size-4 shrink-0",
                          report.checkClass,
                        )}
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6">
                  <ActionTriggerButton
                    type="button"
                    className="w-full max-sm:h-10"
                    onClick={() =>
                      router.push(
                        `/acceso_publico/${company}/sms/crear_reporte/${report.type}`,
                      )
                    }
                  >
                    <span className="truncate">{report.buttonText}</span>
                    <ArrowRight className="size-4 shrink-0" />
                  </ActionTriggerButton>
                </div>
              </section>
            );
          })}
        </div>

        {/* Franja compacta de ayuda */}
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-muted/30 px-4 py-3.5 text-center sm:flex-row sm:px-5 sm:text-left dark:border-slate-700/60">
          <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
            <HelpCircle className="size-4 shrink-0 text-primary" />
            <span>
              ¿No está seguro de qué tipo de reporte utilizar? Consulte el
              portal informativo de SMS.
            </span>
          </div>
          <button
            type="button"
            onClick={() => router.push(`/acceso_publico/${company}/sms`)}
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary/80 hover:underline"
          >
            Ir al portal SMS
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      </div>
    </GuestContentLayout>
  );
};

export default SelectReportType;
