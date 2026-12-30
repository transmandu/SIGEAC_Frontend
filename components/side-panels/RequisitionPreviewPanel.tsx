"use client";

import {
  Plane,
  FileText,
  MessageSquare,
  UserCheck,
  UserPlus,
  CalendarDays,
  Building2,
  Handshake,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import CopyPartNumberButton from "@/components/misc/CopyPartNumberButton";
import { RequisitionObservationsTrigger } from "@/components/misc/RequisitionObservationsTrigger";
import RequisitionDropdownActions from "@/components/dropdowns/mantenimiento/compras/RequisitionDropdownActions";
import { cn, formatRequestedDate, toAltPartNumbers } from "@/lib/utils";
import {
  isUnitaryCategory,
  UNITARY_UNIT_LABEL,
} from "@/lib/purchases/requisition-measure";
import type { Requisition } from "@/types/purchase";
import { fullName } from "@/lib/person-name";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { formatInstant } from "@/lib/date";

interface Props {
  requisition: Requisition | null;
  onClose: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  CREATED: "Creada",
  RECEIVED: "Recibida",
  IN_PROGRESS: "En proceso",
  QUOTED: "Cotizada",
  APPROVED: "Aprobada",
  REJECTED: "Rechazada",
};

const statusLabel = (status?: string) =>
  STATUS_LABELS[status ?? ""] ?? status ?? "—";

const statusBadgeClass = (status?: string) => {
  const created = status === "CREATED";
  const received = status === "RECEIVED";
  const process = status === "IN_PROGRESS" || status === "QUOTED";
  const approved = status === "APPROVED";

  return cn(
    "select-none whitespace-nowrap rounded-md border h-6 px-2.5 text-xs font-medium",
    created &&
      "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
    received &&
      "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    process &&
      "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300",
    approved &&
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    !created &&
      !received &&
      !process &&
      !approved &&
      "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  );
};

const PRIORITY_LABELS: Record<string, string> = {
  LOW: "Baja",
  MEDIUM: "Media",
  HIGH: "Alta",
};

const priorityBadgeClass = (priority?: string) =>
  cn(
    "select-none whitespace-nowrap gap-1.5 rounded-md border h-6 px-2.5 text-xs font-medium",
    priority === "LOW" &&
      "border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-300",
    priority === "MEDIUM" &&
      "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300",
    priority === "HIGH" &&
      "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
    !priority && "border-slate-500/30 bg-slate-500/10 text-slate-400",
  );

const priorityDotClass = (priority?: string) =>
  cn(
    "size-1.5 rounded-full",
    priority === "LOW" && "bg-green-400",
    priority === "MEDIUM" && "bg-orange-500",
    priority === "HIGH" && "bg-red-500",
  );

interface MetaItemProps {
  label: string;
  value?: string | null;
  icon?: typeof UserCheck;
}

const MetaItem = ({ label, value, icon: Icon }: MetaItemProps) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <span className="text-xs font-medium text-muted-foreground select-none">
      {label}
    </span>
    <span className="flex items-start gap-1.5 text-sm font-medium">
      {Icon && (
        <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/50" />
      )}
      <span className="min-w-0 wrap-anywhere">{value ?? "—"}</span>
    </span>
  </div>
);

interface DetailChipProps {
  label: string;
  value: string | number;
  copyable?: boolean;
}

interface DestinationEntry {
  key: string;
  label: string;
  value: string;
}

interface ArticleRowProps {
  title: string;
  typeBadge?: string;
  statusTag?: { label: string; tone: "amber" | "sky" | "emerald" } | null;
  muted?: boolean;
  details: DetailChipProps[];
  destinations: DestinationEntry[];
  quantity: string | number;
  unit: string;
}

const ArticleRow = ({
  title,
  typeBadge,
  statusTag,
  muted,
  details,
  destinations,
  quantity,
  unit,
}: ArticleRowProps) => {
  const tagCls =
    statusTag?.tone === "amber"
      ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:border-amber-400/35 dark:bg-amber-400/12 dark:text-amber-300"
      : statusTag?.tone === "sky"
        ? "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:border-sky-400/35 dark:bg-sky-400/12 dark:text-sky-300"
        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300";

  return (
    <div
      className={cn(
        "rounded-md border border-border/60 bg-background/80",
        muted && "opacity-65",
      )}
    >
      {/* ── Nivel 1: título + detalles ───────────────────── */}
      <div className="flex flex-col gap-1 px-3 pt-3 pb-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold leading-snug wrap-break-word">
              {title}
            </span>
            {statusTag && (
              <span
                className={cn(
                  "inline-flex h-5 items-center rounded-md border px-1.5 text-xs font-medium select-none",
                  tagCls,
                )}
              >
                {statusTag.label}
              </span>
            )}
          </div>
          {typeBadge && (
            <span className="select-none shrink-0 rounded bg-muted/60 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
              {typeBadge}
            </span>
          )}
        </div>

        {details.length > 0 && (
          <div className="flex flex-wrap gap-x-3 gap-y-0.5">
            {details.map((d) => (
              <span
                key={d.label}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground"
              >
                {d.label}: <span className="text-foreground/70">{d.value}</span>
                {d.copyable && (
                  <CopyPartNumberButton
                    value={String(d.value)}
                    label={d.label}
                  />
                )}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ── Nivel 2: destinos ─────────────────────────────── */}
      {destinations.length > 0 && (
        <div className="flex flex-col gap-1 border-t border-border/50 px-3 py-2">
          {destinations.map(({ key, label, value }) => (
            <div key={key} className="flex items-baseline gap-1.5 text-xs">
              <span className="shrink-0 text-muted-foreground">{label}:</span>
              <span className="text-foreground/80 wrap-break-word">
                {value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* ── Nivel 3: cantidad ─────────────────────────────── */}
      <div className="flex items-center justify-between border-t border-border/50 px-3 py-2">
        <span className="text-xs text-muted-foreground">Cantidad</span>
        <span className="text-sm font-semibold tabular-nums">
          {quantity}{" "}
          <span className="text-xs font-normal text-muted-foreground">
            {unit}
          </span>
        </span>
      </div>
    </div>
  );
};

export default function RequisitionPreviewPanel({
  requisition,
  onClose,
}: Props) {
  const timeZone = useCompanyTimezone();
  if (!requisition) return null;

  const batches = requisition.batch ?? [];
  const generalArticles = requisition.general_articles ?? [];

  const toBatchArticles = (b: any): any[] =>
    Array.isArray(b?.batch_articles)
      ? b.batch_articles
      : b?.batch_articles
        ? [b.batch_articles]
        : [];

  const allBatchArticles = batches.flatMap(toBatchArticles);
  const aeroLabelById = new Map<number, string>();
  const aeroSubIds = new Set<number>();
  for (const item of allBatchArticles) {
    if (item.id && item.article_part_number) {
      aeroLabelById.set(Number(item.id), item.article_part_number);
    }
    if (item.replaced_article_requisition_id) {
      aeroSubIds.add(Number(item.replaced_article_requisition_id));
    }
  }

  const genLabelById = new Map<number, string>();
  const genSubIds = new Set<number>();
  for (const item of generalArticles) {
    if (item.id && item.description) {
      genLabelById.set(Number(item.id), item.description);
    }
    if (item.replaced_article_requisition_id) {
      genSubIds.add(Number(item.replaced_article_requisition_id));
    }
  }

  const hasArticles = allBatchArticles.length + generalArticles.length > 0;
  const totalArticles =
    allBatchArticles.filter((a: any) => !a.id || !aeroSubIds.has(Number(a.id)))
      .length +
    generalArticles.filter((a: any) => !a.id || !genSubIds.has(Number(a.id)))
      .length;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-2 border-b px-4 py-3">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="min-w-0 truncate text-sm font-semibold"
              title={requisition.order_number}
            >
              {requisition.order_number}
            </span>
            <Badge
              className={cn(statusBadgeClass(requisition.status), "shrink-0")}
            >
              {statusLabel(requisition.status)}
            </Badge>
            {requisition.priority && (
              <Badge
                className={cn(
                  priorityBadgeClass(requisition.priority),
                  "shrink-0",
                )}
              >
                <span className={priorityDotClass(requisition.priority)} />
                {PRIORITY_LABELS[requisition.priority] ?? requisition.priority}
              </Badge>
            )}
          </div>
          <span className="text-xs text-muted-foreground">
            Resumen de la requisición y sus artículos.
          </span>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 size-7"
          onClick={onClose}
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="flex justify-center px-4 pt-3 empty:hidden">
        <RequisitionDropdownActions req={requisition} variant="bar" />
      </div>

      <div className="flex flex-col gap-5 overflow-y-auto px-4 py-4">
        {/* ── Resumen ─────────────────────────────────────── */}
        <div className="rounded-md border border-border/50 bg-muted/20 px-3 py-3">
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <MetaItem
              label="Creado por"
              value={
                requisition.created_by
                  ? fullName(requisition.created_by)
                  : "Sistema"
              }
              icon={UserCheck}
            />
            <MetaItem
              label="Solicitado por"
              value={requisition.requested_by}
              icon={UserPlus}
            />
            <MetaItem
              label="Fecha de solicitud"
              value={formatInstant(
                requisition.submission_date,
                timeZone,
                "dd MMM yyyy",
                "—",
              )}
              icon={CalendarDays}
            />
            {requisition.aircraft?.acronym && (
              <MetaItem
                label="Aeronave"
                value={requisition.aircraft.acronym}
                icon={Plane}
              />
            )}
            {requisition.department && (
              <MetaItem
                label="Departamento"
                value={requisition.department.name}
                icon={Building2}
              />
            )}
            {requisition.third_party && (
              <MetaItem
                label="Tercero"
                value={requisition.third_party.name}
                icon={Handshake}
              />
            )}
          </div>
        </div>

        {/* ── Justificación / Observación ─────────────────── */}
        <div className="grid grid-cols-1 gap-3">
          <div className="rounded-md border border-border/60 bg-linear-to-b from-muted/30 to-muted/10 p-3">
            <div className="flex items-center gap-2 mb-2 select-none">
              <FileText className="size-3.5 text-muted-foreground/60" />
              <span className="text-xs font-semibold text-muted-foreground">
                Justificación
              </span>
            </div>
            <p className="text-sm text-foreground/80 whitespace-pre-wrap">
              {requisition.justification?.trim() || "Sin justificación."}
            </p>
          </div>

          <div className="rounded-md border border-border/60 bg-linear-to-b from-muted/30 to-muted/10 p-3">
            <div className="flex items-center justify-between gap-2 mb-2 select-none">
              <div className="flex items-center gap-2">
                <MessageSquare className="size-3.5 text-muted-foreground/60" />
                <span className="text-xs font-semibold text-muted-foreground">
                  Observación
                </span>
              </div>
              <RequisitionObservationsTrigger
                requisitionId={requisition.id}
                orderNumber={requisition.order_number}
                currentStatus={requisition.status}
                count={requisition.observations_count}
                mode="manage"
              />
            </div>
            <p className="text-sm text-foreground/80 whitespace-pre-wrap">
              {requisition.observation?.trim() || "Sin observaciones."}
            </p>
          </div>
        </div>

        {/* ── Artículos ────────────────────────────────────── */}
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b border-border/60 pb-2 select-none">
            <span className="text-xs font-semibold text-foreground/90">
              Artículos solicitados
            </span>
            <div className="flex items-center gap-1.5 rounded-md border border-border/50 bg-muted/30 px-2 py-0.5">
              <span className="text-xs text-muted-foreground">Total</span>
              <span className="text-xs font-semibold tabular-nums">
                {totalArticles}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {batches.flatMap((batch: any, batchIndex: number) =>
              toBatchArticles(batch).map(
                (article: any, articleIndex: number) => {
                  const acronym =
                    typeof article.aircraft === "string"
                      ? article.aircraft
                      : article.aircraft?.acronym;

                  const altDisplay = toAltPartNumbers(
                    article.article_alt_part_number,
                  ).join(" / ");
                  const pmaDisplay = toAltPartNumbers(
                    article.article_pma_part_number,
                  ).join(" / ");

                  const details: DetailChipProps[] = [
                    {
                      label: article.is_pma ? "P/N (PMA)" : "P/N",
                      value: article.article_part_number ?? "N/A",
                      copyable: !!article.article_part_number,
                    },
                  ];

                  if (article.is_pma && article.oem_part_number) {
                    details.push({
                      label: "OEM",
                      value: article.oem_part_number,
                      copyable: true,
                    });
                  }

                  if (altDisplay) {
                    details.push({
                      label: "Alt. P/N",
                      value: altDisplay,
                      copyable: true,
                    });
                  }

                  if (pmaDisplay) {
                    details.push({
                      label: "PMA",
                      value: pmaDisplay,
                      copyable: true,
                    });
                  }

                  const destinations: DestinationEntry[] = [];

                  if (requisition.requested_by) {
                    destinations.push({
                      key: "requested_by",
                      label: "Solicitante",
                      value: requisition.requested_by,
                    });
                  }

                  if (acronym) {
                    destinations.push({
                      key: "aircraft",
                      label: "Aeronave",
                      value: acronym,
                    });
                  }

                  const isSubstituted =
                    !!article.id && aeroSubIds.has(Number(article.id));
                  const replacedPn = article.replaced_article_requisition_id
                    ? (aeroLabelById.get(
                        Number(article.replaced_article_requisition_id),
                      ) ?? null)
                    : null;
                  const statusTag = isSubstituted
                    ? ({ label: "Sustituido", tone: "amber" } as const)
                    : article.added_by_purchasing
                      ? article.replaced_article_requisition_id
                        ? ({
                            label: replacedPn
                              ? `Sustituto de ${replacedPn}`
                              : "Sustituto",
                            tone: "sky",
                          } as const)
                        : ({ label: "Adicional", tone: "emerald" } as const)
                      : null;

                  return (
                    <ArticleRow
                      key={`batch-${batchIndex}-${articleIndex}`}
                      title={batch.name}
                      typeBadge={batch.category}
                      statusTag={statusTag}
                      muted={isSubstituted}
                      details={details}
                      destinations={destinations}
                      quantity={article.quantity ?? "-"}
                      unit={
                        isUnitaryCategory(batch.category)
                          ? UNITARY_UNIT_LABEL
                          : (article.unit?.label ?? "N/A")
                      }
                    />
                  );
                },
              ),
            )}

            {generalArticles.map((article: any) => {
              const details: DetailChipProps[] = [];

              if (article.variant_type) {
                details.push({
                  label: "Present. / Especif.",
                  value: article.variant_type,
                });
              }

              if (article.requested_date) {
                details.push({
                  label: "Fecha solicitud",
                  value: formatRequestedDate(article.requested_date),
                });
              }

              const destinations: DestinationEntry[] = [
                article.department && {
                  key: "department",
                  label: "Departamento",
                  value: article.department.acronym ?? article.department.name,
                },
                article.third_party && {
                  key: "third_party",
                  label: "Tercero",
                  value: article.third_party.name,
                },
                article.employee && {
                  key: "employee",
                  label: "Solicitante",
                  value: fullName(article.employee),
                },
                article.authorized_employee && {
                  key: "authorized_employee",
                  label: "Solicitante externo",
                  value:
                    article.authorized_employee.full_name ??
                    article.authorized_employee.dni_employee,
                },
              ].filter(Boolean) as DestinationEntry[];

              if (destinations.length === 0 && requisition.requested_by) {
                destinations.push({
                  key: "requested_by",
                  label: "Solicitante",
                  value: requisition.requested_by,
                });
              }

              const isSubstituted =
                !!article.id && genSubIds.has(Number(article.id));
              const replacedDesc = article.replaced_article_requisition_id
                ? (genLabelById.get(
                    Number(article.replaced_article_requisition_id),
                  ) ?? null)
                : null;
              const statusTag = isSubstituted
                ? ({ label: "Sustituido", tone: "amber" } as const)
                : article.added_by_purchasing
                  ? article.replaced_article_requisition_id
                    ? ({
                        label: replacedDesc
                          ? `Sustituto de ${replacedDesc}`
                          : "Sustituto",
                        tone: "sky",
                      } as const)
                    : ({ label: "Adicional", tone: "emerald" } as const)
                  : null;

              return (
                <ArticleRow
                  key={`general-${article.id}`}
                  title={article.description ?? "N/A"}
                  typeBadge="General"
                  statusTag={statusTag}
                  muted={isSubstituted}
                  details={details}
                  destinations={destinations}
                  quantity={article.quantity ?? "-"}
                  unit={article.unit?.label ?? "N/A"}
                />
              );
            })}

            {!hasArticles && (
              <p className="text-sm text-muted-foreground italic text-center px-2 py-3">
                Esta requisición no posee artículos asociados.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
