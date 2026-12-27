"use client";

import {
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  ShieldCheck,
} from "lucide-react";

import { PanelSection } from "@/components/forms/PanelSection";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { isImageDocument } from "@/lib/warehouse/documents";
import type { AeronauticalArticleFicha } from "@/app/[company]/general/inventario_articulos/_lib/inventory-types";

export interface SecureDocumentRequest {
  signature: string;
  title: string;
  isImage?: boolean;
  endpoint?: string;
  privateFilePath?: string;
}

interface AeronauticalFichaDocsTabProps {
  data: AeronauticalArticleFicha;
  companySlug: string | undefined;
  onOpenSecureDocument: (req: SecureDocumentRequest) => void;
}

export function AeronauticalFichaDocsTab({
  data,
  companySlug,
  onOpenSecureDocument,
}: AeronauticalFichaDocsTabProps) {
  const requirements = data.document_requirements ?? [];
  const legacyCertificates = data.certificates ?? [];

  if (requirements.length === 0 && legacyCertificates.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-700/60 dark:bg-slate-900/60">
        <EmptyState
          icon={FileText}
          title="Sin documentación registrada"
          description="Este artículo no tiene documentos ni certificados consignados."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {requirements.length > 0 && (
        <PanelSection
          icon={FileCheck2}
          title="Documentos requeridos"
          hint="Solo consulta en visor seguro"
          flush
        >
          <ul className="divide-y divide-border/60 text-sm">
            {requirements.map((req, idx) => {
              const docs = req.documents ?? [];
              const unavailableDoc = docs.find((d) => d.is_unavailable);
              const isUnavailable = Boolean(
                unavailableDoc || req.is_unavailable,
              );
              const digitalDocs = docs.filter(
                (d) => !d.is_unavailable && Boolean(d.file_path),
              );
              const physicalOnly =
                !isUnavailable &&
                digitalDocs.length === 0 &&
                docs.length > 0 &&
                docs.every((d) => d.is_physical);

              const StatusIcon = isUnavailable
                ? Ban
                : digitalDocs.length > 0 || physicalOnly
                  ? CheckCircle2
                  : Clock;

              const statusIconClass = isUnavailable
                ? "text-slate-500"
                : digitalDocs.length > 0 || physicalOnly
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-amber-600 dark:text-amber-400";

              return (
                <li
                  key={req.id ?? idx}
                  className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <StatusIcon
                      className={`mt-0.5 size-4 shrink-0 ${statusIconClass}`}
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-foreground wrap-anywhere">
                        {req.document_type?.name ?? "Documento"}
                      </p>
                      {(unavailableDoc?.unavailable_reason ||
                        req.unavailable_reason) && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Motivo:{" "}
                          {unavailableDoc?.unavailable_reason ||
                            req.unavailable_reason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                    {isUnavailable ? (
                      <TagBadge tone="slate">No se puede obtener</TagBadge>
                    ) : digitalDocs.length > 0 ? (
                      digitalDocs.map((doc, docIdx) => (
                        <ActionTriggerButton
                          key={doc.id}
                          type="button"
                          size="sm"
                          className="h-8 px-3 text-xs"
                          onClick={() => {
                            if (!companySlug) return;
                            onOpenSecureDocument({
                              signature: `article-doc-${doc.id}`,
                              title:
                                req.document_type?.name ??
                                doc.original_name ??
                                `Documento #${docIdx + 1}`,
                              isImage: isImageDocument(doc.file_path),
                              endpoint: `/${companySlug}/article-documents/${doc.id}/view`,
                            });
                          }}
                        >
                          <Eye className="size-3.5" />
                          <span>
                            {digitalDocs.length > 1
                              ? `Ver archivo ${docIdx + 1}`
                              : "Ver documento"}
                          </span>
                        </ActionTriggerButton>
                      ))
                    ) : physicalOnly ? (
                      <TagBadge tone="emerald">Consignado en físico</TagBadge>
                    ) : (
                      <TagBadge tone="amber">Pendiente</TagBadge>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </PanelSection>
      )}

      {requirements.length === 0 && legacyCertificates.length > 0 && (
        <PanelSection
          icon={ShieldCheck}
          title="Certificados adjuntos"
          hint="Solo consulta en visor seguro"
          flush
        >
          <ul className="divide-y divide-border/60 text-sm">
            {legacyCertificates.map((cert, idx) => (
              <li
                key={idx}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="font-medium text-foreground">
                    Certificado #{idx + 1}
                  </span>
                </div>
                <ActionTriggerButton
                  type="button"
                  size="sm"
                  className="h-8 px-3 text-xs"
                  onClick={() =>
                    onOpenSecureDocument({
                      signature: `legacy-cert-${cert}`,
                      title: `Certificado #${idx + 1}`,
                      isImage: isImageDocument(cert),
                      endpoint: `/warehouse/download-certificate/${cert}`,
                    })
                  }
                >
                  <Eye className="size-3.5" />
                  <span>Ver certificado</span>
                </ActionTriggerButton>
              </li>
            ))}
          </ul>
        </PanelSection>
      )}
    </div>
  );
}
