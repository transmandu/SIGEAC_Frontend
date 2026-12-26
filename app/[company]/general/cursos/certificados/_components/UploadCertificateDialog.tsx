"use client";

import { ArrowLeft, ChevronRight, FileCheck2, UploadCloud } from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { BulkCreateCertificateForm } from "@/components/forms/general/BulkCreateCertificateForm";
import { CreateCertificateForm } from "@/components/forms/general/CreateCertificateForm";
import { DialogButton } from "@/components/misc/DialogButton";
import { Dialog } from "@/components/ui/dialog";

export type CertificateUploadMode = "choose" | "single" | "bulk";

interface UploadCertificateDialogProps {
  open: boolean;
  mode: CertificateUploadMode;
  bulkRunning: boolean;
  onOpenChange: (open: boolean) => void;
  onModeChange: (mode: CertificateUploadMode) => void;
  onBulkRunningChange: (running: boolean) => void;
}

/**
 * Diálogo unificado de carga de certificados (patrón Crear empleado):
 * permite elegir entre carga individual y carga masiva en lote.
 */
export function UploadCertificateDialog({
  open,
  mode,
  bulkRunning,
  onOpenChange,
  onModeChange,
  onBulkRunningChange,
}: UploadCertificateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={mode === "bulk" ? UploadCloud : FileCheck2}
        title={
          mode === "bulk"
            ? "Carga masiva de certificados"
            : mode === "single"
              ? "Cargar certificado"
              : "Cargar certificados"
        }
        description={
          mode === "bulk"
            ? "Asigne varios archivos PDF a los empleados usando la cédula al inicio del nombre."
            : mode === "single"
              ? "Asigne un certificado de capacitación a un empleado."
              : "Elija si desea cargar un certificado individual o importar varios en lote."
        }
        className={mode === "bulk" ? "sm:max-w-2xl" : "sm:max-w-xl"}
        lockOutside={mode === "bulk" ? bulkRunning : mode === "single"}
        data-tour={mode === "bulk" ? "cert-bulk-dialog" : "cert-create-dialog"}
      >
        {mode === "choose" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onModeChange("single")}
              className="group relative flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/30 dark:border-slate-700/60 dark:bg-slate-900/60 dark:hover:border-primary/40"
            >
              <ChevronRight className="absolute top-4 right-4 size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <FileCheck2 className="size-5" />
              </div>
              <p className="text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
                Carga individual
              </p>
              <p className="w-full text-left text-xs leading-relaxed text-muted-foreground">
                Seleccione un empleado, el curso realizado y adjunte el archivo
                del certificado.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onModeChange("bulk")}
              className="group relative flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/30 dark:border-slate-700/60 dark:bg-slate-900/60 dark:hover:border-primary/40"
            >
              <ChevronRight className="absolute top-4 right-4 size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UploadCloud className="size-5" />
              </div>
              <p className="text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
                Carga masiva
              </p>
              <p className="w-full text-left text-xs leading-relaxed text-muted-foreground">
                Importe hasta 20 archivos PDF nombrados con la cédula del
                empleado para asignarlos en lote.
              </p>
            </button>
          </div>
        ) : mode === "single" ? (
          <div className="space-y-4">
            <div className="flex items-center">
              <DialogButton
                tone="secondary"
                className="h-8 px-2.5 text-xs"
                icon={<ArrowLeft className="size-3.5" />}
                onClick={() => onModeChange("choose")}
              >
                Cambiar método
              </DialogButton>
            </div>
            <CreateCertificateForm onClose={() => onOpenChange(false)} />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center">
              <DialogButton
                tone="secondary"
                className="h-8 px-2.5 text-xs"
                disabled={bulkRunning}
                icon={<ArrowLeft className="size-3.5" />}
                onClick={() => onModeChange("choose")}
              >
                Cambiar método
              </DialogButton>
            </div>
            <BulkCreateCertificateForm
              onClose={() => onOpenChange(false)}
              onRunningChange={onBulkRunningChange}
            />
          </div>
        )}
      </FormDialogContent>
    </Dialog>
  );
}
