"use client";

import { useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import axiosInstance from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { GeneralArticleIntake } from "@/types/purchase";

// Botón azul de la Nota de Entrega: comprobante de una entrega directa (el
// intake nunca pasó por almacén, así que este PDF es su único soporte).
export const DeliveryNoteButton = ({
  intake,
}: {
  intake: GeneralArticleIntake;
}) => {
  const { selectedCompany } = useCompanyStore();
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!selectedCompany?.slug || downloading) return;
    setDownloading(true);

    try {
      const res = await axiosInstance.get(
        `/${selectedCompany.slug}/general-article-intakes/${intake.id}/delivery-note-pdf`,
        { responseType: "blob" },
      );

      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nota_entrega_${intake.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 100);
    } catch (error) {
      notifyError(error, { action: "descargar la nota de entrega" });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          onClick={handleDownload}
          disabled={downloading}
          className="
            size-8 rounded-lg
            border-blue-500/30 bg-blue-500/10 text-blue-700
            hover:bg-blue-500/20 hover:text-blue-800
            dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-300
            dark:hover:bg-blue-400/20 dark:hover:text-blue-200
          "
        >
          {downloading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <FileText className="size-4" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>Descargar Nota de Entrega</TooltipContent>
    </Tooltip>
  );
};
