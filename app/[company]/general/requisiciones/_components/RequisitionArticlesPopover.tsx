"use client";

import { Layers, Package, Plane } from "lucide-react";

import ArticleLifecycleIcon from "@/components/misc/ArticleLifecycleIcon";
import TransitUpdatesLink from "@/components/misc/TransitUpdatesLink";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { fullName } from "@/lib/person-name";
import {
  isUnitaryCategory,
  UNITARY_UNIT_LABEL,
} from "@/lib/purchases/requisition-measure";
import { cn, formatRequestedDate, toAltPartNumbers } from "@/lib/utils";
import type { ArticleLifecycleStage, MyRequisition } from "@/types/purchase";

interface Props {
  requisition: MyRequisition;
}

interface MetaField {
  label: string;
  value: string | number;
}

interface ArticleRowProps {
  icon: typeof Layers;
  title: string;
  subtitle?: string;
  fields: MetaField[];
  quantity: string | number;
  unit: string;
  lifecycleStage?: ArticleLifecycleStage | null;
  transitArticleId?: number | null;
  transitUpdatesCount?: number;
  statusTag?: { label: string; tone: "amber" | "sky" | "emerald" } | null;
  muted?: boolean;
}

const ArticleRow = ({
  icon: Icon,
  title,
  subtitle,
  fields,
  quantity,
  unit,
  lifecycleStage,
  transitArticleId,
  transitUpdatesCount,
  statusTag,
  muted,
}: ArticleRowProps) => {
  const hasTrackingIcons =
    Boolean(lifecycleStage) ||
    (Boolean(transitArticleId) &&
      (lifecycleStage === "TRANSIT" || (transitUpdatesCount ?? 0) > 0));

  const tagCls =
    statusTag?.tone === "amber"
      ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:border-amber-400/35 dark:bg-amber-400/12 dark:text-amber-300"
      : statusTag?.tone === "sky"
        ? "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:border-sky-400/35 dark:bg-sky-400/12 dark:text-sky-300"
        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300";

  return (
    <div
      className={cn(
        "rounded-lg border border-slate-200/80 bg-white p-3 shadow-xs transition-colors hover:border-slate-300/90 dark:border-slate-700/60 dark:bg-slate-900/80 dark:hover:border-slate-600",
        muted && "opacity-65",
      )}
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-muted/70 text-muted-foreground ring-1 ring-inset ring-border/60 dark:bg-slate-800 dark:text-slate-400">
          <Icon className="size-3.5" aria-hidden />
        </span>

        <div className="min-w-0 flex-1 leading-tight">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-sm font-semibold text-foreground wrap-anywhere">
              {title}
            </p>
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
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-baseline gap-1 rounded-md border border-primary/20 bg-primary/8 px-2 py-0.5 text-xs font-semibold text-primary tabular-nums">
            <span>{quantity}</span>
            <span className="font-medium opacity-80">{unit}</span>
          </span>

          {hasTrackingIcons && (
            <div className="flex items-center gap-1.5 rounded-md bg-muted/60 px-1.5 py-1 dark:bg-slate-800/80">
              <TransitUpdatesLink
                articleId={transitArticleId}
                stage={lifecycleStage}
                count={transitUpdatesCount}
              />
              <ArticleLifecycleIcon stage={lifecycleStage} />
            </div>
          )}
        </div>
      </div>

      {fields.length > 0 && (
        <div
          className={cn(
            "mt-2.5 grid gap-x-3 gap-y-2 rounded-md bg-muted/40 px-2.5 py-2 dark:bg-slate-800/50",
            fields.length === 1
              ? "grid-cols-1"
              : fields.length === 2
                ? "grid-cols-2"
                : "grid-cols-2 sm:grid-cols-3",
          )}
        >
          {fields.map((field) => (
            <div key={field.label} className="min-w-0">
              <span className="block text-xs text-muted-foreground">
                {field.label}
              </span>
              <span className="block text-xs font-semibold text-foreground wrap-anywhere">
                {field.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const getBatchArticles = (batch: any): any[] => {
  if (Array.isArray(batch?.batch_articles)) return batch.batch_articles;
  return batch?.batch_articles ? [batch.batch_articles] : [];
};

export default function RequisitionArticlesPopover({ requisition }: Props) {
  const batches = requisition.batch ?? [];
  const generalArticles = requisition.general_articles ?? [];

  const allBatchArticles = batches.flatMap((b: any) => getBatchArticles(b));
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

  // Los originales sustituidos se muestran con su etiqueta pero no duplican el conteo activo.
  const activeBatchCount = allBatchArticles.filter(
    (a: any) => !a.id || !aeroSubIds.has(Number(a.id)),
  ).length;
  const activeGeneralCount = generalArticles.filter(
    (a: any) => !a.id || !genSubIds.has(Number(a.id)),
  ).length;
  const totalCount = activeBatchCount + activeGeneralCount;
  const hasArticles = allBatchArticles.length + generalArticles.length > 0;

  return (
    <Popover>
      <TooltipProvider delayDuration={150}>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <button
                type="button"
                disabled={!hasArticles}
                aria-label={
                  hasArticles
                    ? `Ver ${totalCount} ${totalCount === 1 ? "artículo" : "artículos"} de la solicitud ${requisition.order_number}`
                    : "Sin artículos asociados"
                }
                className={cn(
                  // Ancho fijo (igual que Estado) y `inline-grid` en vez de
                  // `flex justify-center` para que la regla móvil
                  // `[&_.justify-center]:justify-start` no descentre el botón.
                  "inline-grid h-7 w-22 shrink-0 grid-flow-col place-content-center place-items-center gap-1.5 rounded-md border text-xs font-medium tabular-nums transition-colors max-md:h-8",
                  hasArticles
                    ? "border-slate-200/80 bg-muted/40 text-slate-700 hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-95 data-[state=open]:border-primary/40 data-[state=open]:bg-primary/10 data-[state=open]:text-primary dark:border-slate-700/60 dark:text-slate-200"
                    : "cursor-not-allowed border-border/50 bg-muted/20 text-muted-foreground/40",
                )}
              >
                <Package className="size-3.5 shrink-0 opacity-75" aria-hidden />
                <span className="whitespace-nowrap">
                  {hasArticles
                    ? `${totalCount} ${totalCount === 1 ? "ítem" : "ítems"}`
                    : "0 ítems"}
                </span>
              </button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs max-md:hidden">
            {hasArticles
              ? "Ver artículos de la solicitud"
              : "Sin artículos asociados"}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <PopoverContent
        align="center"
        sideOffset={8}
        collisionPadding={12}
        // Evita que Radix enfoque el primer botón interno (p. ej. la bitácora)
        // y dispare su Tooltip automáticamente apenas se abre el popover.
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-md max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 p-0 shadow-xl dark:border-slate-700/60"
      >
        <div className="flex items-center justify-between gap-3 border-b bg-linear-to-b from-slate-50 to-background px-4 py-3 dark:from-slate-900/60">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <Package className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-sm font-semibold text-foreground">
                Artículos solicitados
              </p>
              <p className="truncate text-xs text-muted-foreground tabular-nums">
                {requisition.order_number}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
            {totalCount} {totalCount === 1 ? "ítem" : "ítems"}
          </span>
        </div>

        <div className="max-h-[55vh] space-y-2 overflow-y-auto bg-muted/20 p-2.5 dark:bg-slate-950/30">
          {batches.flatMap((batch: any, batchIndex: number) =>
            getBatchArticles(batch).map(
              (article: any, articleIndex: number) => {
                const acronym =
                  typeof article.aircraft === "string"
                    ? article.aircraft
                    : article.aircraft?.acronym;

                const altList = toAltPartNumbers(
                  article.article_alt_part_number,
                );
                const pmaList = toAltPartNumbers(
                  article.article_pma_part_number,
                );

                const isAeronauticalItem = Boolean(
                  batch.name ||
                  article.article_part_number ||
                  altList.length > 0 ||
                  pmaList.length > 0,
                );

                const fields: MetaField[] = [];
                if (article.article_part_number) {
                  fields.push({
                    label: article.is_pma ? "P/N (PMA)" : "P/N",
                    value: article.article_part_number,
                  });
                }
                if (article.is_pma && article.oem_part_number) {
                  fields.push({
                    label: "OEM",
                    value: article.oem_part_number,
                  });
                }
                if (altList.length > 0) {
                  fields.push({
                    label: "P/N alterno",
                    value: altList.join(" / "),
                  });
                }
                if (pmaList.length > 0) {
                  fields.push({
                    label: "P/N PMA",
                    value: pmaList.join(" / "),
                  });
                }
                if (acronym) {
                  fields.push({ label: "Aeronave", value: acronym });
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
                    icon={acronym ? Plane : Layers}
                    title={batch.name ?? article.description ?? "Artículo"}
                    subtitle={batch.category}
                    fields={fields}
                    quantity={article.quantity ?? "—"}
                    unit={
                      isUnitaryCategory(batch.category)
                        ? UNITARY_UNIT_LABEL
                        : (article.unit?.label ??
                          (isAeronauticalItem ? "—" : "UND"))
                    }
                    lifecycleStage={article.lifecycle_stage}
                    transitArticleId={article.transit_article_id}
                    transitUpdatesCount={article.transit_updates_count}
                    statusTag={statusTag}
                    muted={isSubstituted}
                  />
                );
              },
            ),
          )}

          {generalArticles.map((article: any) => {
            const fields: MetaField[] = [];

            if (article.variant_type) {
              fields.push({
                label: "Presentación",
                value: article.variant_type,
              });
            }

            if (article.requested_date) {
              fields.push({
                label: "Fecha solicitada",
                value: formatRequestedDate(article.requested_date),
              });
            }

            const authorizedName = article.authorized_employee
              ? fullName(article.authorized_employee) ||
                article.authorized_employee.full_name?.toUpperCase() ||
                article.authorized_employee.dni_employee
              : null;

            const destinations = [
              article.department?.name,
              article.third_party?.name,
              article.employee && fullName(article.employee),
              authorizedName,
            ].filter(Boolean);

            if (destinations.length > 0) {
              fields.push({
                label: "Destino",
                value: destinations.join(" / "),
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
                icon={Package}
                title={article.description ?? "—"}
                fields={fields}
                quantity={article.quantity ?? "—"}
                unit={article.unit?.label ?? "—"}
                lifecycleStage={article.lifecycle_stage}
                statusTag={statusTag}
                muted={isSubstituted}
              />
            );
          })}

          {!hasArticles && (
            <p className="px-4 py-4 text-center text-sm text-muted-foreground">
              Esta solicitud no posee artículos asociados.
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
