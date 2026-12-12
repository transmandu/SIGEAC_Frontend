"use client";

import { useEffect, useState } from "react";
import { FileText, FileUp, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import {
  fieldClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { ArticleFormShell } from "@/components/forms/mantenimiento/almacen/articulos/ArticleFormShell";
import {
  PanelSection,
  PanelStaticLabel,
  SwitchRow,
} from "@/components/forms/PanelSection";
import { DateField } from "@/components/misc/DateField";
import { FilePickerField } from "@/components/misc/FilePickerField";
import { useTourContext } from "@/components/tour/TourProvider";
import { bibliotecaUploadVersionSteps } from "@/components/tour/steps/general/biblioteca/biblioteca-upload-version";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import axiosInstance, { MEDIA_TRANSFER_TIMEOUT } from "@/lib/axios";
import { notifyError } from "@/lib/notify-error";
import { useQueryClient } from "@tanstack/react-query";
import { useLibraryMaxVideoMb } from "@/hooks/general/useCompanySettings";
import {
  ACCEPTED_MIME_TYPES,
  ALLOWED_EXTENSIONS,
  MAX_FILE_BYTES,
  TYPES_LABEL,
  isVideoFile,
  maxBytesForLibraryFile,
} from "@/lib/Library/upload-rules";
import {
  renderVideoThumbnailFromFile,
  storeThumbnail,
} from "@/lib/Library/thumbnail";

interface UploadVersionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  doc: any;
  company: string;
  onSuccess?: () => Promise<void> | void;
}

export const UploadVersionDialog = ({
  isOpen,
  onClose,
  ...rest
}: UploadVersionDialogProps) => {
  const { registerTour, unregisterTour } = useTourContext();

  useEffect(() => {
    if (isOpen) {
      registerTour(
        "biblioteca-upload-version",
        "Subir Nueva Versión",
        bibliotecaUploadVersionSteps,
        { onlyVisible: true },
      );
    }
    return () => unregisterTour("biblioteca-upload-version");
  }, [isOpen, registerTour, unregisterTour]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <FormDialogContent
        icon={UploadCloud}
        title="Subir nueva versión"
        description={
          <>
            La versión nueva pasa a ser la vigente de{" "}
            <span className="font-medium text-foreground">
              {rest.doc?.title}
            </span>
            .
          </>
        }
        tourId="biblioteca-version-title"
        className="sm:max-w-xl"
      >
        {/* Dentro del diálogo: al cerrarlo se desmonta y reabre limpio. */}
        <UploadVersionForm onClose={onClose} {...rest} />
      </FormDialogContent>
    </Dialog>
  );
};

function UploadVersionForm({
  onClose,
  doc,
  company,
  onSuccess,
}: Omit<UploadVersionDialogProps, "isOpen">) {
  // La naturaleza del documento actual decide si la versión nueva parte con vencimiento.
  const status = String(doc?.expiry_status || "")
    .toLowerCase()
    .trim();
  const originalHasExpiry =
    status === "vigente" ||
    status === "vencido" ||
    doc?.requires_expiry === 1 ||
    doc?.latest_version?.requires_expiry === 1;

  const queryClient = useQueryClient();
  const maxVideoMb = useLibraryMaxVideoMb();
  const [file, setFile] = useState<File | undefined>();
  const [changeLog, setChangeLog] = useState("");
  const [versionLabel, setVersionLabel] = useState("");
  const [requiresExpiry, setRequiresExpiry] = useState(originalHasExpiry);
  const [expirationDate, setExpirationDate] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const canSave =
    !!file &&
    changeLog.trim() !== "" &&
    (!requiresExpiry || expirationDate !== "");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSave || !file) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("change_log", changeLog.trim());
    if (versionLabel.trim())
      formData.append("version_label", versionLabel.trim());
    formData.append("requires_expiry", requiresExpiry ? "1" : "0");
    if (requiresExpiry && expirationDate) {
      formData.append("expiration_date", expirationDate);
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      await axiosInstance.post(
        `/${company}/library/documents/${doc.id}/versions`,
        formData,
        {
          timeout: MEDIA_TRANSFER_TIMEOUT,
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (event) => {
            if (event.total) {
              setUploadProgress(
                Math.min(100, Math.round((event.loaded * 100) / event.total)),
              );
            }
          },
        },
      );
      if (isVideoFile(file) && doc?.id) {
        const thumb = await renderVideoThumbnailFromFile(file).catch(
          () => null,
        );
        if (thumb) {
          await storeThumbnail(company, Number(doc.id), thumb);
        }
      }
      toast.success("Nueva versión cargada");
      await queryClient.invalidateQueries({
        queryKey: ["library-storage-stats", company],
      });
      if (onSuccess) await onSuccess();
      onClose();
    } catch (error) {
      notifyError(error, { action: "subir la versión" });
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  return (
    <ArticleFormShell
      onSubmit={handleSubmit}
      onCancel={onClose}
      busy={uploading}
      canSave={canSave}
      submitLabel="Subir versión"
      submitTourId="biblioteca-version-submit"
    >
      <PanelSection icon={FileUp} title="Archivo" compact>
        <div data-tour="biblioteca-version-dropzone" className="space-y-2.5">
          <FilePickerField
            file={file}
            onChange={setFile}
            acceptedTypes={ACCEPTED_MIME_TYPES}
            acceptedExtensions={ALLOWED_EXTENSIONS}
            typesLabel={TYPES_LABEL}
            maxBytes={MAX_FILE_BYTES}
            maxBytesForFile={(candidate) =>
              maxBytesForLibraryFile(candidate, maxVideoMb)
            }
            limitLabel={`hasta 10 MB (videos hasta ${maxVideoMb} MB)`}
            disabled={uploading}
            emptyLabel="Seleccionar el archivo nuevo"
          />
          {uploading && uploadProgress !== null && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {uploadProgress >= 100
                    ? "Procesando y guardando en el servidor..."
                    : "Subiendo archivo..."}
                </span>
                <span className="font-medium tabular-nums">
                  {uploadProgress} %
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </PanelSection>

      <PanelSection icon={FileText} title="Datos de la versión" compact>
        <div className="space-y-4">
          <div data-tour="biblioteca-version-justificacion">
            <PanelStaticLabel>Justificación del cambio *</PanelStaticLabel>
            <Textarea
              value={changeLog}
              onChange={(event) => setChangeLog(event.target.value)}
              placeholder="Ej. Actualización de procedimientos por auditoría"
              rows={3}
              className={textareaClass}
            />
          </div>

          <div data-tour="biblioteca-version-label">
            <PanelStaticLabel>Etiqueta de versión</PanelStaticLabel>
            <Input
              value={versionLabel}
              onChange={(event) => setVersionLabel(event.target.value)}
              placeholder="Ej. Rev A, Borrador, Final"
              maxLength={100}
              className={fieldClass}
            />
          </div>
        </div>
      </PanelSection>

      <PanelSection icon={FileText} title="Vigencia" compact>
        <div className="space-y-4" data-tour="biblioteca-version-vigencia">
          <SwitchRow
            id="library-version-expiry"
            checked={requiresExpiry}
            onCheckedChange={(checked) => {
              setRequiresExpiry(checked);
              if (!checked) setExpirationDate("");
            }}
            label="Tiene vencimiento"
            description="Sin vencimiento, la versión queda como permanente."
          />

          {requiresExpiry && (
            <div data-tour="biblioteca-version-expiry">
              <PanelStaticLabel>Nueva fecha de vencimiento *</PanelStaticLabel>
              <DateField
                value={expirationDate}
                onChange={setExpirationDate}
                clearable={false}
              />
            </div>
          )}
        </div>
      </PanelSection>
    </ArticleFormShell>
  );
}
