"use client";

import { ContentLayout } from "@/components/layout/ContentLayout";
import LoadingPage from "@/components/misc/LoadingPage";
import DetailLoadError from "@/components/misc/DetailLoadError";
import { Badge } from "@/components/ui/badge";
import { useGetRequisitionByOrderNumber } from "@/hooks/mantenimiento/compras/useGetRequisitionByOrderNumber";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  FileText,
  MessageSquare,
  Plane,
  UserCheck,
  UserPlus,
  CalendarDays,
  Loader2,
  Building2,
  Handshake,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { useUpdateRequisitionStatus } from "@/actions/mantenimiento/compras/requisiciones/actions";
import { cn } from "@/lib/utils";
import { SubstitutionFlowItem } from "@/app/[company]/compras/_components/SubstitutionFlowItem";
import RequisitionActions from "./_components/RequisitionActions";
import InfoSection from "./_components/InfoSection";
import { RequisitionObservationsTrigger } from "@/components/misc/RequisitionObservationsTrigger";
import ImageAttachment from "./_components/ImageAttachment";
import GeneralArticleCard from "./_components/GeneralArticleCard";
import ImageViewer from "@/components/misc/ImageViewer";
import RequisitionOutOfScope from "./_components/RequisitionOutOfScope";
import {
  statusBadgeCls,
  requisitionStatusLabel,
  requisitionTypeLabel,
  formatSolicitudDate,
  priorityPageBadgeCls,
  priorityLabel,
} from "./_components/utils/uiHelpers";
import { PageHeader } from "@/components/layout/PageHeader";
import PriorityChangeNotice from "@/components/misc/PriorityChangeNotice";
import RequisitionOverview from "@/app/[company]/compras/_components/RequisitionOverview";
import { fullName } from "@/lib/person-name";
import {
  AdvanceRequisitionStatusDialog,
  ADVANCE_REQUISITION_TOOLTIP,
  NEXT_REQUISITION_STATUS,
} from "@/components/dialogs/mantenimiento/compras/AdvanceRequisitionStatusDialog";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";

function StatusBadge({
  status,
  id,
  onSuccess,
}: {
  status?: string;
  id?: number;
  onSuccess: () => void;
}) {
  const { user } = useAuth();
  const { selectedCompany } = useCompanyStore();
  const { updateStatusRequisition } = useUpdateRequisitionStatus();
  /**
   * Estado desde el que se abrió la confirmación. Tras aplicarse el cambio el
   * badge deja de ser avanzable, y sin esta copia el diálogo se desmontaría en
   * pleno cierre dejando el `pointer-events: none` de Radix pegado en el body.
   */
  const [confirmingFrom, setConfirmingFrom] = useState<string | null>(null);

  const nextStatus = NEXT_REQUISITION_STATUS[status ?? ""];
  const isClickable = !!nextStatus && !!selectedCompany && !!id;

  const badge = (
    <Badge
      className={cn(
        statusBadgeCls(status),
        isClickable ? "cursor-pointer" : "cursor-default",
      )}
      onClick={() => {
        if (!isClickable || updateStatusRequisition.isPending) return;
        setConfirmingFrom(status ?? null);
      }}
    >
      {updateStatusRequisition.isPending && (
        <Loader2 className="mr-1 size-3 animate-spin" />
      )}
      {requisitionStatusLabel(status)}
    </Badge>
  );

  const dialog = (
    <AdvanceRequisitionStatusDialog
      status={confirmingFrom ?? undefined}
      open={!!confirmingFrom}
      onOpenChange={(next) => !next && setConfirmingFrom(null)}
      isPending={updateStatusRequisition.isPending}
      onConfirm={async () => {
        const target = NEXT_REQUISITION_STATUS[confirmingFrom ?? ""];
        if (!target || !selectedCompany || !id) return;

        await updateStatusRequisition.mutateAsync({
          id,
          data: {
            status: target,
            updated_by: `${fullName(user)}`,
          },
          company: selectedCompany.slug,
        });

        onSuccess();
      }}
    />
  );

  if (!isClickable) {
    return (
      <>
        {badge}
        {dialog}
      </>
    );
  }

  return (
    <>
      <TooltipProvider delayDuration={120}>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex">{badge}</span>
          </TooltipTrigger>
          <TooltipContent>
            {ADVANCE_REQUISITION_TOOLTIP[status ?? ""]}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {dialog}
    </>
  );
}

// ── Página ────────────────────────────────────────────────────────────
const RequisitionPage = () => {
  const timeZone = useCompanyTimezone();
  const [openImage, setOpenImage] = useState<string | null>(null);
  const { selectedCompany } = useCompanyStore();
  const { order_number } = useParams<{ order_number: string }>();

  const { data, isLoading, isPending, isError, refetch } =
    useGetRequisitionByOrderNumber({
      company: selectedCompany?.slug,
      order_number,
    });
  const batches = data?.batch ?? [];
  const generalArticles = data?.general_articles ?? [];

  const isOutOfScope = !!data && data.type === "AERONAUTICAL";

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenImage(null);
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const aircraftList = useMemo(() => {
    if (!data) return [];

    const reqAircraft = data.aircraft?.acronym ? [data.aircraft.acronym] : [];

    const articleAircraft = (data.batch ?? []).flatMap((b: any) =>
      (b.batch_articles ?? [])
        .map((a: any) => {
          if (typeof a.aircraft === "string") return a.aircraft;
          if (a.aircraft?.acronym) return a.aircraft.acronym;
          return null;
        })
        .filter(Boolean),
    );

    // prioridad: requisición + artículos
    const merged = [...reqAircraft, ...articleAircraft];

    // dedupe
    return Array.from(new Set(merged));
  }, [data]);

  if (!selectedCompany?.slug || isLoading || (isPending && !isError))
    return <LoadingPage />;

  if (isError || !data)
    return (
      <DetailLoadError
        title="Solicitud de Compra General"
        subject="La solicitud de compra"
        label={order_number}
        onRetry={() => refetch()}
      />
    );

  if (isOutOfScope) return <RequisitionOutOfScope />;

  return (
    <ContentLayout title="Requisición General">
      <div className="flex flex-col gap-4 sm:gap-6">
        {/* ── Breadcrumb ──────────────────────────────────────────────── */}
        <PageHeader currentLabel={order_number} />

        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-2 border-b border-border/60 pb-3 sm:pb-4">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 sm:gap-4">
            {/* Title block */}
            <div className="flex flex-col min-w-0 w-full">
              <div className="flex items-end gap-3 sm:gap-4 flex-wrap max-sm:justify-center max-sm:gap-y-2">
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight min-w-0 wrap-break-word max-sm:w-full max-sm:text-center">
                  {order_number}
                </h1>

                <div className="flex flex-col items-center justify-start gap-1 min-w-17.5 sm:min-w-20">
                  <span className="text-xs leading-none text-muted-foreground select-none">
                    Estado
                  </span>

                  <StatusBadge
                    status={data?.status}
                    id={data?.id}
                    onSuccess={refetch}
                  />
                </div>

                <div className="flex flex-col items-center justify-start gap-1 min-w-17.5 sm:min-w-20">
                  <span className="text-xs leading-none text-muted-foreground select-none">
                    Prioridad
                  </span>

                  <div className={priorityPageBadgeCls(data?.priority)}>
                    {priorityLabel(data?.priority)}
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-sm:text-center">
                Solicitud de Compra General de{" "}
                {requisitionTypeLabel(data?.type)}
              </p>

              {/* ACTIONS SOLO MOBILE (debajo del título) */}
              {data && (
                <div className="flex md:hidden justify-center mt-3">
                  <RequisitionActions req={data} onSuccessUpdate={refetch} />
                </div>
              )}
            </div>

            {/* ACTIONS DESKTOP */}
            {data && (
              <div className="hidden md:flex items-center gap-1.5 shrink-0">
                <RequisitionActions req={data} onSuccessUpdate={refetch} />
              </div>
            )}
          </div>
        </div>

        {data && <PriorityChangeNotice requisition={data} variant="section" />}

        <RequisitionOverview
          requisitionId={data?.id}
          items={[
            {
              label: "Creado por",
              value: data?.created_by ? fullName(data.created_by) : "Sistema",
              icon: UserCheck,
            },
            {
              label: "Solicitado por",
              value: data?.requested_by,
              icon: UserPlus,
            },
            {
              label: "Fecha de solicitud",
              value: formatSolicitudDate(data?.submission_date, timeZone),
              icon: CalendarDays,
            },
            ...(aircraftList.length > 0
              ? [
                  {
                    label: aircraftList.length > 1 ? "Aeronaves" : "Aeronave",
                    value: aircraftList.join(", "),
                    icon: Plane,
                  },
                ]
              : []),
            ...(data?.department
              ? [
                  {
                    label: "Departamento",
                    value: data.department.name,
                    icon: Building2,
                  },
                ]
              : []),
            ...(data?.third_party
              ? [
                  {
                    label: "Tercero",
                    value: data.third_party.name,
                    icon: Handshake,
                  },
                ]
              : []),
          ]}
        />

        {/* ── CONTEXTO DE LA REQUISICIÓN ───────────────────────────── */}
        <div className="w-full space-y-4 sm:space-y-6">
          {/* GRID PRINCIPAL */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* JUSTIFICACIÓN */}
            <InfoSection
              title="Justificación de la solicitud"
              icon={FileText}
              content={data?.justification}
              emptyMessage="Sin justificación"
            />

            {/* OBSERVACIÓN */}
            <InfoSection
              title="Observación"
              icon={MessageSquare}
              content={data?.observation}
              emptyMessage="Sin observaciones"
              action={
                data && (
                  <RequisitionObservationsTrigger
                    requisitionId={data.id}
                    orderNumber={data.order_number}
                    currentStatus={data.status}
                    count={data.observations_count}
                    mode="manage"
                  />
                )
              }
            />
          </div>

          {/* ── IMAGEN ADJUNTA ───────────────────────────── */}
          {data?.image && (
            <ImageAttachment image={data.image} onImageClick={setOpenImage} />
          )}
        </div>

        {/* ── ARTÍCULOS ───────────────────────────────────────── */}
        <div className="space-y-3 sm:space-y-4">
          {/* HEADER ÚNICO */}
          <div className="flex items-end justify-between border-b border-border/60 pb-2 select-none">
            <div className="flex flex-col">
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground/90">
                Artículos solicitados
              </h2>
            </div>

            <div className="flex items-center gap-2 rounded-md border border-border/50 bg-muted/30 px-2.5 py-1 select-none">
              <span className="text-xs text-muted-foreground">Total</span>

              <span className="text-sm font-semibold tabular-nums">
                {generalArticles?.length ?? 0}
              </span>
            </div>
          </div>

          {/* ===================== GENERAL ARTICLES ===================== */}
          {generalArticles?.length > 0 &&
            (() => {
              const byId = new Map<number, any>();
              const substitutedIds = new Set<number>();

              for (const item of generalArticles) {
                if (item.id) byId.set(Number(item.id), item);
                if (item.replaced_article_requisition_id) {
                  substitutedIds.add(
                    Number(item.replaced_article_requisition_id),
                  );
                }
              }

              return (
                <div className="w-full space-y-2.5 md:px-6 lg:px-8">
                  {generalArticles
                    .filter(
                      (article: any) =>
                        !article.id || !substitutedIds.has(Number(article.id)),
                    )
                    .map((article: any, idx: number) => {
                      const replaced = article.replaced_article_requisition_id
                        ? byId.get(
                            Number(article.replaced_article_requisition_id),
                          )
                        : undefined;

                      const card = (
                        <GeneralArticleCard
                          key={article.id ?? idx}
                          article={article}
                          onImageClick={setOpenImage}
                          requisitionStatus={data?.status}
                          requisitionId={data?.id}
                          replacedLabel={replaced?.description ?? null}
                        />
                      );

                      if (replaced) {
                        return (
                          <SubstitutionFlowItem
                            key={`sub-${article.id ?? idx}`}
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

        {/* ── Image Modal ───────────────────────────────────────── */}
        <ImageViewer openImage={openImage} onClose={() => setOpenImage(null)} />
      </div>
    </ContentLayout>
  );
};

export default RequisitionPage;
