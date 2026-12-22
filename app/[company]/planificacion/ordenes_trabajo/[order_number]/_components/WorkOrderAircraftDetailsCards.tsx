"use client";
import { useState, useEffect, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { WorkOrder } from "@/types";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Lock, LockOpen } from "lucide-react";
import Link from "next/link";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  useCloseWorkOrder,
  useReopenWorkOrder,
  useUpdateWorkOrder,
} from "@/actions/mantenimiento/planificacion/ordenes_trabajo/actions";
import { useAuth } from "@/contexts/AuthContext";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";
import { PdfPreviewDialog } from "@/components/dialogs/aerolinea/administracion/PdfPreviewDialog";
import { Input } from "@/components/ui/input";
import { FileDown, Loader2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import axiosInstance, { PDF_GENERATION_TIMEOUT } from "@/lib/axios";
import { toast } from "sonner";
import { workOrderStatusLabelEsUpper } from "@/lib/planificacion/statuses";
import { notifyError } from "@/lib/notify-error";
import { formatCalendarDate } from "@/lib/date";

type HoursMode = "auto" | "manual";

const ALLOWED_DOCUMENT_EXTENSIONS = [".pdf", ".odt", ".ods", ".odp"];
const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "application/vnd.oasis.opendocument.text",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.presentation",
  "application/x-vnd.oasis.opendocument.text",
  "application/x-vnd.oasis.opendocument.spreadsheet",
  "application/x-vnd.oasis.opendocument.presentation",
];

const isAllowedWorkOrderDocument = (file: File) => {
  const name = file.name.toLowerCase();
  const hasValidExt = ALLOWED_DOCUMENT_EXTENSIONS.some((ext) =>
    name.endsWith(ext),
  );
  const hasValidType = ALLOWED_DOCUMENT_TYPES.includes(file.type);
  return hasValidExt || hasValidType;
};

const WorkOrderAircraftDetailsCards = ({
  work_order,
}: {
  work_order: WorkOrder;
}) => {
  const { selectedCompany } = useCompanyStore();
  const companySlug = selectedCompany?.slug || "hangar74";

  const [printOpen, setPrintOpen] = useState(false);
  const [hoursMode, setHoursMode] = useState<HoursMode>("auto");
  const [manualHours, setManualHours] = useState<string>("");
  const [clientSignature, setClientSignature] =
    useState<string>("Freddy Guerrero");
  const [reportPagesTotal, setReportPagesTotal] = useState<string>("2");
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [reopenDialogOpen, setReopenDialogOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const { closeWorkOrder } = useCloseWorkOrder();
  const { reopenWorkOrder } = useReopenWorkOrder();
  const { updateWorkOrder } = useUpdateWorkOrder();
  const { user } = useAuth();
  const isSuperuser = useIsSuperuser();
  const canReopen =
    isSuperuser ||
    (user?.roles?.some(
      (role) =>
        role.name === "JEFE_PLANIFICACION" ||
        role.name === "ANALISTA_PLANIFICACION",
    ) ??
      false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloadingDoc, setIsDownloadingDoc] = useState(false);
  const lastParamsRef = useRef<string>("");

  useEffect(() => {
    return () => {
      if (previewUrl) window.URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleAction = async (mode: "download" | "preview") => {
    const isDownload = mode === "download";
    const params: Record<string, any> = {
      aircraft_hours_mode: hoursMode,
      client_signature: clientSignature?.trim() ?? "",
      report_pages_total: Number(reportPagesTotal.trim()),
    };

    if (hoursMode === "manual" && manualHours.trim() !== "") {
      params.aircraft_hours = Number(manualHours.replace(",", "."));
    }

    const currentParamsJson = JSON.stringify(params);

    if (
      previewUrl &&
      previewBlob &&
      currentParamsJson === lastParamsRef.current
    ) {
      if (isDownload) {
        const url = window.URL.createObjectURL(previewBlob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `WO_${work_order.order_number}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        setPrintOpen(false);
        return;
      } else if (mode === "preview") return;
    }

    isDownload ? setIsDownloading(true) : setIsPreviewing(true);

    try {
      const response = await axiosInstance.get(
        `/${companySlug}/work-orders/${work_order.order_number}/package`,
        { responseType: "blob", params, timeout: PDF_GENERATION_TIMEOUT },
      );
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);

      if (isDownload) {
        const link = document.createElement("a");
        link.href = url;
        link.download = `WO_${work_order.order_number}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        setPrintOpen(false);
      } else {
        lastParamsRef.current = currentParamsJson;
        if (previewUrl) window.URL.revokeObjectURL(previewUrl);
        setPreviewUrl(url);
        setPreviewBlob(blob);
      }
    } catch (error) {
      notifyError(error, { action: "generar el PDF" });
    } finally {
      setIsDownloading(false);
      setIsPreviewing(false);
    }
  };

  const handleAutoUpload = async (file: File) => {
    if (!selectedCompany) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("¡Ops! El archivo excede los 10MB permitidos.");
      return;
    }
    if (!isAllowedWorkOrderDocument(file)) {
      toast.error("¡Ops! Solo se permiten archivos PDF, ODT, ODS u ODP.");
      return;
    }

    setIsUploading(true);
    try {
      await updateWorkOrder.mutateAsync({
        id: work_order.id,
        company: companySlug,
        data: {
          document: file,
          // Enviamos datos básicos para asegurar consistencia
          description: work_order.description,
          elaborated_by: work_order.elaborated_by,
          reviewed_by: work_order.reviewed_by,
          approved_by: work_order.approved_by,
          date: work_order.date,
        },
      });
    } catch (error) {
      console.error(
        "[WorkOrderAircraftDetailsCards] Error en auto-upload:",
        error,
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadAttachedDocument = async () => {
    if (!work_order.document) return;
    setIsDownloadingDoc(true);
    try {
      const response = await axiosInstance.get(
        `/${companySlug}/work-orders/document`,
        {
          responseType: "blob",
          params: { path: work_order.document },
        },
      );
      const ext = work_order.document.split(".").pop() || "bin";
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `DOC_WO_${work_order.order_number}.${ext}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      notifyError(error, { action: "descargar el documento" });
    } finally {
      setIsDownloadingDoc(false);
    }
  };

  return (
    <div className="flex gap-4 justify-center w-full">
      <Card className="w-1/2 border-border bg-card text-card-foreground">
        <CardHeader className="text-center">
          <CardTitle>WO - {work_order.order_number}</CardTitle>
          <CardDescription>{work_order.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-center text-sm">
            <div>
              <p className="text-muted-foreground italic text-xs uppercase tracking-tight">
                Fecha de Orden
              </p>
              <p className="font-medium">
                {formatCalendarDate(work_order.date, "PPP")}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground italic text-xs uppercase tracking-tight">
                Cliente
              </p>
              <p className="font-medium">{work_order.aircraft.client.name}</p>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-6">
          <Badge
            className={
              work_order.status === "OPEN"
                ? "bg-green-500 text-white"
                : "bg-red-500 text-white"
            }
          >
            {workOrderStatusLabelEsUpper(work_order.status)}
          </Badge>

          <PdfPreviewDialog
            fileName={`WO_${work_order.order_number}`}
            endpoint={`/${companySlug}/work-orders/${work_order.order_number}/package`}
          />

          <div className="w-full max-w-xs space-y-2">
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Upload className="size-3" />
              {work_order.document
                ? "Actualizar Documento"
                : "Cargar Documento"}
            </div>
            <div className="relative">
              <Input
                type="file"
                accept=".pdf,.odt,.ods,.odp,application/pdf,application/vnd.oasis.opendocument.text,application/vnd.oasis.opendocument.spreadsheet,application/vnd.oasis.opendocument.presentation"
                disabled={work_order.status === "CLOSED" || isUploading}
                className={cn(
                  "h-9 text-xs cursor-pointer bg-muted/50 hover:bg-muted transition-colors",
                  isUploading && "opacity-50 cursor-not-allowed",
                )}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleAutoUpload(file);
                }}
              />
              {isUploading && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 justify-center">
            {work_order.document &&
              (work_order.document.toLowerCase().endsWith(".pdf") ? (
                <PdfPreviewDialog
                  showConfig={false}
                  fileName={`DOC_WO_${work_order.order_number}`}
                  endpoint={`/${companySlug}/work-orders/document`}
                  fixedParams={{ path: work_order.document }}
                  triggerLabel="Ver Documento"
                  triggerVariant="outline"
                />
              ) : (
                <Button
                  variant="outline"
                  onClick={handleDownloadAttachedDocument}
                  disabled={isDownloadingDoc}
                  className="gap-2"
                >
                  {isDownloadingDoc ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <FileDown className="size-4" />
                  )}
                  Descargar Documento (.
                  {work_order.document.split(".").pop()?.toUpperCase()})
                </Button>
              ))}
            {work_order.document && work_order.status !== "CLOSED" && (
              <AlertDialog
                open={closeDialogOpen}
                onOpenChange={setCloseDialogOpen}
              >
                <AlertDialogTrigger asChild>
                  <Button
                    variant="destructive"
                    className="gap-2 hover:bg-red-500"
                  >
                    <Lock className="size-4 " />
                    Cerrar Orden de Trabajo
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      ¿Cerrar esta orden de trabajo?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Esta acción cerrará permanentemente la orden{" "}
                      <strong>{work_order.order_number}</strong>. Una vez
                      cerrada no podrá ser modificada.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={closeWorkOrder.isPending}>
                      Cancelar
                    </AlertDialogCancel>
                    <AlertDialogAction
                      disabled={closeWorkOrder.isPending}
                      onClick={async () => {
                        await closeWorkOrder.mutateAsync({
                          id: work_order.id,
                          company: companySlug,
                        });
                        setCloseDialogOpen(false);
                      }}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      Si
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {work_order.status === "CLOSED" && canReopen && (
              <AlertDialog
                open={reopenDialogOpen}
                onOpenChange={setReopenDialogOpen}
              >
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="gap-2 border-amber-500/60 text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/30"
                  >
                    <LockOpen className="size-4" />
                    Reabrir Orden de Trabajo
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      ¿Reabrir la orden {work_order.order_number}?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      La orden volverá a estado abierta para permitir
                      correcciones y/o edición. Esta reapertura quedará
                      registrada en el historial de auditoría.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={reopenWorkOrder.isPending}>
                      Cancelar
                    </AlertDialogCancel>
                    <AlertDialogAction
                      disabled={reopenWorkOrder.isPending}
                      onClick={async (e) => {
                        e.preventDefault();
                        await reopenWorkOrder.mutateAsync({
                          id: work_order.id,
                          company: companySlug,
                        });
                        setReopenDialogOpen(false);
                      }}
                    >
                      Reabrir orden
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </CardFooter>
      </Card>

      <Card className="w-1/3 text-center border-border bg-card text-card-foreground">
        <CardHeader>
          <CardTitle className="text-primary">
            {work_order.aircraft.acronym}
          </CardTitle>
        </CardHeader>
        <CardFooter className="justify-center">
          <Link href={`/${companySlug}/planificacion/aeronaves`}>
            <Button
              variant="outline"
              size="sm"
              className="hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              Ver Aeronave
            </Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};

export default WorkOrderAircraftDetailsCards;
