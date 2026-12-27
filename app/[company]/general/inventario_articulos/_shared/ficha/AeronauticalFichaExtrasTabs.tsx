"use client";

import { Eye, History, Receipt, ShieldAlert } from "lucide-react";

import { PanelSection } from "@/components/forms/PanelSection";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCalendarDate, formatInstant } from "@/lib/date";
import { isImageDocument } from "@/lib/warehouse/documents";
import { statusDisplay } from "@/lib/warehouse/statuses";
import type { AeronauticalArticleFicha } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";
import type { SecureDocumentRequest } from "./AeronauticalFichaDocsTab";

const QUARANTINE_STATUS_META: Record<
  string,
  { label: string; tone: "rose" | "amber" | "emerald" }
> = {
  OPEN: { label: "En cuarentena", tone: "rose" },
  PENDING_REINSPECTION: { label: "Pendiente de reinspección", tone: "amber" },
  RESOLVED: { label: "Resuelta", tone: "emerald" },
};

export function AeronauticalFichaInvoicesTab({
  data,
  onOpenSecureDocument,
}: {
  data: AeronauticalArticleFicha;
  onOpenSecureDocument: (req: SecureDocumentRequest) => void;
}) {
  if (!data.purchase_order_id) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-700/60 dark:bg-slate-900/60">
        <EmptyState
          icon={Receipt}
          title="Sin orden de compra asociada"
          description="Este artículo no nació a partir de una orden de compra del sistema."
        />
      </div>
    );
  }

  const invoices = data.purchase_order_invoices ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Orden de compra:</span>
          <TagBadge tone="blue" className="tabular-nums">
            {data.purchase_order_number || "Sin número"}
          </TagBadge>
        </div>
        {data.requisition_order_number && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Requisición:</span>
            <TagBadge tone="slate" className="tabular-nums">
              {data.requisition_order_number}
            </TagBadge>
          </div>
        )}
      </div>

      {invoices.length > 0 ? (
        <PanelSection
          icon={Receipt}
          title="Facturas adjuntas"
          hint="Solo consulta en visor seguro"
          flush
        >
          <ul className="divide-y divide-border/60 text-sm">
            {invoices.map((inv, idx) => (
              <li
                key={inv.id ?? idx}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                  <span className="font-medium tabular-nums">
                    {inv.invoice_number
                      ? `Invoice: ${inv.invoice_number}`
                      : `Factura #${idx + 1}`}
                  </span>
                </div>
                {inv.file_path && (
                  <ActionTriggerButton
                    type="button"
                    size="sm"
                    className="h-8 px-3 text-xs"
                    onClick={() =>
                      onOpenSecureDocument({
                        signature: `po-invoice-${inv.id ?? idx}-${inv.file_path}`,
                        title: inv.invoice_number
                          ? `Invoice: ${inv.invoice_number}`
                          : `Factura #${idx + 1}`,
                        isImage: isImageDocument(inv.file_path),
                        privateFilePath: inv.file_path ?? undefined,
                      })
                    }
                  >
                    <Eye className="size-3.5" />
                    <span>Ver factura</span>
                  </ActionTriggerButton>
                )}
              </li>
            ))}
          </ul>
        </PanelSection>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-700/60 dark:bg-slate-900/60">
          <EmptyState
            icon={Receipt}
            title="Sin facturas adjuntas"
            description="La orden de compra asociada no tiene facturas cargadas."
          />
        </div>
      )}
    </div>
  );
}

export function AeronauticalFichaQuarantineTab({
  data,
}: {
  data: AeronauticalArticleFicha;
}) {
  const history = data.quarantine_history ?? [];

  if (history.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-700/60 dark:bg-slate-900/60">
        <EmptyState
          icon={ShieldAlert}
          title="Sin ingresos a cuarentena"
          description="Este artículo no registra ingresos a cuarentena ni reinspecciones."
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {history.map((q) => {
        const statusMeta = QUARANTINE_STATUS_META[q.status] ?? {
          label: q.status,
          tone: "amber" as const,
        };
        return (
          <div
            key={q.id}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-700/60 dark:bg-slate-900/60"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <TagBadge tone={statusMeta.tone}>{statusMeta.label}</TagBadge>
                {q.days_in_quarantine !== null && (
                  <TagBadge tone="slate" className="tabular-nums">
                    {q.days_in_quarantine}{" "}
                    {q.days_in_quarantine === 1 ? "día" : "días"}
                  </TagBadge>
                )}
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                {q.quarantine_entry_date
                  ? formatCalendarDate(q.quarantine_entry_date)
                  : "—"}
                {q.quarantine_exit_date
                  ? ` → ${formatCalendarDate(q.quarantine_exit_date)}`
                  : ""}
              </span>
            </div>

            {q.reason && (
              <p className="text-slate-700 dark:text-slate-200">
                <span className="font-medium text-muted-foreground">
                  Motivo de ingreso:{" "}
                </span>
                {q.reason}
              </p>
            )}

            {(q.inspector || q.resolved_by || q.disposition) && (
              <div className="grid grid-cols-1 gap-2 rounded-lg bg-muted/30 px-3 py-2 text-xs sm:grid-cols-3">
                {q.inspector && (
                  <div>
                    <span className="text-muted-foreground">Inspector: </span>
                    <span className="font-medium text-foreground">
                      {q.inspector}
                    </span>
                  </div>
                )}
                {q.resolved_by && (
                  <div>
                    <span className="text-muted-foreground">Resuelto por: </span>
                    <span className="font-medium text-foreground">
                      {q.resolved_by}
                    </span>
                  </div>
                )}
                {q.disposition && (
                  <div>
                    <span className="text-muted-foreground">Disposición: </span>
                    <span className="font-medium text-foreground">
                      {q.disposition}
                    </span>
                  </div>
                )}
              </div>
            )}

            {q.resolution_notes && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                <span className="font-medium text-muted-foreground">
                  Nota de salida:{" "}
                </span>
                {q.resolution_notes}
              </p>
            )}

            {q.cycles.length > 0 && (
              <div className="space-y-2 border-t border-border/60 pt-3">
                <p className="text-xs font-semibold text-muted-foreground">
                  Ciclos de reinspección ({q.cycles.length})
                </p>
                <ol className="relative space-y-2.5 border-l border-border/70 pl-4">
                  {q.cycles.map((cycle) => (
                    <li
                      key={cycle.id}
                      className="relative rounded-lg border border-border/60 bg-muted/20 p-2.5 text-xs"
                    >
                      <span
                        aria-hidden
                        className="absolute top-3 -left-5.25 size-2 rounded-full bg-primary"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-foreground tabular-nums">
                          Ciclo #{cycle.cycle_number}
                        </span>
                        {cycle.outcome && (
                          <TagBadge
                            tone={
                              cycle.outcome === "APPROVED" ? "emerald" : "rose"
                            }
                          >
                            {cycle.outcome === "APPROVED"
                              ? "Aprobado"
                              : "Rechazado"}
                          </TagBadge>
                        )}
                      </div>
                      {cycle.reason && (
                        <p className="mt-1 text-slate-700 dark:text-slate-300">
                          Hallazgo: {cycle.reason}
                        </p>
                      )}
                      {cycle.resolution_notes && (
                        <p className="mt-0.5 text-muted-foreground">
                          Corrección: {cycle.resolution_notes}
                          {cycle.resolved_by ? ` (${cycle.resolved_by})` : ""}
                        </p>
                      )}
                      {cycle.outcome_notes && (
                        <p className="mt-0.5 text-muted-foreground">
                          Reinspección: {cycle.outcome_notes}
                          {cycle.outcome_by ? ` (${cycle.outcome_by})` : ""}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function AeronauticalFichaHistoryTab({
  timeline,
  isLoading,
  timezone,
}: {
  timeline: {
    status: string;
    from: string;
    registered_by?: string | null;
    note?: string | null;
  }[];
  isLoading: boolean;
  timezone: string;
}) {
  if (isLoading) {
    return (
      <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-900/60">
        <Skeleton className="h-11 w-full rounded-lg" />
        <Skeleton className="h-11 w-full rounded-lg" />
        <Skeleton className="h-11 w-full rounded-lg" />
      </div>
    );
  }

  if (timeline.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-700/60 dark:bg-slate-900/60">
        <EmptyState
          icon={History}
          title="Sin movimientos registrados"
          description="No hay cambios de estado registrados para este artículo."
        />
      </div>
    );
  }

  return (
    <PanelSection icon={History} title="Línea de tiempo de estados" compact>
      <ol className="relative space-y-3 border-l border-border/70 pl-5">
        {timeline.map((entry, idx) => (
          <li key={`${entry.status}-${idx}`} className="relative">
            <span
              aria-hidden
              className="absolute top-1.5 -left-6.25 size-2.5 rounded-full border-2 border-background bg-primary"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <TagBadge
                tone={
                  entry.status.toUpperCase() === "STORED"
                    ? "emerald"
                    : entry.status.toUpperCase() === "QUARANTINE"
                      ? "rose"
                      : "slate"
                }
              >
                {statusDisplay(entry.status)}
              </TagBadge>
              <span className="text-xs text-muted-foreground tabular-nums">
                {formatInstant(entry.from, timezone)}
              </span>
            </div>
            {(entry.registered_by || entry.note) && (
              <p className="mt-1 text-xs text-muted-foreground">
                {[entry.registered_by, entry.note].filter(Boolean).join(" · ")}
              </p>
            )}
          </li>
        ))}
      </ol>
    </PanelSection>
  );
}
