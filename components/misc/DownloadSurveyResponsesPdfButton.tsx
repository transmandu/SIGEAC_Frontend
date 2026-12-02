"use client";

import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button, type ButtonProps } from "@/components/ui/button";
import { useDownloadSurveyResponsesPdf } from "@/hooks/sms/survey/useDownloadSurveyResponsesPdf";
import { notifyError } from "@/lib/notify-error";
import {
  saveBlobAsFile,
  surveyResponsesPdfFileName,
} from "@/lib/survey-responses-pdf";
import { useCompanyStore } from "@/stores/CompanyStore";

type DownloadSurveyResponsesPdfButtonProps = {
  company?: string;
  surveyNumber: string;
  email?: string;
  user?: string;
  label?: string;
  className?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  iconOnly?: boolean;
};

export const DownloadSurveyResponsesPdfButton = ({
  company,
  surveyNumber,
  email,
  user,
  label = "Descargar PDF",
  className,
  variant = "default",
  size = "default",
  iconOnly = false,
}: DownloadSurveyResponsesPdfButtonProps) => {
  const { selectedCompany } = useCompanyStore();
  const { mutateAsync: downloadPdf, isPending } =
    useDownloadSurveyResponsesPdf();

  const companySlug = company ?? selectedCompany?.slug;

  const handleDownload = async () => {
    if (!companySlug || !surveyNumber || isPending) return;

    try {
      const blob = await downloadPdf({
        company: companySlug,
        survey_number: surveyNumber,
        ...(email ? { email } : {}),
        ...(user ? { user } : {}),
      });

      saveBlobAsFile(
        blob,
        surveyResponsesPdfFileName(surveyNumber, email ?? user),
      );

      toast.success("PDF generado", {
        description: "El reporte de respuestas se descargó correctamente.",
        id: "survey-responses-pdf",
      });
    } catch (error) {
      notifyError(error, { action: "descargar el PDF de respuestas" });
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      title={iconOnly ? label : undefined}
      disabled={!companySlug || !surveyNumber || isPending}
      onClick={handleDownload}
    >
      {isPending ? (
        <Loader2
          className={
            iconOnly ? "size-4 animate-spin" : "mr-2 size-4 animate-spin"
          }
        />
      ) : (
        <FileDown className={iconOnly ? "size-4" : "mr-2 size-4"} />
      )}
      {iconOnly ? (
        <span className="sr-only">{label}</span>
      ) : isPending ? (
        "Generando..."
      ) : (
        label
      )}
    </Button>
  );
};
