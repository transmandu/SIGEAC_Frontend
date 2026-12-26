"use client";

import { useState } from "react";
import { BookOpen, ExternalLink, History, Wrench } from "lucide-react";

import { PanelSection } from "@/components/forms/PanelSection";
import { DialogButton } from "@/components/misc/DialogButton";
import { TagBadge } from "@/components/misc/TagBadge";
import { formatCalendarDate } from "@/lib/date";
import { STATUS_LABELS } from "@/lib/maintenanceCatalogLabels";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { CatalogManual } from "@/types/maintenanceCatalog";
import {
  DetailRow,
  DetailsShell,
  Meta,
  type DialogProps,
} from "./DetailPrimitives";
import { openManualFile } from "./open-manual-file";

const supportLabel = (manual: CatalogManual) =>
  manual.is_physical
    ? "Solo físico"
    : manual.file_url
      ? "Digital"
      : "Sin archivo";

export function ManualDetailsDialog({
  open,
  onOpenChange,
  manual,
  onSelectManual,
  onEdit,
}: DialogProps & {
  manual: CatalogManual;
  /** Salta a otra revisión del mismo manual y cierra el detalle. */
  onSelectManual: (id: number) => void;
  onEdit?: () => void;
}) {
  const company = useCompanyStore((s) => s.selectedCompany?.slug);
  const [openingFile, setOpeningFile] = useState(false);
  const previous = manual.previous_revisions ?? [];

  const jump = (id: number) => {
    onOpenChange(false);
    onSelectManual(id);
  };

  const handleOpenFile = async () => {
    if (!company || !manual.file_url || openingFile) return;
    setOpeningFile(true);
    try {
      await openManualFile(company, manual.id);
    } finally {
      setOpeningFile(false);
    }
  };

  const hasAudit = Boolean(manual.registered_by || manual.updated_by);

  return (
    <DetailsShell
      open={open}
      onOpenChange={onOpenChange}
      icon={BookOpen}
      description="Manual de mantenimiento"
      title={manual.name}
      badges={
        <>
          <TagBadge tone={manual.status === "ACTIVE" ? "emerald" : "slate"}>
            {STATUS_LABELS[manual.status]}
          </TagBadge>
          <TagBadge
            tone={
              manual.is_physical ? "amber" : manual.file_url ? "sky" : "slate"
            }
          >
            {supportLabel(manual)}
          </TagBadge>
        </>
      }
      audit={
        hasAudit ? (
          <>
            <Meta label="Registrado por" value={manual.registered_by} />
            <Meta label="Actualizado por" value={manual.updated_by} />
          </>
        ) : undefined
      }
      secondaryAction={
        manual.file_url && company ? (
          <DialogButton
            tone={onEdit ? "secondary" : "primary"}
            icon={<ExternalLink className="size-4" />}
            className={onEdit ? undefined : "min-w-35"}
            busy={openingFile}
            onClick={handleOpenFile}
          >
            Ver archivo
          </DialogButton>
        ) : undefined
      }
      editLabel="Editar manual"
      onEdit={onEdit}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <PanelSection compact icon={BookOpen} title="Identificación">
          <dl className="divide-y divide-border/60">
            <DetailRow label="Código" value={manual.manual_code || null} />
            <DetailRow label="Revisión" value={manual.revision || null} />
          </dl>
        </PanelSection>

        <PanelSection compact icon={Wrench} title="Vigencia y contenido">
          <dl className="divide-y divide-border/60">
            <DetailRow
              label="Vigente desde"
              value={
                manual.effective_date
                  ? formatCalendarDate(manual.effective_date)
                  : null
              }
            />
            <DetailRow
              label="Servicios"
              value={manual.services?.length ?? manual.services_count ?? 0}
              tabular
            />
          </dl>
        </PanelSection>
      </div>

      {manual.description && (
        <PanelSection compact icon={BookOpen} title="Descripción">
          <p className="wrap-anywhere text-sm leading-relaxed">
            {manual.description}
          </p>
        </PanelSection>
      )}

      {manual.superseded_by && (
        <button
          type="button"
          onClick={() => jump(manual.superseded_by!.id)}
          className="flex w-full items-center gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-left text-sm transition-colors hover:bg-amber-500/15"
        >
          <History className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="min-w-0 flex-1">
            Este manual fue superado por{" "}
            <span className="font-semibold">
              {manual.superseded_by.revision || manual.superseded_by.name}
            </span>
          </span>
          <span className="shrink-0 text-xs font-medium text-primary">
            Abrir
          </span>
        </button>
      )}

      {previous.length > 0 && (
        <PanelSection
          compact
          icon={History}
          title="Historial de revisiones"
          action={
            <TagBadge tone="slate" className="tabular-nums">
              {previous.length}
            </TagBadge>
          }
        >
          <ol className="ml-1.5 space-y-2 border-l border-border/70 pl-5">
            {previous.map((prev) => (
              <li key={prev.id} className="relative">
                <span className="absolute -left-[1.6rem] top-4 size-2.5 rounded-full border-2 border-primary bg-background" />
                <button
                  type="button"
                  onClick={() => jump(prev.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left text-sm transition-colors hover:border-primary/40 hover:bg-muted/30 dark:border-slate-700/60 dark:bg-slate-900/60"
                >
                  <span className="min-w-0 truncate font-medium">
                    {prev.revision || prev.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {prev.effective_date
                      ? formatCalendarDate(prev.effective_date)
                      : "Sin fecha de vigencia"}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </PanelSection>
      )}
    </DetailsShell>
  );
}
