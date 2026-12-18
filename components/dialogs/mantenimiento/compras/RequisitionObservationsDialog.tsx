"use client";

import { useMemo, useState } from "react";
import {
  History,
  MessageSquarePlus,
  MessageSquareText,
  Send,
} from "lucide-react";

import { useCreateRequisitionObservation } from "@/actions/mantenimiento/compras/requisiciones/observations";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { textareaClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { PanelSection } from "@/components/forms/PanelSection";
import { DialogButton } from "@/components/misc/DialogButton";
import { EmptyState } from "@/components/misc/EmptyState";
import LinkifiedText from "@/components/misc/LinkifiedText";
import { TagBadge, type TagTone } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import {
  useGetRequisitionObservations,
  type RequisitionObservationEntry,
} from "@/hooks/mantenimiento/compras/useGetRequisitionObservations";
import {
  formatInstant,
  instantToCalendarDay,
  relativeDayLabel,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";

const STATUS_META: Record<string, { label: string; tone: TagTone }> = {
  CREATED: { label: "Creada", tone: "slate" },
  RECEIVED: { label: "Recibida", tone: "sky" },
  IN_PROGRESS: { label: "En proceso", tone: "amber" },
  QUOTED: { label: "Cotizada", tone: "blue" },
  APPROVED: { label: "Aprobada", tone: "emerald" },
  REJECTED: { label: "No aprobada", tone: "rose" },
};

const statusMeta = (status?: string | null): { label: string; tone: TagTone } =>
  STATUS_META[(status ?? "").toUpperCase()] ?? {
    label: status || "Sin estado",
    tone: "slate",
  };

const initialsOf = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requisitionId?: number;
  orderNumber: string;
  currentStatus?: string | null;
  sourceCompany?: string | null;
  /** `manage`: Compras puede agregar nuevas observaciones; `readonly`: solo historial. */
  mode?: "manage" | "readonly";
}

/**
 * Diálogo de trazabilidad de observaciones de una solicitud de compra.
 *
 * Sigue la Guía Maestra (§6 y §7):
 * - `FormDialogContent` con `fullScreenOnMobile`
 * - En `readonly`: `lockOutside={false}` y sin pie redundante de solo «Cerrar»
 * - En `manage`: formulario inmutable arriba + pie con `DialogButton`
 * - Línea de tiempo agrupada por día (`relativeDayLabel` + `useCompanyTimezone`)
 */
export function RequisitionObservationsDialog({
  open,
  onOpenChange,
  requisitionId,
  orderNumber,
  currentStatus,
  sourceCompany,
  mode = "readonly",
}: Props) {
  const { selectedCompany } = useCompanyStore();
  const timeZone = useCompanyTimezone();
  const [text, setText] = useState("");
  const { createObservation } = useCreateRequisitionObservation();

  const { data, isLoading, isError, refetch } = useGetRequisitionObservations({
    company: selectedCompany?.slug,
    requisitionId,
    orderNumber,
    sourceCompany,
    enabled: open,
  });

  const canWrite = mode === "manage" && !sourceCompany && !!requisitionId;
  const effectiveStatus = data?.current_status ?? currentStatus ?? null;
  const effectiveStatusInfo = statusMeta(effectiveStatus);

  const groupedByDay = useMemo(() => {
    const groups: {
      dayKey: string;
      dayLabel: string;
      items: RequisitionObservationEntry[];
    }[] = [];
    const byKey = new Map<string, RequisitionObservationEntry[]>();

    for (const item of data?.data ?? []) {
      const dayKey = item.created_at
        ? instantToCalendarDay(item.created_at, timeZone) || "sin-fecha"
        : "sin-fecha";
      const existing = byKey.get(dayKey);
      if (existing) {
        existing.push(item);
      } else {
        const list = [item];
        byKey.set(dayKey, list);
        groups.push({
          dayKey,
          dayLabel:
            dayKey === "sin-fecha"
              ? "Sin fecha"
              : relativeDayLabel(dayKey, timeZone),
          items: list,
        });
      }
    }

    return groups;
  }, [data?.data, timeZone]);

  const trimmed = text.trim();
  const canSubmit =
    canWrite && trimmed.length >= 3 && !createObservation.isPending;

  const handleOpenChange = (next: boolean) => {
    if (!next && createObservation.isPending) return;
    if (!next) setText("");
    onOpenChange(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !selectedCompany?.slug || !requisitionId) return;

    await createObservation.mutateAsync({
      company: selectedCompany.slug,
      requisitionId,
      observation: trimmed,
    });
    setText("");
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <FormDialogContent
        className="sm:max-w-2xl"
        icon={canWrite ? MessageSquarePlus : History}
        title="Observaciones"
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>
              Solicitud{" "}
              <span className="font-mono font-semibold">{orderNumber}</span>
            </span>
            {effectiveStatus && (
              <TagBadge tone={effectiveStatusInfo.tone}>
                {effectiveStatusInfo.label}
              </TagBadge>
            )}
          </span>
        }
        lockOutside={canWrite}
        footer={
          canWrite ? (
            <>
              <DialogButton
                tone="cancel"
                disabled={createObservation.isPending}
                onClick={() => handleOpenChange(false)}
              >
                Cancelar
              </DialogButton>
              <DialogButton
                type="submit"
                form="requisition-observation-form"
                disabled={!canSubmit}
                busy={createObservation.isPending}
                icon={<Send />}
                className="min-w-35"
              >
                Registrar observación
              </DialogButton>
            </>
          ) : undefined
        }
      >
        <div className="space-y-5">
          {canWrite && (
            <form id="requisition-observation-form" onSubmit={handleSubmit}>
              <PanelSection
                icon={MessageSquareText}
                title="Nueva observación"
                hint="Se registrará de forma permanente con el estado vigente de la solicitud."
                compact
                action={
                  effectiveStatus ? (
                    <TagBadge tone={effectiveStatusInfo.tone}>
                      Estado: {effectiveStatusInfo.label}
                    </TagBadge>
                  ) : undefined
                }
              >
                <div className="space-y-2">
                  <Textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    disabled={createObservation.isPending}
                    maxLength={2000}
                    rows={3}
                    placeholder="Escriba la observación de la solicitud (mínimo 3 caracteres)..."
                    className={textareaClass}
                  />
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>
                      Las observaciones no se pueden editar ni eliminar una vez
                      registradas.
                    </span>
                    <span className="tabular-nums">{trimmed.length}/2000</span>
                  </div>
                </div>
              </PanelSection>
            </form>
          )}

          <div className="space-y-4">
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            ) : isError ? (
              <EmptyState
                icon={MessageSquareText}
                tone="error"
                title="No se pudo cargar el historial"
                description="Ocurrió un error al consultar las observaciones de esta solicitud."
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => refetch()}
                  >
                    Reintentar
                  </Button>
                }
              />
            ) : groupedByDay.length === 0 ? (
              <EmptyState
                icon={MessageSquareText}
                title="Sin observaciones registradas"
                description={
                  canWrite
                    ? "Todavía no hay notas de seguimiento. Registre la primera observación arriba."
                    : "Compras aún no ha registrado observaciones en esta solicitud."
                }
              />
            ) : (
              <div className="space-y-5">
                {groupedByDay.map((group) => (
                  <div key={group.dayKey} className="space-y-2.5">
                    <div className="flex items-center gap-2.5 select-none">
                      <span className="text-xs font-semibold text-muted-foreground">
                        {group.dayLabel}
                      </span>
                      <span className="text-[11px] text-muted-foreground/70 tabular-nums">
                        · {group.items.length}
                      </span>
                      <div className="h-px flex-1 bg-border/60" />
                    </div>

                    <ol className="relative space-y-3 pl-5 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-border/60">
                      {group.items.map((item, idx) => {
                        const meta = statusMeta(item.status);
                        const isLatest = group === groupedByDay[0] && idx === 0;

                        return (
                          <li
                            key={item.id || `${group.dayKey}-${idx}`}
                            className="relative"
                          >
                            <span
                              className={cn(
                                "absolute -left-5 top-1 flex size-6 items-center justify-center rounded-full border text-[10px] font-semibold select-none",
                                isLatest
                                  ? "border-primary/40 bg-primary/10 text-primary"
                                  : "border-border bg-background text-muted-foreground",
                              )}
                            >
                              {initialsOf(item.registered_by)}
                            </span>

                            <div className="ml-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700/60 dark:bg-slate-900/60">
                              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                    {item.registered_by}
                                  </span>
                                  <TagBadge tone={meta.tone}>
                                    {meta.label}
                                  </TagBadge>
                                  {isLatest && (
                                    <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                                      Más reciente
                                    </span>
                                  )}
                                </div>

                                {item.created_at && (
                                  <span className="text-[11px] text-muted-foreground tabular-nums">
                                    {formatInstant(
                                      item.created_at,
                                      timeZone,
                                      "short",
                                    )}
                                  </span>
                                )}
                              </div>

                              <p className="text-sm leading-relaxed text-foreground/85 whitespace-pre-wrap wrap-anywhere">
                                <LinkifiedText text={item.observation} />
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </FormDialogContent>
    </Dialog>
  );
}
