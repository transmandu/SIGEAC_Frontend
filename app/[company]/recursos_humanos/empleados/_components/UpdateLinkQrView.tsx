"use client";

import { ArrowLeft, Clock, QrCode } from "lucide-react";

import { PanelSection } from "@/components/forms/PanelSection";
import { ShareLinkResult } from "@/components/library/ShareLinkResult";
import FormattedInstant from "@/components/misc/FormattedInstant";
import { Button } from "@/components/ui/button";

export interface SelectedQrView {
  id: number;
  employee_id: number;
  employee_name: string;
  employee_document: string;
  url_path: string;
  expires_at: string | null;
}

interface UpdateLinkQrViewProps {
  selectedQr: SelectedQrView;
  shareUrl: string;
  copied: boolean;
  onBack: () => void;
  onCopy: (urlToCopy: string) => void;
}

export function UpdateLinkQrView({
  selectedQr,
  shareUrl,
  copied,
  onBack,
  onCopy,
}: UpdateLinkQrViewProps) {
  return (
    <PanelSection
      icon={QrCode}
      title="Enlace listo para compartir"
      hint={`${selectedQr.employee_name}${selectedQr.employee_document ? ` · ${selectedQr.employee_document}` : ""}`}
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 px-2.5 text-xs"
          onClick={onBack}
        >
          <ArrowLeft className="size-3.5" />
          Volver
        </Button>
      }
    >
      <div className="space-y-4">
        <ShareLinkResult
          url={shareUrl}
          title={`Actualizar datos - ${selectedQr.employee_name}`}
          message="Hola, le comparto su enlace personal para actualizar sus datos básicos en SIGEAC:"
          subject={`SIGEAC · Actualización de datos básicos (${selectedQr.employee_name})`}
          copied={copied}
          onCopy={onCopy}
        />

        {selectedQr.expires_at && (
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
            <Clock className="size-3.5 shrink-0" />
            <span>
              Vence el{" "}
              <FormattedInstant
                value={selectedQr.expires_at}
                format="dateTime"
              />
              {selectedQr.employee_document
                ? ` · Cédula requerida (${selectedQr.employee_document}).`
                : "."}
            </span>
          </p>
        )}
      </div>
    </PanelSection>
  );
}
