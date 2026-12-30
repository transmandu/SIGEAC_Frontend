"use client";

import { useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  CalendarDays,
  FileDown,
  FileText,
  Handshake,
  MessageSquare,
  Plane,
  Tag,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";

import { useDeleteRequisition } from "@/actions/mantenimiento/compras/requisiciones/actions";
import { canDeleteGeneralRequisition } from "@/app/[company]/general/requisiciones/_components/GeneralRequisitionRowActions";
import { SubstitutionFlowItem } from "@/app/[company]/compras/_components/SubstitutionFlowItem";
import { RequisitionObservationsTrigger } from "@/components/misc/RequisitionObservationsTrigger";
import DownloadRequisitionPdfDialog from "@/components/dialogs/mantenimiento/compras/DownloadRequisitionPdfDialog";
import UpdateRequisitionPriorityDialog from "@/components/dialogs/mantenimiento/compras/UpdateRequisitionPriorityDialog";
import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import DetailLoadError from "@/components/misc/DetailLoadError";
import ImageViewer from "@/components/misc/ImageViewer";
import PriorityChangeNotice from "@/components/misc/PriorityChangeNotice";
import RequisitionCycle from "@/components/misc/RequisitionCycle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { useGetRequisitionByOrderNumber } from "@/hooks/mantenimiento/compras/useGetRequisitionByOrderNumber";
import { formatInstant } from "@/lib/date";
import { fullName } from "@/lib/person-name";
import {
  isUnitaryCategory,
  UNITARY_UNIT_LABEL,
} from "@/lib/purchases/requisition-measure";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { AeronauticalArticleCard } from "./_components/AeronauticalArticleCard";
import { ContextSection, ImageAttachment } from "./_components/ContextSection";
import { DeleteRequisitionConfirmDialog } from "./_components/DeleteRequisitionConfirmDialog";
import { GeneralArticleCard } from "./_components/GeneralArticleCard";
import {
  getBatchArticles,
  PRIORITY_BADGE_META,
  RECEPTION_ROLES,
  REQUISITION_STATUS_META,
  TYPE_SUBTITLE,
} from "./_components/requisition-detail.meta";

const RequisitionPage = () => {
  const [openDelete, setOpenDelete] = useState(false);
  const [openPdf, setOpenPdf] = useState(false);
  const [openPriority, setOpenPriority] = useState(false);
  const [viewerImage, setViewerImage] = useState<string | null>(null);

  const { user } = useAuth();
  const { selectedCompany } = useCompanyStore();
  const timeZone = useCompanyTimezone();
  const router = useRouter();
  const { order_number } = useParams<{ order_number: string }>();
  const searchParams = useSearchParams();
  const sourceCompany = searchParams.get("source");

  const { data, isLoading, isPending, isError, refetch } =
    useGetRequisitionByOrderNumber({
      company: selectedCompany?.slug,
      order_number,
      sourceCompany,
    });

  const { deleteRequisition } = useDeleteRequisition();

  // Al recargar (F5) `selectedCompany` tarda un tick en hidratar desde el store
  // y la query nace deshabilitada (`isLoading === false`, `isPending === true`).
  // Sin comprobar esto, pintaba `DetailLoadError` antes de lanzar la petición.
  if (!selectedCompany?.slug || isLoading || (isPending && !isError)) {
    return (
      <ContentLayout title="Solicitud de Compra" loading>
        <div />
      </ContentLayout>
    );
  }

  if (isError || !data) {
    return (
      <DetailLoadError
        title="Solicitud de Compra"
        subject="La solicitud de compra"
        label={order_number}
        onRetry={() => refetch()}
      />
    );
  }

  const isExternalReadOnly = Boolean(
    data.read_only || data.is_external_agreement || sourceCompany,
  );

  const userRoles = user?.roles?.map((r) => r.name) ?? [];
  const hasReceptionAccess = userRoles.some((r) => RECEPTION_ROLES.includes(r));
  const isWarehouseOrSuperuser = userRoles.some((r) =>
    ["SUPERUSER", "JEFE_ALMACEN", "ANALISTA_ALMACEN"].includes(r),
  );
  const isCreator =
    data.created_by?.id != null &&
    user?.id != null &&
    data.created_by.id === user.id;
  // Si el usuario no es SUPERUSER ni de almacén y tampoco creó la solicitud,
  // llegó a ella porque otro usuario lo registró como solicitante.
  const isRequesterOnly =
    !isExternalReadOnly &&
    !isWarehouseOrSuperuser &&
    user?.id != null &&
    !isCreator;
  const canChangePriority =
    !isExternalReadOnly &&
    userRoles.some((r) => ["JEFE_ALMACEN", "SUPERUSER"].includes(r)) &&
    data.status !== "APPROVED" &&
    data.status !== "REJECTED";

  const canDelete = canDeleteGeneralRequisition(
    {
      status: data.status,
      created_by: data.created_by,
      is_external_agreement: data.is_external_agreement,
      read_only: data.read_only || Boolean(sourceCompany),
    },
    user,
  );

  const batches = data.batch ?? [];
  const generalArticles = data.general_articles ?? [];

  const batchArticleCount = batches.reduce(
    (acc, batch) => acc + getBatchArticles(batch).length,
    0,
  );
  const generalArticleCount = generalArticles.length;
  const totalArticleCount = batchArticleCount + generalArticleCount;

  const handleDelete = async () => {
    if (!selectedCompany?.slug) return;

    try {
      await deleteRequisition.mutateAsync({
        id: data.id,
        company: selectedCompany.slug,
      });
      setOpenDelete(false);
      router.push(`/${selectedCompany.slug}/general/requisiciones`);
    } catch {
      // `useDeleteRequisition` ya muestra el aviso con notifyError.
    }
  };

  const statusMeta = REQUISITION_STATUS_META[data.status?.toUpperCase()] ?? {
    label: data.status || "—",
    badgeCls: REQUISITION_STATUS_META.CREATED.badgeCls,
  };
  const priorityMeta = data.priority
    ? PRIORITY_BADGE_META[data.priority.toUpperCase()]
    : undefined;
  const typeLabel = TYPE_SUBTITLE[data.type?.toUpperCase() ?? ""] ?? data.type;

  const overviewItems = [
    {
      label: "Creado por",
      value: data.created_by ? fullName(data.created_by) : "SISTEMA",
      icon: UserCheck,
    },
    {
      label: "Solicitado por",
      value: data.requested_by?.toUpperCase() || "—",
      icon: UserPlus,
    },
    {
      label: "Fecha de solicitud",
      value: formatInstant(data.submission_date, timeZone, "date"),
      icon: CalendarDays,
    },
    ...(data.aircraft?.acronym
      ? [
          {
            label: "Aeronave",
            value: data.aircraft.acronym,
            icon: Plane,
          },
        ]
      : []),
    ...(data.work_order
      ? [
          {
            label: "Orden de trabajo",
            value: data.work_order,
            icon: FileText,
          },
        ]
      : []),
    ...(data.department?.name
      ? [
          {
            label: "Departamento",
            value: data.department.name,
            icon: Building2,
          },
        ]
      : []),
    ...(data.third_party?.name
      ? [
          {
            label: "Tercero",
            value: data.third_party.name,
            icon: Handshake,
          },
        ]
      : []),
  ];

  const actionToolbar = !isExternalReadOnly ? (
    <TooltipProvider delayDuration={120}>
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/40 bg-muted/30 px-2 py-1 shadow-xs backdrop-blur-md sm:flex-nowrap">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Descargar PDF"
              onClick={() => setOpenPdf(true)}
              className="group size-11 rounded-xl border border-transparent text-blue-600 transition-all duration-200 hover:border-border/40 hover:bg-muted/60 hover:text-blue-700 hover:shadow-xs active:scale-95 dark:text-blue-400 dark:hover:text-blue-300"
            >
              <FileDown className="size-5 transition-transform duration-200 group-hover:scale-110" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">
            Descargar PDF
          </TooltipContent>
        </Tooltip>

        {canChangePriority && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Cambiar prioridad"
                onClick={() => setOpenPriority(true)}
                className="group size-11 rounded-xl border border-transparent text-amber-600 transition-all duration-200 hover:border-border/40 hover:bg-muted/60 hover:text-amber-700 hover:shadow-xs active:scale-95 dark:text-amber-400 dark:hover:text-amber-300"
              >
                <Tag className="size-5 transition-transform duration-200 group-hover:scale-110" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Cambiar prioridad
            </TooltipContent>
          </Tooltip>
        )}

        {canDelete && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Eliminar solicitud"
                onClick={() => setOpenDelete(true)}
                className="group size-11 rounded-xl border border-transparent text-red-600 transition-all duration-200 hover:border-border/40 hover:bg-muted/60 hover:text-red-700 hover:shadow-xs active:scale-95 dark:text-red-400 dark:hover:text-red-300"
              >
                <Trash2 className="size-5 transition-transform duration-200 group-hover:scale-110" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Eliminar solicitud
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </TooltipProvider>
  ) : null;

  return (
    <TooltipProvider delayDuration={120}>
      <ContentLayout title="Solicitud de Compra">
        <div className="flex flex-col gap-4 sm:gap-6">
          {/* ── Migas ────────────────────────────────────────────── */}
          <PageHeader currentLabel={order_number} />

          {/* ── Cabecera ─────────────────────────────────────────── */}
          <div className="flex flex-col gap-2 border-b border-border/60 pb-3 sm:pb-4">
            <div className="flex flex-col gap-3 sm:gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex w-full min-w-0 flex-col">
                <div className="flex flex-wrap items-end gap-3 sm:gap-4 max-sm:justify-center max-sm:gap-y-2">
                  <h1 className="min-w-0 text-2xl font-semibold tracking-tight tabular-nums wrap-break-word sm:text-3xl max-sm:w-full max-sm:text-center">
                    {order_number}
                  </h1>

                  <div className="flex min-w-17.5 flex-col items-center justify-start gap-1 sm:min-w-20">
                    <span className="text-xs leading-none text-muted-foreground select-none">
                      Estado
                    </span>
                    <Badge
                      className={cn(
                        "h-6 cursor-default whitespace-nowrap rounded-md border px-2.5 text-xs font-medium",
                        statusMeta.badgeCls,
                      )}
                    >
                      {statusMeta.label}
                    </Badge>
                  </div>

                  {priorityMeta && (
                    <div className="flex min-w-17.5 flex-col items-center justify-start gap-1 sm:min-w-20">
                      <span className="text-xs leading-none text-muted-foreground select-none">
                        Prioridad
                      </span>
                      <span
                        className={cn(
                          priorityMeta.className,
                          "h-6 w-auto px-2.5",
                        )}
                      >
                        {priorityMeta.label}
                      </span>
                    </div>
                  )}
                </div>

                <p className="mt-1 text-xs text-muted-foreground sm:text-sm max-sm:text-center">
                  Solicitud de compra{typeLabel ? ` · ${typeLabel}` : ""}
                </p>

                {actionToolbar && (
                  <div className="mt-3 flex justify-center md:hidden">
                    {actionToolbar}
                  </div>
                )}
              </div>

              {actionToolbar && (
                <div className="hidden shrink-0 items-center gap-1.5 md:flex">
                  {actionToolbar}
                </div>
              )}
            </div>
          </div>

          {isExternalReadOnly && (
            <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/8 px-4 py-3 text-sm text-blue-900 dark:text-blue-100">
              <Building2 className="mt-0.5 size-5 shrink-0 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="font-semibold">
                  Solicitud registrada en{" "}
                  {data.source_company?.name ?? sourceCompany ?? "otra empresa"}{" "}
                  (empresa vinculada)
                </p>
                <p className="text-xs text-blue-800/80 dark:text-blue-200/80">
                  Esta solicitud pertenece a otra empresa asociada donde usted
                  figura como solicitante. Vista únicamente de consulta; no
                  puede editarla ni eliminarla desde aquí.
                </p>
              </div>
            </div>
          )}

          {isRequesterOnly && (
            <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/8 px-4 py-3 text-sm text-blue-900 dark:text-blue-100">
              <UserPlus className="mt-0.5 size-5 shrink-0 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="font-semibold">
                  Vista de consulta — usted figura como solicitante
                </p>
                <p className="text-xs text-blue-800/80 dark:text-blue-200/80">
                  Esta solicitud fue registrada por{" "}
                  <span className="font-medium">
                    {data.created_by
                      ? fullName(data.created_by)
                      : "otro usuario"}
                  </span>
                  , a quien corresponde su gestión. Desde aquí puede consultar
                  su detalle y seguimiento, sin permisos de modificación ni
                  eliminación.
                </p>
              </div>
            </div>
          )}

          <PriorityChangeNotice requisition={data} variant="section" />

          {/* ── Información de la solicitud + Ciclo ──────────────── */}
          <div className="@container w-full">
            <div
              className={cn(
                "grid gap-4",
                !isExternalReadOnly &&
                  "@min-[1150px]:grid-cols-[24rem_minmax(0,1fr)]",
              )}
            >
              <section className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-700/60 dark:bg-slate-900/60">
                <div className="mb-4 flex shrink-0 items-center gap-3 select-none">
                  <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">
                    Información de la solicitud
                  </span>
                  <div className="h-px flex-1 bg-border/50" />
                </div>

                <dl
                  className={cn(
                    "grid w-full grid-cols-2 gap-x-4 gap-y-3",
                    isExternalReadOnly
                      ? cn(
                          "sm:justify-items-center sm:gap-x-6 sm:gap-y-4",
                          overviewItems.length === 1
                            ? "sm:grid-cols-1"
                            : overviewItems.length === 2
                              ? "sm:grid-cols-2"
                              : overviewItems.length === 3
                                ? "sm:grid-cols-3"
                                : overviewItems.length === 4
                                  ? "sm:grid-cols-4"
                                  : overviewItems.length === 5
                                    ? "sm:grid-cols-5"
                                    : "sm:grid-cols-3 lg:grid-cols-6",
                        )
                      : cn(
                          "@min-[1150px]:grid-cols-2 @min-[1150px]:gap-y-4",
                          overviewItems.length === 3
                            ? "sm:grid-cols-3"
                            : "sm:grid-cols-4",
                        ),
                  )}
                >
                  {overviewItems.map(({ label, value, icon: Icon }) => (
                    <div
                      key={label}
                      className={cn(
                        "flex min-w-0 flex-col gap-0.5",
                        isExternalReadOnly && "sm:items-center sm:text-center",
                      )}
                    >
                      <dt className="text-xs font-medium text-muted-foreground select-none">
                        {label}
                      </dt>
                      <dd
                        className={cn(
                          "flex items-center gap-1.5 text-sm font-medium wrap-anywhere",
                          isExternalReadOnly && "sm:justify-center",
                        )}
                      >
                        <Icon className="size-3.5 shrink-0 text-muted-foreground/50" />
                        {value ?? "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              {!isExternalReadOnly && (
                <RequisitionCycle requisitionId={data.id} variant="section" />
              )}
            </div>
          </div>

          {/* ── Contexto: solo Justificación y Observaciones de Compras, centrados ─ */}
          <div className="w-full space-y-4 sm:space-y-6">
            <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-stretch gap-4 sm:gap-5 md:grid-cols-2">
              <ContextSection
                title="Justificación de la solicitud"
                icon={FileText}
                content={data.justification}
                emptyMessage="Sin justificación"
              />

              <ContextSection
                title="Observaciones de Compras"
                icon={MessageSquare}
                content={data.observation}
                emptyMessage="Sin observaciones"
                action={
                  <RequisitionObservationsTrigger
                    requisitionId={data.id}
                    orderNumber={data.order_number}
                    currentStatus={data.status}
                    sourceCompany={sourceCompany}
                    count={data.observations_count}
                    mode="readonly"
                  />
                }
              />
            </div>

            {data.image && (
              <ImageAttachment
                image={data.image}
                onImageClick={setViewerImage}
              />
            )}
          </div>

          {/* ── Artículos solicitados ────────────────────────────── */}
          <div className="space-y-3 sm:space-y-4">
            <div className="flex items-end justify-between border-b border-border/60 pb-2 select-none">
              <h2 className="text-lg font-semibold tracking-tight text-foreground/90 sm:text-xl">
                Artículos solicitados
              </h2>

              <div className="flex items-center gap-2 rounded-md border border-border/50 bg-muted/30 px-2.5 py-1 select-none">
                <span className="text-xs text-muted-foreground">Total</span>
                <span className="text-sm font-semibold tabular-nums">
                  {totalArticleCount}
                </span>
              </div>
            </div>

            {(() => {
              const flatAero = batches.flatMap((batch) =>
                getBatchArticles(batch).map((article) => ({
                  article,
                  batchId: batch.id,
                  batchName: batch.name,
                  batchCategory: batch.category,
                })),
              );
              const aeroById = new Map<
                number,
                { article: any; batchName?: string; batchCategory?: string }
              >();
              const aeroSubIds = new Set<number>();
              for (const entry of flatAero) {
                if (entry.article.id) {
                  aeroById.set(Number(entry.article.id), entry);
                }
                if (entry.article.replaced_article_requisition_id) {
                  aeroSubIds.add(
                    Number(entry.article.replaced_article_requisition_id),
                  );
                }
              }

              const genById = new Map<number, any>();
              const genSubIds = new Set<number>();
              for (const item of generalArticles) {
                if (item.id) genById.set(Number(item.id), item);
                if (item.replaced_article_requisition_id) {
                  genSubIds.add(Number(item.replaced_article_requisition_id));
                }
              }

              return (
                <div className="w-full space-y-2.5 md:px-6 lg:px-8">
                  {flatAero
                    .filter(
                      ({ article }) =>
                        !article.id || !aeroSubIds.has(Number(article.id)),
                    )
                    .map(
                      ({ article, batchId, batchName, batchCategory }, idx) => {
                        const replacedEntry =
                          article.replaced_article_requisition_id
                            ? aeroById.get(
                                Number(article.replaced_article_requisition_id),
                              )
                            : undefined;

                        const card = (
                          <AeronauticalArticleCard
                            key={`batch-${batchId ?? idx}-${article.id ?? idx}`}
                            article={article}
                            batchName={batchName}
                            batchCategory={batchCategory}
                            onImageClick={setViewerImage}
                            requisitionStatus={data.status}
                            requisitionId={data.id}
                            showJourney={!isExternalReadOnly}
                            hasReceptionAccess={hasReceptionAccess}
                            replacedLabel={
                              replacedEntry?.article.article_part_number ?? null
                            }
                          />
                        );

                        if (replacedEntry) {
                          const orig = replacedEntry.article;
                          return (
                            <SubstitutionFlowItem
                              key={`aero-sub-${article.id ?? idx}`}
                              className="mx-0"
                              title={replacedEntry.batchName || "Artículo"}
                              category={replacedEntry.batchCategory}
                              partNumber={orig.article_part_number}
                              altPartNumber={orig.article_alt_part_number}
                              pmaPartNumber={orig.article_pma_part_number}
                              quantity={orig.quantity}
                              unitLabel={
                                isUnitaryCategory(replacedEntry.batchCategory)
                                  ? UNITARY_UNIT_LABEL
                                  : orig.unit?.label
                              }
                              priority={orig.priority}
                            >
                              {card}
                            </SubstitutionFlowItem>
                          );
                        }

                        return card;
                      },
                    )}

                  {generalArticles
                    .filter(
                      (article) =>
                        !article.id || !genSubIds.has(Number(article.id)),
                    )
                    .map((article) => {
                      const replaced = article.replaced_article_requisition_id
                        ? genById.get(
                            Number(article.replaced_article_requisition_id),
                          )
                        : undefined;

                      const card = (
                        <GeneralArticleCard
                          key={article.id}
                          article={article}
                          onImageClick={setViewerImage}
                          requisitionStatus={data.status}
                          requisitionId={data.id}
                          showJourney={!isExternalReadOnly}
                          hasReceptionAccess={hasReceptionAccess}
                          replacedLabel={replaced?.description ?? null}
                        />
                      );

                      if (replaced) {
                        return (
                          <SubstitutionFlowItem
                            key={`gen-sub-${article.id}`}
                            className="mx-0"
                            title={replaced.description || "Artículo"}
                            category="General / Ferreteria"
                            variant={replaced.variant_type}
                            quantity={replaced.quantity}
                            unitLabel={replaced.unit?.label}
                            priority={replaced.priority}
                          >
                            {card}
                          </SubstitutionFlowItem>
                        );
                      }

                      return card;
                    })}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Diálogo PDF */}
        {openPdf && (
          <DownloadRequisitionPdfDialog
            req={{ id: data.id, order_number: data.order_number }}
            open={openPdf}
            onOpenChange={setOpenPdf}
          />
        )}

        {/* Diálogo prioridad */}
        {openPriority && (
          <UpdateRequisitionPriorityDialog
            req={{
              ...data,
              submission_date: data.submission_date ?? "",
              batch: data.batch ?? undefined,
              general_articles: data.general_articles ?? undefined,
            }}
            open={openPriority}
            setOpen={setOpenPriority}
            onSuccess={() => {
              void refetch();
            }}
          />
        )}

        {/* Confirmación de eliminación */}
        <DeleteRequisitionConfirmDialog
          open={openDelete}
          onOpenChange={setOpenDelete}
          orderNumber={order_number}
          totalArticleCount={totalArticleCount}
          batchArticleCount={batchArticleCount}
          generalArticleCount={generalArticleCount}
          isPending={deleteRequisition.isPending}
          onConfirm={handleDelete}
        />

        <ImageViewer
          openImage={viewerImage}
          onClose={() => setViewerImage(null)}
        />
      </ContentLayout>
    </TooltipProvider>
  );
};

export default RequisitionPage;
