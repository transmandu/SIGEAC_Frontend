"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Printer,
} from "lucide-react";
import { toast } from "sonner";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import QRGenerator, {
  type QRGeneratorHandle,
} from "@/components/misc/QRGenerator";
import { TagBadge } from "@/components/misc/TagBadge";
import { useTourContext } from "@/components/tour/TourProvider";
import { qrSteps } from "@/components/tour/steps/general/sms/qr";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";

type CopyKey = "report" | "portal" | null;

interface QrAccessCardProps {
  title: string;
  description: string;
  badgeLabel: string;
  badgeTone: "amber" | "blue" | "sky";
  badgeIcon: typeof FileText;
  iconBgClass: string;
  iconNode: ReactNode;
  qrValue: string;
  fileName: string;
  moduleColor: string;
  innerColor: string;
  imageSrc: string;
  printSubtitle: string;
  copied: boolean;
  onCopy: () => void;
  cardDataTour: string;
  linkDataTour: string;
  downloadDataTour: string;
}

function QrAccessCard({
  title,
  description,
  badgeLabel,
  badgeTone,
  badgeIcon,
  iconBgClass,
  iconNode,
  qrValue,
  fileName,
  moduleColor,
  innerColor,
  imageSrc,
  printSubtitle,
  copied,
  onCopy,
  cardDataTour,
  linkDataTour,
  downloadDataTour,
}: QrAccessCardProps) {
  const qrRef = useRef<QRGeneratorHandle>(null);

  return (
    <section
      className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60"
      data-tour={cardDataTour}
    >
      {/* Cabecera de tarjeta */}
      <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-border/60 bg-muted/30 px-4 py-3.5 sm:flex-nowrap sm:gap-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg",
              iconBgClass,
            )}
          >
            {iconNode}
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground sm:truncate sm:text-base">
              {title}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {description}
            </p>
          </div>
        </div>
        <TagBadge tone={badgeTone} icon={badgeIcon} className="shrink-0">
          {badgeLabel}
        </TagBadge>
      </div>

      {/* Cuerpo: QR centrado + barra de enlace integrada */}
      <div className="flex flex-1 flex-col items-center justify-center gap-5 p-4 sm:p-6">
        <div className="max-w-full rounded-xl border border-slate-200/90 bg-white p-3 shadow-xs sm:p-4">
          <QRGenerator
            ref={qrRef}
            value={qrValue}
            fileName={fileName}
            bgColor="#FFF"
            outerColor="#000000"
            innerColor={innerColor}
            moduleColor={moduleColor}
            imageSrc={imageSrc}
            showLink={false}
            showDownloadButton={false}
            size={248}
          />
        </div>

        {/* Enlace con copiar y abrir integrados en una sola barra limpia */}
        <TooltipProvider delayDuration={150}>
          <div className="flex w-full items-center gap-1.5 rounded-lg border border-slate-200/80 bg-muted/30 py-1.5 pr-1.5 pl-3 dark:border-slate-700/60">
            <a
              href={qrValue}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground transition-colors hover:text-primary hover:underline"
              data-tour={linkDataTour}
            >
              {qrValue}
            </a>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onCopy}
                  aria-label="Copiar enlace público"
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden"
                >
                  {copied ? (
                    <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">
                {copied ? "Enlace copiado" : "Copiar enlace"}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <a
                  href={qrValue}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir vista pública en nueva pestaña"
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden"
                >
                  <ExternalLink className="size-3.5" />
                </a>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">
                Abrir en nueva pestaña
              </TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
      </div>

      {/* Pie limpio con las 2 acciones del código QR */}
      <div className="flex flex-col gap-2 border-t border-border/60 bg-muted/20 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end">
        <ActionTriggerButton
          type="button"
          size="sm"
          onClick={() =>
            qrRef.current?.printQr({
              title,
              subtitle: printSubtitle,
            })
          }
          className="max-sm:h-10 max-sm:w-full"
        >
          <Printer className="size-4" />
          Imprimir
        </ActionTriggerButton>

        <ActionTriggerButton
          type="button"
          size="sm"
          onClick={() => qrRef.current?.downloadPng()}
          className="max-sm:h-10 max-sm:w-full"
          data-tour={downloadDataTour}
        >
          <Download className="size-4" />
          Descargar PNG
        </ActionTriggerButton>
      </div>
    </section>
  );
}

const QrCodePage = () => {
  const { selectedCompany } = useCompanyStore();
  const { registerTour, unregisterTour } = useTourContext();
  const [copiedKey, setCopiedKey] = useState<CopyKey>(null);

  const companySlug = selectedCompany?.slug ?? "";
  const isOMAC = Boolean(selectedCompany?.isOMAC);

  // URLs públicas oficiales de los códigos QR (inmutables por requisito legal)
  const qrValueReport = `${process.env.NEXT_PUBLIC_URL}acceso_publico/${companySlug}/sms/crear_reporte`;
  const qrSMSPage = `${process.env.NEXT_PUBLIC_URL}acceso_publico/${companySlug}/sms`;

  // Identidad visual OMAC vs no-OMAC conservada sin cambios
  const qrColor = isOMAC ? "#FFC800" : "#1F7FDB";
  const qrInnerColor = isOMAC ? "#000000" : qrColor;
  const qrImage = isOMAC ? "/tools.png" : "/aircraft.png";

  useEffect(() => {
    registerTour("codigos-qr", "Códigos QR", qrSteps);
    return () => unregisterTour("codigos-qr");
  }, [registerTour, unregisterTour]);

  const handleCopy = async (key: Exclude<CopyKey, null>, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      toast.success("Enlace copiado al portapapeles.");
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      toast.error("No se pudo copiar el enlace.");
    }
  };

  return (
    <ContentLayout title="Códigos QR" loading={!selectedCompany?.slug}>
      <div className="flex flex-col gap-6">
        <PageHeader />

        <div className="border-b pb-4" data-tour="qr-header">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Códigos QR
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Descargue, copie o imprima los códigos de acceso público al portal y
            al formulario de reportes de Seguridad Operacional (SMS).
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <QrAccessCard
            title="Generar reportes de SMS"
            description="Acceso directo al formulario público de reportes."
            badgeLabel="Reportes SMS"
            badgeTone={isOMAC ? "amber" : "blue"}
            badgeIcon={FileText}
            iconBgClass={
              isOMAC
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                : "bg-primary/10 text-primary"
            }
            iconNode={<FileText className="size-4" />}
            qrValue={qrValueReport}
            fileName={`crear-reporte-sms-${companySlug}`}
            moduleColor={qrColor}
            innerColor={qrInnerColor}
            imageSrc={qrImage}
            printSubtitle="Escanee este código para acceder al formulario de reportes de seguridad operacional."
            copied={copiedKey === "report"}
            onCopy={() => handleCopy("report", qrValueReport)}
            cardDataTour="qr-reportes"
            linkDataTour="qr-reportes-link"
            downloadDataTour="qr-reportes-download"
          />

          <QrAccessCard
            title="Página de SMS"
            description="Acceso directo al portal público de Seguridad Operacional."
            badgeLabel="Portal SMS"
            badgeTone="sky"
            badgeIcon={Globe}
            iconBgClass="bg-sky-500/10 text-sky-600 dark:text-sky-400"
            iconNode={<Globe className="size-4" />}
            qrValue={qrSMSPage}
            fileName={`pagina-sms-${companySlug}`}
            moduleColor="#000000"
            innerColor={qrInnerColor}
            imageSrc={qrImage}
            printSubtitle="Escanee este código para acceder al portal de Seguridad Operacional de la empresa."
            copied={copiedKey === "portal"}
            onCopy={() => handleCopy("portal", qrSMSPage)}
            cardDataTour="qr-pagina-sms"
            linkDataTour="qr-pagina-sms-link"
            downloadDataTour="qr-pagina-sms-download"
          />
        </div>
      </div>
    </ContentLayout>
  );
};

export default QrCodePage;
