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

import { useDeleteAudit } from "@/actions/sms/audits/actions";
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
import type { Audit } from "@/types/sms/audit";

const AuditActions = ({ audit }: { audit: Audit }) => {
  const { selectedCompany } = useCompanyStore();
  const router = useRouter();
  const { deleteAudit } = useDeleteAudit();
  const [openDelete, setOpenDelete] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const basePath = `/${selectedCompany?.slug}/sms/aseguramiento_calidad/auditorias`;
  const actaBasePath = `${basePath}/acta/${encodeURIComponent(audit.number)}`;

  const handleDelete = async () => {
    if (!selectedCompany) return;

    await deleteAudit.mutateAsync({
      company: selectedCompany.slug,
      id: audit.id,
    });
    setOpenDelete(false);
  };

  const handleDownload = async () => {
    if (!selectedCompany || !audit.library_document_id) return;

    setIsDownloading(true);
    try {
      await downloadDocumentFile(
        `/${selectedCompany.slug}/library/documents/${audit.library_document_id}/download`,
        `${audit.number}.pdf`,
      );
      toast.success("Descarga iniciada");
    } catch (error) {
      notifyError(error, {
        action: "descargar el documento de la auditoría",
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
                  `${basePath}/ver/${encodeURIComponent(audit.number)}`,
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
              onClick={() => router.push(`${basePath}/${audit.id}/editar`)}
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
                  audit.minute ? actaBasePath : `${actaBasePath}/crear`,
                )
              }
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <ClipboardCheck className="size-4" />
                </TooltipTrigger>
                <TooltipContent>
                  {audit.minute ? "Ver acta" : "Crear acta"}
                </TooltipContent>
              </Tooltip>
            </DropdownMenuItem>

            {audit.library_document_id ? (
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
                  Eliminar auditoría
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {audit.number} — {audit.audited_company_name}
                </p>
              </div>
            </div>
          </DialogHeader>

          <DialogDescription className="text-sm text-muted-foreground">
            Esta acción es irreversible y eliminará la auditoría junto con sus
            respuestas, hallazgos y su acta si existe. Si tiene un documento
            adjunto, también se eliminará de la Librería.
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
              disabled={deleteAudit.isPending}
              className="transition-all hover:border hover:border-black hover:bg-white hover:text-black"
              onClick={handleDelete}
              type="button"
            >
              {deleteAudit.isPending ? (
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

export default AuditActions;
