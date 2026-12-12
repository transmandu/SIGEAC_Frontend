"use client";

import { useMemo, useState } from "react";
import { addDays } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Ban,
  CalendarPlus,
  Check,
  Copy,
  FileText,
  Folder,
  Link2,
  Loader2,
  QrCode,
  Share2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { ShareAppsStrip } from "@/components/library/ShareAppsStrip";
import { ShareLinkResult } from "@/components/library/ShareLinkResult";
import { DateField } from "@/components/misc/DateField";
import { DialogButton } from "@/components/misc/DialogButton";
import { EmptyState } from "@/components/misc/EmptyState";
import {
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { TagBadge, type TagTone } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import {
  companyNow,
  formatInstant,
  parseCalendarDate,
  toCalendarPayload,
} from "@/lib/date";
import libraryService, {
  type DocumentShare,
  type FolderShare,
} from "@/lib/libraryService";
import { notifyError } from "@/lib/notify-error";

interface FolderSharesDialogProps {
  open: boolean;
  onClose: () => void;
  company: string;
  /** Director DIP o administrador: aprueban, rechazan y extienden. */
  canReview: boolean;
}

type KindTab = "documents" | "folders";
type StatusFilter = "active" | "all";

const NO_DOCS: DocumentShare[] = [];
const NO_FOLDERS: FolderShare[] = [];

/** Enlaces externos de documentos y carpetas en un solo diálogo. */
export default function FolderSharesDialog({
  open,
  onClose,
  company,
  canReview,
}: FolderSharesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <FormDialogContent
        icon={Link2}
        title="Enlaces compartidos"
        description={
          canReview
            ? "Enlaces externos de documentos y carpetas de toda la biblioteca."
            : "Los enlaces externos de documentos y carpetas de su gestión."
        }
        lockOutside={false}
        className="sm:max-w-3xl"
        footer={
          <DialogButton tone="secondary" onClick={onClose}>
            Cerrar
          </DialogButton>
        }
      >
        {/* Dentro del diálogo: las consultas solo corren abiertas y el estado se reinicia al cerrar. */}
        <UnifiedSharesView company={company} canReview={canReview} />
      </FormDialogContent>
    </Dialog>
  );
}

function documentStatusOf(share: DocumentShare): {
  label: string;
  tone: TagTone;
} {
  if (share.is_revoked) return { label: "Deshabilitado", tone: "slate" };
  if (share.is_expired) return { label: "Vencido", tone: "slate" };
  if (share.is_scheduled) return { label: "Programado", tone: "blue" };
  return { label: "Activo", tone: "emerald" };
}

function folderStatusOf(share: FolderShare): { label: string; tone: TagTone } {
  if (share.is_expired) return { label: "Vencido", tone: "slate" };
  if (share.status === "pending") return { label: "Pendiente", tone: "amber" };
  if (share.status === "rejected") return { label: "Rechazado", tone: "rose" };
  if (share.is_scheduled) return { label: "Programado", tone: "blue" };
  return share.is_active
    ? { label: "Activo", tone: "emerald" }
    : { label: "Revocado", tone: "slate" };
}

function UnifiedSharesView({
  company,
  canReview,
}: Pick<FolderSharesDialogProps, "company" | "canReview">) {
  const queryClient = useQueryClient();
  const timeZone = useCompanyTimezone();
  const [kindTab, setKindTab] = useState<KindTab>("documents");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [qrPreview, setQrPreview] = useState<{
    url: string;
    title: string;
    kind: "documento" | "carpeta";
  } | null>(null);

  const [extendingKey, setExtendingKey] = useState<string | null>(null);
  const [sharingKey, setSharingKey] = useState<string | null>(null);
  const [extendDate, setExtendDate] = useState("");
  const [rejecting, setRejecting] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const todayIso = toCalendarPayload(companyNow()) ?? "";
  const docQueryKey = ["library-document-shares", company];
  const folderQueryKey = ["library-folder-shares", company];

  const docQuery = useQuery({
    queryKey: docQueryKey,
    queryFn: () => libraryService.getSharedLinks(company),
    staleTime: 0,
  });

  const folderQuery = useQuery({
    queryKey: folderQueryKey,
    queryFn: () => libraryService.getFolderShares(company),
    staleTime: 0,
  });

  const minExtendIsoOf = (expiresAt: string | null) => {
    const currentIso = formatInstant(expiresAt, timeZone, "yyyy-MM-dd", "");
    const base = parseCalendarDate(currentIso) ?? companyNow();
    const nextDay = toCalendarPayload(addDays(base, 1)) ?? todayIso;
    return nextDay > todayIso ? nextDay : todayIso;
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      toast.success("Enlace copiado");
      setTimeout(() => {
        setCopiedUrl((current) => (current === url ? null : current));
      }, 2500);
    } catch (error) {
      notifyError(error, { action: "copiar el enlace" });
    }
  };

  const revokeDocument = useMutation({
    mutationFn: (id: number) => libraryService.revokeSharedLink(company, id),
    onSuccess: () => {
      toast.success("Enlace deshabilitado");
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: docQueryKey }),
        queryClient.invalidateQueries({
          queryKey: ["library-active-shares", company],
        }),
      ]);
    },
    onError: (error) =>
      notifyError(error, { action: "deshabilitar el enlace" }),
  });

  const extendDocument = useMutation({
    mutationFn: (v: { id: number; expires_at: string }) =>
      libraryService.extendSharedLink(company, v.id, v.expires_at),
    onSuccess: () => {
      toast.success("Vigencia del enlace extendida");
      setExtendingKey(null);
      setExtendDate("");
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: docQueryKey }),
        queryClient.invalidateQueries({
          queryKey: ["library-active-shares", company],
        }),
      ]);
    },
    onError: (error) =>
      notifyError(error, { action: "extender la vigencia del enlace" }),
  });

  const reviewFolder = useMutation({
    mutationFn: (v: {
      id: number;
      action: "approve" | "reject" | "revoke";
      rejection_reason?: string;
    }) =>
      libraryService.reviewFolderShare(
        company,
        v.id,
        v.action,
        v.rejection_reason
          ? { rejection_reason: v.rejection_reason }
          : undefined,
      ),
    onSuccess: () => {
      setRejecting(null);
      setRejectReason("");
      return queryClient.invalidateQueries({ queryKey: folderQueryKey });
    },
    onError: (error) => notifyError(error, { action: "actualizar el enlace" }),
  });

  const extendFolder = useMutation({
    mutationFn: (v: { id: number; expires_at: string }) =>
      libraryService.extendFolderShare(company, v.id, v.expires_at),
    onSuccess: () => {
      toast.success("Vigencia del enlace extendida");
      setExtendingKey(null);
      setExtendDate("");
      return queryClient.invalidateQueries({ queryKey: folderQueryKey });
    },
    onError: (error) =>
      notifyError(error, { action: "extender la vigencia del enlace" }),
  });

  const allDocs = docQuery.data ?? NO_DOCS;
  const allFolders = folderQuery.data ?? NO_FOLDERS;

  const activeDocCount = useMemo(
    () => allDocs.filter((s) => s.is_active || s.is_scheduled).length,
    [allDocs],
  );
  const activeFolderCount = useMemo(
    () =>
      allFolders.filter(
        (s) => s.is_active || s.is_scheduled || s.status === "pending",
      ).length,
    [allFolders],
  );

  const visibleDocs = useMemo(
    () =>
      statusFilter === "active"
        ? allDocs.filter((s) => s.is_active || s.is_scheduled)
        : allDocs,
    [allDocs, statusFilter],
  );

  const visibleFolders = useMemo(
    () =>
      statusFilter === "active"
        ? allFolders.filter(
            (s) => s.is_active || s.is_scheduled || s.status === "pending",
          )
        : allFolders,
    [allFolders, statusFilter],
  );

  const activeQuery = kindTab === "documents" ? docQuery : folderQuery;

  if (qrPreview) {
    return (
      <div className="space-y-4">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setQrPreview(null)}
          className="-ml-2 gap-1.5"
        >
          <ArrowLeft className="size-4" /> Volver al listado
        </Button>
        <ShareLinkResult
          url={qrPreview.url}
          title={qrPreview.title}
          kind={qrPreview.kind}
          copied={copiedUrl === qrPreview.url}
          onCopy={copy}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          value={kindTab}
          onValueChange={(value) => {
            setKindTab(value as KindTab);
            setExtendingKey(null);
            setSharingKey(null);
            setExtendDate("");
            setRejecting(null);
            setRejectReason("");
          }}
        >
          <SegmentedTabsList size="sm">
            <SegmentedTabsTrigger value="documents">
              <FileText className="size-3.5" />
              Documentos
              <span className="tabular-nums text-muted-foreground">
                {statusFilter === "active" ? activeDocCount : allDocs.length}
              </span>
            </SegmentedTabsTrigger>
            <SegmentedTabsTrigger value="folders">
              <Folder className="size-3.5" />
              Carpetas
              <span className="tabular-nums text-muted-foreground">
                {statusFilter === "active"
                  ? activeFolderCount
                  : allFolders.length}
              </span>
            </SegmentedTabsTrigger>
          </SegmentedTabsList>
        </SegmentedTabs>

        <SegmentedTabs
          value={statusFilter}
          onValueChange={(value) => setStatusFilter(value as StatusFilter)}
        >
          <SegmentedTabsList size="sm">
            <SegmentedTabsTrigger value="active">Vigentes</SegmentedTabsTrigger>
            <SegmentedTabsTrigger value="all">Todos</SegmentedTabsTrigger>
          </SegmentedTabsList>
        </SegmentedTabs>
      </div>

      {activeQuery.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Cargando...
        </div>
      ) : activeQuery.isError ? (
        <EmptyState
          tone="error"
          icon={Link2}
          title="No se pudieron cargar los enlaces"
          className="py-10"
          action={
            <DialogButton
              tone="secondary"
              onClick={() => activeQuery.refetch()}
            >
              Reintentar
            </DialogButton>
          }
        />
      ) : kindTab === "documents" ? (
        visibleDocs.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={
              statusFilter === "active"
                ? "No hay enlaces vigentes de documentos"
                : "No hay enlaces de documentos"
            }
            description={
              statusFilter === "active" && allDocs.length > 0
                ? "Puedes cambiar a «Todos» para consultar el historial de enlaces vencidos o deshabilitados."
                : undefined
            }
            action={
              statusFilter === "active" && allDocs.length > 0 ? (
                <DialogButton
                  tone="secondary"
                  onClick={() => setStatusFilter("all")}
                >
                  Ver todos ({allDocs.length})
                </DialogButton>
              ) : undefined
            }
            className="py-10"
          />
        ) : (
          <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700/60">
            {visibleDocs.map((share) => {
              const status = documentStatusOf(share);
              const itemKey = `doc-${share.id}`;
              const isExtending = extendingKey === itemKey;
              const isSharing = sharingKey === itemKey;
              const minDate = minExtendIsoOf(share.expires_at);
              const canOperate =
                (share.is_active || share.is_scheduled) && !!share.share_url;

              return (
                <div key={share.id} className="space-y-2.5 px-4 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-700 wrap-anywhere dark:text-slate-200">
                          {share.document_title}
                        </p>
                        <TagBadge tone="blue">{share.version_label}</TagBadge>
                        {share.department_name && (
                          <span className="text-xs text-slate-600 dark:text-slate-400">
                            {share.department_name}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 wrap-anywhere dark:text-slate-400">
                        {share.created_by_name || "Sistema"}
                        {share.shared_with_name
                          ? ` → ${share.shared_with_name}`
                          : ""}{" "}
                        · {formatInstant(share.created_at, timeZone, "date")} ·{" "}
                        {share.read_only ? "solo lectura" : "con descarga"}
                      </p>
                    </div>
                    <TagBadge tone={status.tone}>{status.label}</TagBadge>
                  </div>

                  {share.reason && (
                    <p className="text-[13px] text-slate-700 wrap-anywhere dark:text-slate-300">
                      {share.reason}
                    </p>
                  )}

                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {share.starts_at
                      ? `Desde ${formatInstant(share.starts_at, timeZone, "date")} · `
                      : ""}
                    Vence{" "}
                    {share.expires_at
                      ? formatInstant(share.expires_at, timeZone, "date")
                      : "N/A"}{" "}
                    · {share.access_count}{" "}
                    {share.access_count === 1 ? "acceso" : "accesos"}
                  </p>

                  {canOperate && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-border/50 pt-2.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => copy(share.share_url!)}
                          className="gap-1.5 max-sm:h-10"
                        >
                          {copiedUrl === share.share_url ? (
                            <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Copy className="size-4" />
                          )}
                          {copiedUrl === share.share_url ? "Copiado" : "Copiar"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (isSharing) {
                              setSharingKey(null);
                            } else {
                              setSharingKey(itemKey);
                              setExtendingKey(null);
                              setExtendDate("");
                            }
                          }}
                          className={`gap-1.5 max-sm:h-10 ${isSharing ? "bg-accent text-accent-foreground" : ""}`}
                        >
                          <Share2 className="size-4" /> Compartir
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setQrPreview({
                              url: share.share_url!,
                              title: share.document_title,
                              kind: "documento",
                            })
                          }
                          className="gap-1.5 max-sm:h-10"
                        >
                          <QrCode className="size-4" /> QR
                        </Button>
                        {canReview && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              if (isExtending) {
                                setExtendingKey(null);
                                setExtendDate("");
                              } else {
                                setExtendingKey(itemKey);
                                setSharingKey(null);
                                setExtendDate(minDate);
                              }
                            }}
                            className={`gap-1.5 max-sm:h-10 ${isExtending ? "bg-accent text-accent-foreground" : ""}`}
                          >
                            <CalendarPlus className="size-4" /> Extender
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={revokeDocument.isPending}
                          onClick={() => revokeDocument.mutate(share.id)}
                          className="gap-1.5 text-red-600 hover:text-red-600 max-sm:h-10 dark:text-red-400"
                        >
                          <Ban className="size-4" /> Deshabilitar
                        </Button>
                      </div>

                      {isSharing && (
                        <ShareAppsStrip
                          url={share.share_url!}
                          title={share.document_title}
                          kind="documento"
                        />
                      )}

                      {canReview && isExtending && (
                        <div className="flex flex-wrap items-center justify-center gap-2 border-t border-border/50 pt-2.5">
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                            Extender hasta
                          </span>
                          <DateField
                            value={extendDate}
                            onChange={setExtendDate}
                            min={minDate}
                            clearable={false}
                            aria-label="Nueva fecha de vencimiento"
                            className="w-40"
                          />
                          <Button
                            type="button"
                            size="sm"
                            disabled={
                              !extendDate ||
                              extendDate < minDate ||
                              extendDocument.isPending
                            }
                            onClick={() =>
                              extendDocument.mutate({
                                id: share.id,
                                expires_at: extendDate,
                              })
                            }
                            className="max-sm:h-10"
                          >
                            {extendDocument.isPending
                              ? "Guardando..."
                              : "Guardar"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={extendDocument.isPending}
                            onClick={() => {
                              setExtendingKey(null);
                              setExtendDate("");
                            }}
                            aria-label="Cancelar"
                            className="size-8 max-sm:size-10"
                          >
                            <X className="size-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : visibleFolders.length === 0 ? (
        <EmptyState
          icon={Folder}
          title={
            statusFilter === "active"
              ? "No hay enlaces vigentes de carpetas"
              : "No hay enlaces de carpetas"
          }
          description={
            statusFilter === "active" && allFolders.length > 0
              ? "Puedes cambiar a «Todos» para consultar enlaces vencidos o rechazados."
              : undefined
          }
          action={
            statusFilter === "active" && allFolders.length > 0 ? (
              <DialogButton
                tone="secondary"
                onClick={() => setStatusFilter("all")}
              >
                Ver todos ({allFolders.length})
              </DialogButton>
            ) : undefined
          }
          className="py-10"
        />
      ) : (
        <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700/60">
          {visibleFolders.map((share) => {
            const status = folderStatusOf(share);
            const itemKey = `folder-${share.id}`;
            const isExtending = extendingKey === itemKey;
            const isSharing = sharingKey === itemKey;
            const minDate = minExtendIsoOf(share.expires_at);

            return (
              <div key={share.id} className="space-y-2.5 px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-700 wrap-anywhere dark:text-slate-200">
                      {share.folder_name}
                      {share.department_name && (
                        <span className="ml-2 text-xs font-normal text-slate-600 dark:text-slate-400">
                          {share.department_name}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-600 wrap-anywhere dark:text-slate-400">
                      {share.requested_by_name}
                      {share.shared_with_name
                        ? ` → ${share.shared_with_name}`
                        : ""}{" "}
                      · {formatInstant(share.created_at, timeZone, "date")} ·{" "}
                      {share.read_only ? "solo lectura" : "con descarga"}
                    </p>
                  </div>
                  <TagBadge tone={status.tone}>{status.label}</TagBadge>
                </div>

                <p className="text-[13px] text-slate-700 wrap-anywhere dark:text-slate-300">
                  {share.reason}
                </p>

                {share.status === "rejected" && share.rejection_reason && (
                  <p className="text-[13px] text-red-600 dark:text-red-400">
                    Motivo del rechazo: {share.rejection_reason}
                  </p>
                )}

                {(share.is_active || share.is_scheduled) && share.share_url && (
                  <div className="space-y-2.5 pt-0.5">
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {share.starts_at
                        ? `Desde ${formatInstant(share.starts_at, timeZone, "date")} · `
                        : ""}
                      Vence{" "}
                      {share.expires_at
                        ? formatInstant(share.expires_at, timeZone, "date")
                        : ""}{" "}
                      · {share.access_count}{" "}
                      {share.access_count === 1 ? "acceso" : "accesos"}
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-border/50 pt-2.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => copy(share.share_url!)}
                        className="gap-1.5 max-sm:h-10"
                      >
                        {copiedUrl === share.share_url ? (
                          <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="size-4" />
                        )}
                        {copiedUrl === share.share_url ? "Copiado" : "Copiar"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (isSharing) {
                            setSharingKey(null);
                          } else {
                            setSharingKey(itemKey);
                            setExtendingKey(null);
                            setExtendDate("");
                          }
                        }}
                        className={`gap-1.5 max-sm:h-10 ${isSharing ? "bg-accent text-accent-foreground" : ""}`}
                      >
                        <Share2 className="size-4" /> Compartir
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setQrPreview({
                            url: share.share_url!,
                            title: share.folder_name,
                            kind: "carpeta",
                          })
                        }
                        className="gap-1.5 max-sm:h-10"
                      >
                        <QrCode className="size-4" /> QR
                      </Button>
                      {canReview && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (isExtending) {
                              setExtendingKey(null);
                              setExtendDate("");
                            } else {
                              setExtendingKey(itemKey);
                              setSharingKey(null);
                              setExtendDate(minDate);
                            }
                          }}
                          className={`gap-1.5 max-sm:h-10 ${isExtending ? "bg-accent text-accent-foreground" : ""}`}
                        >
                          <CalendarPlus className="size-4" /> Extender
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={reviewFolder.isPending}
                        onClick={() =>
                          reviewFolder.mutate({
                            id: share.id,
                            action: "revoke",
                          })
                        }
                        className="gap-1.5 text-red-600 hover:text-red-600 max-sm:h-10 dark:text-red-400"
                      >
                        <Ban className="size-4" /> Revocar
                      </Button>
                    </div>

                    {isSharing && (
                      <ShareAppsStrip
                        url={share.share_url!}
                        title={share.folder_name}
                        kind="carpeta"
                      />
                    )}

                    {canReview && isExtending && (
                      <div className="flex flex-wrap items-center justify-center gap-2 border-t border-border/50 pt-2.5">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                          Extender hasta
                        </span>
                        <DateField
                          value={extendDate}
                          onChange={setExtendDate}
                          min={minDate}
                          clearable={false}
                          aria-label="Nueva fecha de vencimiento"
                          className="w-40"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={
                            !extendDate ||
                            extendDate < minDate ||
                            extendFolder.isPending
                          }
                          onClick={() =>
                            extendFolder.mutate({
                              id: share.id,
                              expires_at: extendDate,
                            })
                          }
                          className="max-sm:h-10"
                        >
                          {extendFolder.isPending ? "Guardando..." : "Guardar"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={extendFolder.isPending}
                          onClick={() => {
                            setExtendingKey(null);
                            setExtendDate("");
                          }}
                          aria-label="Cancelar"
                          className="size-8 max-sm:size-10"
                        >
                          <X className="size-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {canReview && share.status === "pending" && (
                  <div className="pt-1">
                    {rejecting === share.id ? (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Input
                          value={rejectReason}
                          onChange={(event) =>
                            setRejectReason(event.target.value)
                          }
                          placeholder="Motivo del rechazo (mínimo 5 caracteres)"
                          aria-label="Motivo del rechazo"
                          className={`${fieldClass} min-w-48 flex-1`}
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={
                            rejectReason.trim().length < 5 ||
                            reviewFolder.isPending
                          }
                          onClick={() =>
                            reviewFolder.mutate({
                              id: share.id,
                              action: "reject",
                              rejection_reason: rejectReason.trim(),
                            })
                          }
                          className="max-sm:h-10"
                        >
                          Rechazar
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setRejecting(null)}
                          aria-label="Cancelar"
                          className="size-8 max-sm:size-10"
                        >
                          <X className="size-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex justify-center gap-2 border-t border-border/50 pt-2.5">
                        <Button
                          type="button"
                          size="sm"
                          disabled={reviewFolder.isPending}
                          onClick={() =>
                            reviewFolder.mutate({
                              id: share.id,
                              action: "approve",
                            })
                          }
                          className="max-sm:h-10"
                        >
                          <Check className="size-3.5" /> Aprobar
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setRejecting(share.id)}
                          className="text-red-600 hover:text-red-600 max-sm:h-10 dark:text-red-400"
                        >
                          Rechazar
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
