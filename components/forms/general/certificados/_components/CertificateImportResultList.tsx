"use client";

import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";

import { TagBadge } from "@/components/misc/TagBadge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { SMSCertificateImportResult } from "@/types";

import type { CertificateImportPhase } from "./types";

interface CertificateImportResultListProps {
  phase: CertificateImportPhase;
  results: SMSCertificateImportResult[];
}

const StatusIcon = ({ result }: { result: SMSCertificateImportResult }) =>
  result.status === "imported" ? (
    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
  ) : (
    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />
  );

/** Detalle archivo por archivo de una carga masiva. */
export const CertificateImportResultList = ({
  phase,
  results,
}: CertificateImportResultListProps) => (
  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
    <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-3.5 py-2">
      <p className="text-xs font-semibold text-muted-foreground">
        Detalle por archivo
      </p>
      {phase === "processing" && (
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      )}
    </div>

    <ScrollArea className="h-60">
      <div className="divide-y divide-border/60">
        {results.length === 0 && (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">
            {phase === "uploading"
              ? "Esperando a que terminen de subir los archivos…"
              : "Procesando los archivos. El detalle aparecerá aquí…"}
          </p>
        )}

        {results.map((result, index) => (
          <div
            key={`${result.file}-${index}`}
            className="flex items-start gap-2.5 px-3.5 py-2.5"
          >
            <StatusIcon result={result} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-foreground">
                {result.file}
              </p>
              <p className="text-xs text-muted-foreground">
                {result.dni
                  ? `Cédula ${result.dni}`
                  : "Sin cédula en el nombre"}
                {result.employee ? ` · ${result.employee}` : ""}
              </p>
              {result.status === "failed" && result.message && (
                <p className="mt-0.5 text-xs text-rose-600 dark:text-rose-400">
                  {result.message}
                </p>
              )}
            </div>
            <TagBadge
              tone={result.status === "imported" ? "emerald" : "rose"}
              className="shrink-0"
            >
              {result.status === "imported" ? "Cargado" : "Falló"}
            </TagBadge>
          </div>
        ))}
      </div>
    </ScrollArea>
  </div>
);
