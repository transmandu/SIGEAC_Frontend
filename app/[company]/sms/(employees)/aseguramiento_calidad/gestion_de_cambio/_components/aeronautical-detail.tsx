"use client";

import { Fragment } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Camera,
  CheckCircle2,
  FileDown,
  FileText,
  Loader2,
  MapPin,
  Paperclip,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserRound,
} from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FileServer } from "@/components/misc/FileServer";
import { ImageGalleryDialog } from "@/components/dialogs/general/ImageGalleryDialog";
import { useGetChangeRequestByNumber } from "@/hooks/sms/aeronautical/gestion_de_cambio/useGetChangeRequestByNumber";
import { useChangeRequestPhotoUrls } from "@/hooks/sms/aeronautical/gestion_de_cambio/useChangeRequestPhotoUrls";
import { useCompanyStore } from "@/stores/CompanyStore";
import { cn, dateFormat, getResult } from "@/lib/utils";
import type {
  ChangeHazard,
  ChangeHazardAnalysis,
  ChangeStatus,
  ChangeType,
} from "@/types/sms/aeronautical/change-request";
import type { ChangePhotographicRecord, MitigationMeasure } from "@/types";
import { fullName } from "@/lib/person-name";

const STATUS_STYLES: Record<
  ChangeStatus,
  { label: string; className: string }
> = {
  BORRADOR: {
    label: "Borrador",
    className: "bg-muted text-muted-foreground border-border",
  },
  EN_REVISION: {
    label: "En revisión",
    className:
      "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800",
  },
  APROBADO: {
    label: "Aprobado",
    className:
      "bg-green-100 text-green-700 border-green-200 dark:bg-green-950/50 dark:text-green-400 dark:border-green-800",
  },
  RECHAZADO: {
    label: "Rechazado",
    className:
      "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-400 dark:border-red-800",
  },
  EN_EJECUCION: {
    label: "En ejecución",
    className:
      "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800",
  },
  CERRADO: {
    label: "Cerrado",
    className:
      "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800",
  },
};

const CHANGE_TYPE_LABELS: Record<ChangeType, string> = {
  INTERNO: "Cambio interno",
  EXTERNO: "Cambio externo",
};

type TolerabilityLevel = "INTOLERABLE" | "TOLERABLE" | "ACEPTABLE" | "UNKNOWN";

const RISK_LEVEL_STYLES: Record<
  TolerabilityLevel,
  { label: string; badge: string; surface: string; cell: string; dot: string }
> = {
  INTOLERABLE: {
    label: "Intolerable",
    badge:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
    surface: "bg-red-50/70 dark:bg-red-950/25",
    cell: "bg-red-500/25 dark:bg-red-500/30",
    dot: "bg-red-500",
  },
  TOLERABLE: {
    label: "Tolerable",
    badge:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    surface: "bg-amber-50/70 dark:bg-amber-950/25",
    cell: "bg-amber-400/30 dark:bg-amber-400/25",
    dot: "bg-amber-400",
  },
  ACEPTABLE: {
    label: "Aceptable",
    badge:
      "border-green-200 bg-green-50 text-green-700 dark:border-green-900/60 dark:bg-green-950/40 dark:text-green-300",
    surface: "bg-green-50/70 dark:bg-green-950/25",
    cell: "bg-green-500/20 dark:bg-green-500/25",
    dot: "bg-green-500",
  },
  UNKNOWN: {
    label: "Sin evaluar",
    badge: "border-border bg-muted/30 text-muted-foreground",
    surface: "bg-muted/25",
    cell: "bg-muted",
    dot: "bg-muted-foreground/40",
  },
};

const MATRIX_PROBABILITIES = [1, 2, 3, 4, 5] as const;
const MATRIX_SEVERITIES = ["A", "B", "C", "D", "E"] as const;

function riskLevelFor(result?: string | null): TolerabilityLevel {
  const level = result ? getResult(result.toUpperCase()) : undefined;

  return (level as TolerabilityLevel | undefined) ?? "UNKNOWN";
}

function riskResultFor(analysis?: ChangeHazardAnalysis | null): string {
  if (!analysis) return "";
  return `${analysis.probability}${analysis.severity}`.toUpperCase();
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
      {children}
    </span>
  );
}

function FieldValue({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1 text-sm leading-6 wrap-break-word">{children || "—"}</p>
  );
}

function MetaCell({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof CalendarDays;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2.5 bg-background px-3.5 py-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <FieldLabel>{label}</FieldLabel>
        <p className="mt-0.5 line-clamp-2 text-sm font-medium leading-5 wrap-break-word">
          {children}
        </p>
      </div>
    </div>
  );
}

function RiskStat({
  label,
  analysis,
}: {
  label: string;
  analysis?: ChangeHazardAnalysis | null;
}) {
  const result = riskResultFor(analysis);
  const meta = RISK_LEVEL_STYLES[riskLevelFor(result)];

  return (
    <div
      className={cn(
        "rounded-lg px-3.5 py-3",
        meta.surface,
        !analysis && "border border-dashed border-border/70",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <FieldLabel>{label}</FieldLabel>
        <span className={cn("size-2 rounded-full", meta.dot)} />
      </div>

      {analysis ? (
        <>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-semibold leading-none tabular-nums">
              {result}
            </span>
            <span className="text-xs font-medium">{meta.label}</span>
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Probabilidad {analysis.probability} · Severidad {analysis.severity}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          Sin evaluación registrada
        </p>
      )}
    </div>
  );
}

function RiskMatrix({
  analysis,
  label,
}: {
  analysis?: ChangeHazardAnalysis | null;
  label: "inicial" | "residual";
}) {
  const activeProbability = Number(analysis?.probability ?? 0);
  const activeSeverity = analysis?.severity?.toUpperCase();

  return (
    <div className="min-w-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <FieldLabel>Matriz · riesgo {label}</FieldLabel>
        {analysis ? (
          <Badge
            variant="outline"
            className={
              RISK_LEVEL_STYLES[riskLevelFor(riskResultFor(analysis))].badge
            }
          >
            {riskResultFor(analysis)}
          </Badge>
        ) : null}
      </div>

      <div className="grid grid-cols-[1.25rem_repeat(5,minmax(0,1fr))] gap-1 text-center">
        <span aria-hidden />
        {MATRIX_PROBABILITIES.map((probability) => (
          <span
            key={probability}
            className="text-[10px] font-medium text-muted-foreground"
          >
            {probability}
          </span>
        ))}

        {MATRIX_SEVERITIES.map((severity) => (
          <Fragment key={severity}>
            <span className="flex items-center justify-end pr-1 text-[10px] font-medium text-muted-foreground">
              {severity}
            </span>
            {MATRIX_PROBABILITIES.map((probability) => {
              const cellResult = `${probability}${severity}`;
              const meta = RISK_LEVEL_STYLES[riskLevelFor(cellResult)];
              const isActive =
                activeProbability === probability &&
                activeSeverity === severity;

              return (
                <div
                  key={cellResult}
                  aria-label={`Probabilidad ${probability}, severidad ${severity}: ${meta.label}`}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-[4px] text-[10px] font-semibold tabular-nums transition-shadow",
                    meta.cell,
                    isActive
                      ? "text-foreground shadow-sm ring-2 ring-foreground/70 ring-offset-1 ring-offset-background"
                      : "text-foreground/45",
                  )}
                >
                  {cellResult}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function InfoField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="min-w-0">
      <FieldLabel>{label}</FieldLabel>
      <FieldValue>{value}</FieldValue>
    </div>
  );
}

function MeasureItem({
  measure,
  index,
}: {
  measure: MitigationMeasure;
  index: number;
}) {
  const controls = measure.follow_up_controls ?? [];

  return (
    <li className="border-t border-border/60 pt-4 first:border-t-0 first:pt-0">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
          {index + 1}
        </span>

        <div className="min-w-0 flex-1 space-y-2.5">
          <p className="text-sm font-medium leading-6 wrap-break-word">
            {measure.description}
          </p>

          <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
            <DetailMeta
              icon={UserCheck}
              label="Responsable"
              value={measure.implementation_responsible}
            />
            <DetailMeta
              icon={UserRound}
              label="Supervisor"
              value={measure.implementation_supervisor}
            />
            <DetailMeta
              icon={CalendarClock}
              label="Fecha estimada"
              value={dateFormat(measure.estimated_date, "PPP")}
            />
            <DetailMeta
              icon={CalendarCheck}
              label="Fecha de ejecución"
              value={
                measure.execution_date
                  ? dateFormat(measure.execution_date, "PPP")
                  : "Pendiente"
              }
            />
          </div>

          {controls.length ? (
            <div className="rounded-lg bg-muted/40 px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-muted-foreground" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80">
                  Controles de seguimiento
                </span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {controls.map((control) => (
                  <li
                    key={control.id}
                    className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs"
                  >
                    <span className="tabular-nums text-muted-foreground">
                      {control.date
                        ? dateFormat(control.date, "PPP")
                        : "Sin fecha"}
                    </span>
                    <span className="text-muted-foreground/50">·</span>
                    <span className="min-w-0 wrap-break-word">
                      {control.description}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </li>
  );
}

function DetailMeta({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UserCheck;
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <span className="block text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
          {label}
        </span>
        <span className="block text-xs wrap-break-word">{value || "—"}</span>
      </div>
    </div>
  );
}

function HazardCard({
  hazard,
  index,
}: {
  hazard: ChangeHazard;
  index: number;
}) {
  const plan = hazard.mitigation_plan;
  const measures = plan?.measures ?? [];
  const controlsCount = measures.reduce(
    (total, measure) => total + (measure.follow_up_controls?.length ?? 0),
    0,
  );
  const residualRisk = plan?.analysis ?? null;

  return (
    <article className="overflow-hidden rounded-xl border border-border/60 bg-background">
      <header className="border-b border-border/60 bg-muted/20 px-4 py-3.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {index + 1}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold uppercase tracking-wide">
                  {hazard.danger_type}
                </h3>
                {hazard.report_number ? (
                  <Badge
                    variant="outline"
                    className="font-mono text-[11px] text-muted-foreground"
                  >
                    {hazard.report_number}
                  </Badge>
                ) : null}
              </div>
              <p className="mt-1 text-sm leading-6 wrap-break-word">
                {hazard.description}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
            {plan ? (
              <Badge variant="secondary" className="tabular-nums">
                {measures.length} {measures.length === 1 ? "medida" : "medidas"}
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="font-normal text-muted-foreground"
              >
                Sin plan de mitigación
              </Badge>
            )}
            {controlsCount > 0 ? (
              <Badge variant="secondary" className="tabular-nums">
                {controlsCount} {controlsCount === 1 ? "control" : "controles"}
              </Badge>
            ) : null}
          </div>
        </div>
      </header>

      <div className="grid gap-5 p-4 lg:grid-cols-[minmax(0,1fr)_13rem]">
        <div className="min-w-0 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <RiskStat label="Riesgo inicial" analysis={hazard.analysis} />
            <RiskStat label="Riesgo residual" analysis={residualRisk} />
          </div>

          {plan ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <InfoField
                  label="Área responsable"
                  value={plan.area_responsible}
                />
                <InfoField
                  label="Posibles consecuencias"
                  value={plan.possible_consequences}
                />
                {plan.consequence_to_evaluate ? (
                  <InfoField
                    label="Consecuencia a evaluar"
                    value={plan.consequence_to_evaluate}
                  />
                ) : null}
                {plan.description ? (
                  <InfoField
                    label="Descripción del plan"
                    value={plan.description}
                  />
                ) : null}
              </div>

              <div className="border-t border-border/60 pt-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Paperclip className="size-4 text-muted-foreground" />
                    <h4 className="text-sm font-medium">
                      Medidas de mitigación
                    </h4>
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {measures.length}
                  </span>
                </div>

                {measures.length ? (
                  <ol className="space-y-4">
                    {measures.map((measure, measureIndex) => (
                      <MeasureItem
                        key={measure.id}
                        measure={measure}
                        index={measureIndex}
                      />
                    ))}
                  </ol>
                ) : (
                  <p className="rounded-lg bg-muted/30 px-3 py-2.5 text-sm text-muted-foreground">
                    Aún no hay medidas registradas para este peligro.
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="rounded-lg border border-dashed border-border/70 bg-muted/20 px-3 py-4 text-sm text-muted-foreground">
              Sin plan de mitigación ni medidas registradas para este peligro.
            </p>
          )}
        </div>

        <div className="min-w-0 lg:self-start lg:pt-0.5">
          <RiskMatrix
            analysis={residualRisk ?? hazard.analysis}
            label={residualRisk ? "residual" : "inicial"}
          />
        </div>
      </div>
    </article>
  );
}

function DetailSkeleton() {
  return (
    <div
      className="mx-auto flex w-full max-w-7xl flex-col gap-5 pb-12"
      role="status"
      aria-label="Cargando detalle de la solicitud"
    >
      <Skeleton className="h-28 rounded-xl" />
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="bg-background px-3.5 py-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-2 h-4 w-32" />
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <Skeleton className="h-28 rounded-xl" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      </div>
      <span className="sr-only">Cargando…</span>
    </div>
  );
}

function PhotoStage({
  label,
  records,
  urls,
}: {
  label: string;
  records: ChangePhotographicRecord[];
  urls: Record<number, string>;
}) {
  if (!records.length) return null;

  const loadedRecords = records.filter((record) => urls[record.id]);
  const images = loadedRecords.map((record) => ({
    src: urls[record.id],
    alt: `${label} ${record.id}`,
  }));
  const indexById = new Map(loadedRecords.map((record, i) => [record.id, i]));

  return (
    <div className="space-y-2">
      <FieldLabel>
        {label} · {records.length}
      </FieldLabel>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {records.map((record) => {
          const url = urls[record.id];
          const imageIndex = indexById.get(record.id);

          const thumbnail = (
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border/60 bg-muted/30">
              {url ? (
                <Image
                  src={url}
                  alt={`${label} ${record.id}`}
                  fill
                  className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  unoptimized
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>
          );

          if (imageIndex === undefined) {
            return <div key={record.id}>{thumbnail}</div>;
          }

          return (
            <ImageGalleryDialog
              key={record.id}
              images={images}
              initialIndex={imageIndex}
              trigger={
                <button
                  type="button"
                  className="group text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-label={`Ver ${label.toLowerCase()} ${record.id}`}
                >
                  {thumbnail}
                </button>
              }
            />
          );
        })}
      </div>
    </div>
  );
}

export default function ChangeRequestDetailPage() {
  const params = useParams<{ company: string; requestNumber: string }>();
  const router = useRouter();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug ?? params.company;

  const { data: changeRequest, isLoading } = useGetChangeRequestByNumber(
    company,
    params.requestNumber,
  );

  const photoUrls = useChangeRequestPhotoUrls(
    changeRequest?.photographic_records ?? [],
    company,
  );

  if (isLoading) {
    return (
      <ContentLayout title="Detalle de Gestión de Cambio">
        <DetailSkeleton />
      </ContentLayout>
    );
  }

  if (!changeRequest) {
    return (
      <ContentLayout title="Detalle de Gestión de Cambio">
        <div className="flex flex-col items-center justify-center gap-4 h-[60vh]">
          <p className="text-sm text-muted-foreground">
            No se encontró la solicitud de cambio.
          </p>
          <Button variant="outline" onClick={() => router.back()}>
            Volver
          </Button>
        </div>
      </ContentLayout>
    );
  }

  const status = STATUS_STYLES[changeRequest.status];
  const hazards = changeRequest.hazards ?? [];
  const hazardsWithResidual = hazards.filter(
    (hazard) => hazard.mitigation_plan?.analysis,
  ).length;
  const beforePhotos = changeRequest.photographic_records?.filter(
    (record) => record.stage === "before",
  );
  const afterPhotos = changeRequest.photographic_records?.filter(
    (record) => record.stage === "after",
  );

  return (
    <ContentLayout title="Detalle de Gestión de Cambio">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 pb-12">
        <header className="rounded-xl border border-border/60 bg-muted/20 p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex min-w-0 items-start gap-3 sm:gap-4">
              <Button
                asChild
                variant="outline"
                size="icon"
                className="shrink-0"
              >
                <Link
                  href={`/${company}/sms/aseguramiento_calidad/gestion_de_cambio`}
                  aria-label="Volver a gestión de cambios"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="flex min-w-0 items-center gap-2 text-lg font-semibold sm:text-xl">
                    <FileText className="h-5 w-5 shrink-0 text-muted-foreground" />
                    <span className="truncate">
                      Solicitud{" "}
                      <span className="text-muted-foreground">
                        {changeRequest.request_number}
                      </span>
                    </span>
                  </h1>
                  <Badge variant="outline" className={status.className}>
                    {status.label}
                  </Badge>
                </div>

                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span>{CHANGE_TYPE_LABELS[changeRequest.change_type]}</span>
                  <span aria-hidden>·</span>
                  <span className="truncate">
                    {changeRequest.department?.name}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row lg:justify-end">
              <Button asChild variant="outline" className="w-full sm:w-auto">
                <Link
                  href={`/${company}/sms/aseguramiento_calidad/gestion_de_cambio/${changeRequest.request_number}/editar`}
                >
                  <Pencil className="mr-2 size-4" />
                  Editar
                </Link>
              </Button>
              <Button asChild className="w-full sm:w-auto">
                <Link
                  href={`/${company}/sms/aseguramiento_calidad/gestion_de_cambio/${changeRequest.request_number}/evaluacion`}
                >
                  <ShieldAlert className="mr-2 size-4" />
                  Evaluar peligros
                </Link>
              </Button>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 sm:grid-cols-4">
          <MetaCell icon={CalendarDays} label="Fecha de solicitud">
            {dateFormat(changeRequest.request_date, "dd MMM yyyy")}
          </MetaCell>
          <MetaCell icon={UserRound} label="Solicitante">
            {fullName(changeRequest.requested_by)}
          </MetaCell>
          <MetaCell icon={UserCheck} label="Aprobado por">
            {changeRequest.approved_by
              ? fullName(changeRequest.approved_by)
              : "Pendiente"}
          </MetaCell>
          <MetaCell icon={ShieldCheck} label="Gestión de riesgo">
            {hazardsWithResidual} de {hazards.length} evaluados
          </MetaCell>
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="flex min-w-0 flex-col gap-5">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText className="size-4 text-muted-foreground" />
                  Descripción del cambio
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 wrap-break-word">
                  {changeRequest.description || "—"}
                </p>
              </CardContent>
            </Card>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end justify-between gap-3 px-1">
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2 text-base font-semibold">
                    <ShieldAlert className="size-4 text-muted-foreground" />
                    Peligros y gestión de riesgo
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {hazards.length}{" "}
                    {hazards.length === 1 ? "peligro" : "peligros"} ·{" "}
                    {hazardsWithResidual} con riesgo residual evaluado
                  </p>
                </div>

                {hazards.length ? (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    {(["INTOLERABLE", "TOLERABLE", "ACEPTABLE"] as const).map(
                      (level) => (
                        <span
                          key={level}
                          className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
                        >
                          <span
                            className={cn(
                              "size-2 rounded-full",
                              RISK_LEVEL_STYLES[level].dot,
                            )}
                          />
                          {RISK_LEVEL_STYLES[level].label}
                        </span>
                      ),
                    )}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-col gap-4">
                {hazards.length ? (
                  hazards.map((hazard, index) => (
                    <HazardCard key={hazard.id} hazard={hazard} index={index} />
                  ))
                ) : (
                  <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border/70 px-4 py-8 text-center">
                    <AlertTriangle className="size-5 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      La solicitud no tiene peligros registrados.
                    </p>
                  </div>
                )}
              </div>
            </section>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Camera className="size-4 text-muted-foreground" />
                  Registro fotográfico
                </CardTitle>
              </CardHeader>
              <CardContent>
                {beforePhotos?.length || afterPhotos?.length ? (
                  <div className="flex flex-col gap-5">
                    <PhotoStage
                      label="Antes del cambio"
                      records={beforePhotos ?? []}
                      urls={photoUrls}
                    />
                    <PhotoStage
                      label="Después del cambio"
                      records={afterPhotos ?? []}
                      urls={photoUrls}
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border/70 px-4 py-6 text-center">
                    <Camera className="size-5 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Sin registros fotográficos.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <aside className="flex min-w-0 flex-col gap-5">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Motivos del cambio</CardTitle>
              </CardHeader>
              <CardContent>
                {changeRequest.reasons?.length ? (
                  <ul className="flex flex-col gap-2">
                    {changeRequest.reasons.map((reason) => (
                      <li
                        key={reason.id ?? reason.change_reason_id}
                        className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm"
                      >
                        <span className="font-medium">{reason.name}</span>
                        {reason.pivot?.other_description ? (
                          <span className="text-muted-foreground">
                            — {reason.pivot.other_description}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Sin motivos registrados.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <MapPin className="size-4 text-muted-foreground" />
                  Alcance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <FieldLabel>Ubicaciones</FieldLabel>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {changeRequest.locations?.length ? (
                      changeRequest.locations.map((location) => (
                        <Badge
                          key={location.id}
                          variant="secondary"
                          className="font-normal"
                        >
                          {location.name ?? location.cod_iata}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </div>
                </div>

                <div>
                  <FieldLabel>Afecta otros departamentos</FieldLabel>
                  {changeRequest.affects_other_departments ? (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {changeRequest.affected_departments?.length ? (
                        changeRequest.affected_departments.map((department) => (
                          <Badge
                            key={department.id}
                            variant="outline"
                            className="font-normal"
                          >
                            {department.name}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-sm">Sí</span>
                      )}
                    </div>
                  ) : (
                    <FieldValue>No</FieldValue>
                  )}
                </div>

                <div>
                  <FieldLabel>Afecta otros procesos</FieldLabel>
                  <FieldValue>
                    {changeRequest.affects_other_processes ? "Sí" : "No"}
                  </FieldValue>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Paperclip className="size-4 text-muted-foreground" />
                  Documento
                </CardTitle>
              </CardHeader>
              <CardContent>
                {changeRequest.document ? (
                  <FileServer path={changeRequest.document} company={company}>
                    {(url, isLoadingFile, hasError) => (
                      <Button
                        asChild
                        variant="outline"
                        className="w-full"
                        disabled={!url || hasError}
                      >
                        <a href={url ?? "#"} download>
                          {isLoadingFile ? (
                            <>
                              <Loader2 className="mr-2 size-4 animate-spin" />
                              Cargando...
                            </>
                          ) : hasError ? (
                            "No disponible"
                          ) : (
                            <>
                              <FileDown className="mr-2 size-4" />
                              Descargar documento
                            </>
                          )}
                        </a>
                      </Button>
                    )}
                  </FileServer>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Sin documento adjunto.
                  </p>
                )}
              </CardContent>
            </Card>

            {hazards.length ? (
              <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">
                      Gestión de riesgo del cambio
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {hazardsWithResidual} de {hazards.length} peligros con
                      riesgo residual evaluado.
                    </p>
                    <Button
                      asChild
                      variant="link"
                      className="mt-1 h-auto px-0 text-xs"
                    >
                      <Link
                        href={`/${company}/sms/aseguramiento_calidad/gestion_de_cambio/${changeRequest.request_number}/evaluacion`}
                      >
                        Continuar evaluación
                        <ArrowRight className="ml-1 size-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    </ContentLayout>
  );
}
