"use client";

import { useState } from "react";
import { Check, FileDown } from "lucide-react";
import { toast } from "sonner";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { DialogButton } from "@/components/misc/DialogButton";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { useDownloadRequisitionsByStatusPdf } from "@/hooks/mantenimiento/compras/useDownloadRequisitionsByStatusPdf";
import { companyNow, toCalendarPayload } from "@/lib/date";
import { notifyError } from "@/lib/notify-error";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";

/**
 * Estados ofrecidos. Se omiten Aprobada y No aprobada a propósito: son
 * solicitudes cerradas y el reporte sigue lo que todavía está en curso.
 * Debe coincidir con REPORTABLE_STATUSES del backend.
 */
const STATUS_OPTIONS = [
  {
    value: "CREATED",
    label: "Creada",
    description: "Registrada, aún sin pasar por compras.",
    pill: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  },
  {
    value: "RECEIVED",
    label: "Recibida",
    description: "Compras ya la tomó para gestionarla.",
    pill: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  },
  {
    value: "IN_PROGRESS",
    label: "En proceso",
    description: "En gestión de cotización.",
    pill: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-300",
  },
  {
    value: "QUOTED",
    label: "Cotizada",
    description: "Con cotización cargada, a la espera de aprobación.",
    pill: "bg-amber-600/15 text-amber-800 dark:text-amber-300",
  },
] as const;

const ALL_STATUSES = STATUS_OPTIONS.map((option) => option.value);

/**
 * Descarga el reporte "Solicitudes de Compra por Estado": se eligen los estados
 * a incluir y el PDF lista cada solicitud en una línea con sus artículos, cada
 * uno con su etapa en el ciclo de compra (si ya se pagó y si ya se recibió).
 */
export function DownloadRequisitionsByStatusDialog() {
  const { selectedCompany, selectedStation } = useCompanyStore();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>(() => [...ALL_STATUSES]);

  const { mutateAsync: downloadPdf, isPending } =
    useDownloadRequisitionsByStatusPdf();

  const toggleStatus = (value: string) => {
    setSelected((current) =>
      current.includes(value)
        ? current.filter((status) => status !== value)
        : [...current, value],
    );
  };

  const allSelected = selected.length === STATUS_OPTIONS.length;

  const handleDownload = async () => {
    if (!selectedCompany?.slug || selected.length === 0) return;

    if (!selectedStation) {
      toast.error("Seleccione una estación para generar el reporte.");
      return;
    }

    try {
      const blob = await downloadPdf({
        company: selectedCompany.slug,
        locationId: selectedStation,
        statuses: selected,
      });

      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = `solicitudes-por-estado-${(toCalendarPayload(companyNow()) ?? "").replace(/-/g, "")}.pdf`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 100);

      toast.success("Reporte de solicitudes generado");
      setOpen(false);
    } catch (error) {
      notifyError(error, {
        action: "generar el reporte de solicitudes por estado",
      });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setSelected([...ALL_STATUSES]);
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <ActionTriggerButton className="px-3 max-sm:w-full">
          <FileDown className="mr-1.5 size-4" />
          Descargar por estado
        </ActionTriggerButton>
      </DialogTrigger>

      <FormDialogContent
        className="sm:max-w-120"
        icon={FileDown}
        title="Descargar solicitudes por estado"
        description="Seleccione los estados a incluir. El reporte lista los artículos de cada solicitud con su ciclo de compra."
        footer={
          <>
            <DialogButton tone="cancel" onClick={() => setOpen(false)}>
              Cancelar
            </DialogButton>

            <DialogButton
              onClick={handleDownload}
              disabled={selected.length === 0}
              busy={isPending}
              icon={<FileDown />}
              className="min-w-35"
            >
              {isPending ? "Generando…" : "Descargar PDF"}
            </DialogButton>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {selected.length === 0
                ? "Ningún estado seleccionado"
                : `${selected.length} de ${STATUS_OPTIONS.length} seleccionados`}
            </span>

            <button
              type="button"
              onClick={() => setSelected(allSelected ? [] : [...ALL_STATUSES])}
              className="-my-2 py-2 text-[13px] font-medium text-primary hover:underline max-sm:-my-3 max-sm:py-3"
            >
              {allSelected ? "Limpiar" : "Seleccionar todos"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 px-1 sm:grid-cols-2">
            {STATUS_OPTIONS.map((option) => {
              const isSelected = selected.includes(option.value);

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => toggleStatus(option.value)}
                  aria-pressed={isSelected}
                  className={cn(
                    "group relative flex flex-col gap-1.5 rounded-xl p-3 text-left",
                    "ring-1 ring-inset transition-colors duration-200",
                    isSelected
                      ? "bg-primary/8 ring-primary/30"
                      : "bg-muted/30 ring-border/70 hover:bg-muted/60 hover:ring-border",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "select-none whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium",
                        option.pill,
                      )}
                    >
                      {option.label}
                    </span>

                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-full transition-colors",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-background ring-1 ring-inset ring-muted-foreground/35",
                      )}
                    >
                      {isSelected && <Check className="size-2.5" />}
                    </span>
                  </span>

                  <span className="text-[13px] leading-snug text-muted-foreground">
                    {option.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </FormDialogContent>
    </Dialog>
  );
}
