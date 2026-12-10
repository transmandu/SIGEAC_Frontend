"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ClipboardCheck,
  Download,
  EyeIcon,
  Loader2,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { useDeleteExternalAuditQuestionnaire } from "@/actions/sms/external_audit_questionnaires/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { downloadDocumentFile } from "@/lib/Library/download-helper";
import { notifyError } from "@/lib/notify-error";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { ExternalAuditQuestionnaire } from "@/types/sms/external-audit-questionnaire";

const ExternalAuditQuestionnaireActions = ({
  questionnaire,
}: {
  questionnaire: ExternalAuditQuestionnaire;
}) => {
  const { selectedCompany } = useCompanyStore();
  const router = useRouter();
  const { deleteExternalAuditQuestionnaire } =
    useDeleteExternalAuditQuestionnaire();
  const [openDelete, setOpenDelete] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const basePath = `/${selectedCompany?.slug}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa`;
  const actaBasePath = `${basePath}/acta/${encodeURIComponent(questionnaire.number)}`;

  const handleDelete = async () => {
    if (!selectedCompany) return;

    await deleteExternalAuditQuestionnaire.mutateAsync({
      company: selectedCompany.slug,
      id: questionnaire.id,
    });
    setOpenDelete(false);
  };

  const handleDownload = async () => {
    if (!selectedCompany || !questionnaire.library_document_id) return;

    setIsDownloading(true);
    try {
      await downloadDocumentFile(
        `/${selectedCompany.slug}/library/documents/${questionnaire.library_document_id}/download`,
        `${questionnaire.number}.pdf`,
      );
      toast.success("Descarga iniciada");
    } catch (error) {
      notifyError(error, {
        action: "descargar el documento del cuestionario",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <TooltipProvider delayDuration={120}>
      <Dialog open={openDelete} onOpenChange={setOpenDelete}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Abrir menú</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="center" className="flex gap-2">
            <DropdownMenuItem
              onClick={() =>
                router.push(
                  `${basePath}/ver/${encodeURIComponent(questionnaire.number)}`,
                )
              }
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <EyeIcon className="size-4" />
                </TooltipTrigger>
                <TooltipContent>Ver</TooltipContent>
              </Tooltip>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() =>
                router.push(`${basePath}/${questionnaire.id}/editar`)
              }
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <Pencil className="size-4" />
                </TooltipTrigger>
                <TooltipContent>Editar</TooltipContent>
              </Tooltip>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() =>
                router.push(
                  questionnaire.minute ? actaBasePath : `${actaBasePath}/crear`,
                )
              }
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <ClipboardCheck className="size-4" />
                </TooltipTrigger>
                <TooltipContent>
                  {questionnaire.minute ? "Ver acta" : "Crear acta"}
                </TooltipContent>
              </Tooltip>
            </DropdownMenuItem>

            {questionnaire.library_document_id ? (
              <DropdownMenuItem
                onClick={handleDownload}
                disabled={isDownloading}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    {isDownloading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Download className="size-4" />
                    )}
                  </TooltipTrigger>
                  <TooltipContent>Descargar documento</TooltipContent>
                </Tooltip>
              </DropdownMenuItem>
            ) : null}

            <DialogTrigger asChild>
              <DropdownMenuItem>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Trash2 className="size-4 text-red-500" />
                  </TooltipTrigger>
                  <TooltipContent>Eliminar</TooltipContent>
                </Tooltip>
              </DropdownMenuItem>
            </DialogTrigger>
          </DropdownMenuContent>
        </DropdownMenu>

        <DialogContent>
          <DialogHeader className="pb-2 border-b border-border/60">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-500">
                <Trash2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold leading-tight">
                  Eliminar cuestionario
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {questionnaire.number} — {questionnaire.audited_company_name}
                </p>
              </div>
            </div>
          </DialogHeader>

          <DialogDescription className="text-sm text-muted-foreground">
            Esta acción es irreversible y eliminará el cuestionario de auditoría
            externa junto con sus respuestas, hallazgos y su acta si existe. Si
            tiene un documento adjunto, también se eliminará de la Librería.
          </DialogDescription>

          <DialogFooter className="flex flex-col-reverse gap-2 md:gap-0">
            <Button
              className="bg-rose-400 hover:border hover:border-black hover:bg-white hover:text-black"
              onClick={() => setOpenDelete(false)}
              type="button"
            >
              Cancelar
            </Button>

            <Button
              disabled={deleteExternalAuditQuestionnaire.isPending}
              className="transition-all hover:border hover:border-black hover:bg-white hover:text-black"
              onClick={handleDelete}
              type="button"
            >
              {deleteExternalAuditQuestionnaire.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                "Confirmar"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
};

export default ExternalAuditQuestionnaireActions;
