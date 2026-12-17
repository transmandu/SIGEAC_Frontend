"use client";

import { ArticleDocumentSelection } from "@/actions/mantenimiento/almacen/inventario/articulos/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import SecureFileViewer from "@/components/library/SecureFileViewer";
import { UnavailableDocumentReasonSelect } from "@/components/misc/UnavailableDocumentReasonSelect";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { triggerButtonClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import axiosInstance from "@/lib/axios";
import { useGetArticleDocumentTypes } from "@/hooks/mantenimiento/almacen/articulos/useGetArticleDocumentTypes";
import { cn } from "@/lib/utils";
import {
  isImageDocument,
  validateDocumentFile,
} from "@/lib/warehouse/documents";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useCompanyStore } from "@/stores/CompanyStore";
import type {
  ArticleDocument,
  ArticleDocumentRequirementSummary,
} from "@/types";
import {
  Check,
  CheckCircle2,
  ChevronsUpDown,
  Eye,
  FileUpIcon,
  Info,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import { useState } from "react";

const PURCHASING_ROLES = [
  "SUPERUSER",
  "JEFE_COMPRAS",
  "ANALISTA_COMPRAS",
  "ASISTENTE_COMPRAS",
];

/**
 * Selector de documentación del artículo: multi-select del catálogo de tipos
 * de documento (article_document_types) y, por cada tipo seleccionado, un
 * input de archivo para consignar el documento.
 *
 * En modo edición (consignedRequirements) los tipos que ya tienen un
 * documento consignado se muestran con su estado real (no como vacíos):
 * botón para previsualizar y otro para reemplazar explícitamente, en vez de
 * un input de carga que sugiera que no hay nada guardado todavía.
 */
const ArticleDocumentsSelector = ({
  value,
  onChange,
  disabled,
  consignedRequirements,
  lockedTypeIds,
}: {
  value: ArticleDocumentSelection[];
  onChange: (value: ArticleDocumentSelection[]) => void;
  disabled?: boolean;
  /** Requerimientos ya consignados de este artículo (modo edición). */
  consignedRequirements?: ArticleDocumentRequirementSummary[];
  /**
   * Tipos que ya están registrados y no se pueden quitar desde aquí: se puede
   * consignar o reemplazar su documento, pero no borrar lo que otra área
   * declaró como exigido.
   */
  lockedTypeIds?: number[];
}) => {
  const [open, setOpen] = useState(false);
  const [replacingTypeIds, setReplacingTypeIds] = useState<Set<number>>(
    new Set(),
  );
  const [previewDoc, setPreviewDoc] = useState<ArticleDocument | null>(null);
  const { selectedCompany } = useCompanyStore();
  const { user } = useAuth();
  const canMarkUnavailable = (user?.roles ?? []).some((role) =>
    PURCHASING_ROLES.includes(role.name),
  );

  const { data: documentTypes, isLoading } = useGetArticleDocumentTypes(
    selectedCompany?.slug,
  );

  const consignedByTypeId = new Map(
    (consignedRequirements ?? [])
      .filter(
        (req) =>
          req.documents.length > 0 && typeof req.document_type?.id === "number",
      )
      .map((req) => [req.document_type!.id, req]),
  );

  const isSelected = (typeId: number) =>
    value.some((doc) => doc.typeId === typeId);

  const isLocked = (typeId: number) => !!lockedTypeIds?.includes(typeId);

  const toggleType = (typeId: number) => {
    if (isSelected(typeId) && isLocked(typeId)) {
      toast.info("Este documento ya está registrado", {
        description: "Puede consignarlo o reemplazarlo, pero no quitarlo.",
      });
      return;
    }

    if (isSelected(typeId)) {
      onChange(value.filter((doc) => doc.typeId !== typeId));
      setReplacingTypeIds((prev) => {
        const next = new Set(prev);
        next.delete(typeId);
        return next;
      });
      return;
    }

    const consigned = consignedByTypeId.get(typeId);
    onChange([
      ...value,
      consigned ? { typeId, requirementId: consigned.id } : { typeId },
    ]);
  };

  const setFile = (typeId: number, file?: File) => {
    // Se valida aquí y no al guardar: el backend rechazaba el archivo
    // recién en el submit, con un error que no decía el motivo.
    if (file) {
      const error = validateDocumentFile(file);
      if (error) {
        toast.error("¡Ops! Archivo no válido", { description: error });
        return;
      }
    }

    onChange(
      value.map((doc) =>
        doc.typeId === typeId
          ? {
              ...doc,
              file,
              ...(file
                ? { isUnavailable: false, unavailableReason: undefined }
                : {}),
            }
          : doc,
      ),
    );
  };

  const setPhysical = (typeId: number, isPhysical: boolean) => {
    onChange(
      value.map((doc) =>
        doc.typeId === typeId
          ? {
              ...doc,
              isPhysical,
              ...(isPhysical
                ? { isUnavailable: false, unavailableReason: undefined }
                : {}),
            }
          : doc,
      ),
    );
  };

  const setUnavailable = (typeId: number, isUnavailable: boolean) => {
    onChange(
      value.map((doc) =>
        doc.typeId === typeId
          ? {
              ...doc,
              isUnavailable,
              ...(isUnavailable
                ? { file: undefined, isPhysical: false }
                : { unavailableReason: undefined }),
            }
          : doc,
      ),
    );
  };

  const setUnavailableReason = (typeId: number, unavailableReason: string) => {
    onChange(
      value.map((doc) =>
        doc.typeId === typeId ? { ...doc, unavailableReason } : doc,
      ),
    );
  };

  const startReplacing = (typeId: number, existingDocumentId: number) => {
    setReplacingTypeIds((prev) => new Set(prev).add(typeId));
    onChange(
      value.map((doc) =>
        doc.typeId === typeId
          ? { ...doc, replaceDocumentId: existingDocumentId }
          : doc,
      ),
    );
  };

  const cancelReplacing = (typeId: number) => {
    setReplacingTypeIds((prev) => {
      const next = new Set(prev);
      next.delete(typeId);
      return next;
    });
    onChange(
      value.map((doc) =>
        doc.typeId === typeId
          ? {
              ...doc,
              file: undefined,
              isPhysical: undefined,
              isUnavailable: undefined,
              unavailableReason: undefined,
              replaceDocumentId: undefined,
            }
          : doc,
      ),
    );
  };

  const typeName = (typeId: number) =>
    documentTypes?.find((type) => type.id === typeId)?.name ?? `#${typeId}`;

  return (
    <div className="space-y-4">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            disabled={disabled || isLoading}
            className={triggerButtonClass}
          >
            {isLoading ? (
              <>
                Cargando tipos de documento...{" "}
                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
              </>
            ) : value.length > 0 ? (
              `Documentos seleccionados: ${value.length}`
            ) : (
              <>
                Seleccionar documentos...{" "}
                <ChevronsUpDown className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          matchTriggerWidth
          align="start"
          sideOffset={6}
          className="overflow-hidden rounded-xl border-slate-400/60 p-0 shadow-lg dark:border-slate-600/60"
        >
          <Command>
            <CommandInput placeholder="Buscar tipo de documento..." />
            <CommandList>
              <CommandEmpty>No se encontraron tipos de documento</CommandEmpty>
              <CommandGroup>
                {documentTypes?.map((type) => (
                  <CommandItem
                    key={type.id}
                    value={type.name}
                    onSelect={() => toggleType(type.id)}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4 shrink-0",
                        isSelected(type.id) ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate">{type.name}</span>
                      {type.regulation && (
                        <span className="truncate text-xs text-muted-foreground">
                          {type.regulation}
                        </span>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* La lista crece con cada tipo elegido y estiraba la sección
                entera. Se acota aquí y desplaza dentro de sí misma; el max-h
                deja ver dos documentos y parte del tercero, que insinúa que
                hay más sin que la sección se dispare. */}
      <div
        className={cn(
          "space-y-4",
          value.length > 0 && "max-h-68 overflow-y-auto pr-1",
        )}
      >
        {value.map((doc) => {
          const consigned = consignedByTypeId.get(doc.typeId);
          const existingDocument = consigned?.documents[0];
          const isReplacing = replacingTypeIds.has(doc.typeId);

          // Ya consignado y el usuario no pidió reemplazarlo: mostrar
          // el estado real en vez de un input de carga vacío.
          if (existingDocument && !isReplacing) {
            return (
              <div key={doc.typeId} className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">
                    Certificado{" "}
                    <span className="text-primary font-semibold">
                      {typeName(doc.typeId)}
                    </span>
                  </Label>
                  {!isLocked(doc.typeId) && (
                    <button
                      type="button"
                      onClick={() => toggleType(doc.typeId)}
                      disabled={disabled}
                      className="text-muted-foreground hover:text-red-500"
                      aria-label={`Quitar ${typeName(doc.typeId)}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div
                  className={cn(
                    "flex items-center justify-between gap-2 rounded border px-3 py-2",
                    existingDocument.is_unavailable
                      ? "border-slate-200 bg-slate-100/70 dark:border-slate-700/60 dark:bg-slate-800/50"
                      : "border-emerald-200 bg-emerald-50 dark:border-emerald-800/60 dark:bg-emerald-950/40",
                  )}
                >
                  <div className="min-w-0 space-y-0.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 text-xs font-medium",
                        existingDocument.is_unavailable
                          ? "text-slate-700 dark:text-slate-300"
                          : "text-emerald-700 dark:text-emerald-400",
                      )}
                    >
                      {existingDocument.is_unavailable ? (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="inline-flex cursor-help items-center gap-1.5">
                                <Info className="size-3.5 shrink-0" />
                                No disponible
                              </span>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                              {existingDocument.unavailable_reason
                                ? `Motivo indicado por Compras: ${existingDocument.unavailable_reason}`
                                : "Compras indicó que este documento no se puede obtener."}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ) : (
                        <>
                          <CheckCircle2 className="size-3.5 shrink-0" />
                          Ya consignado
                          {!existingDocument.file_path
                            ? " (recibido en físico, sin archivo digital)"
                            : existingDocument.is_physical &&
                              " (físico y digital)"}
                        </>
                      )}
                    </span>
                    {existingDocument.is_unavailable &&
                      existingDocument.unavailable_reason && (
                        <p className="text-[11px] text-muted-foreground">
                          Motivo: {existingDocument.unavailable_reason}
                        </p>
                      )}
                  </div>
                  <div className="flex items-center gap-1">
                    {existingDocument.file_path && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              aria-label="Ver documento"
                              onClick={() => setPreviewDoc(existingDocument)}
                            >
                              <Eye className="size-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Ver documento</TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                    {(!existingDocument.is_unavailable ||
                      canMarkUnavailable) && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 gap-1 px-2 text-xs"
                        disabled={disabled}
                        onClick={() =>
                          startReplacing(doc.typeId, existingDocument.id)
                        }
                      >
                        <RefreshCw className="size-3" />
                        Reemplazar
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div key={doc.typeId} className="space-y-1">
              <div className="flex items-center justify-between">
                <Label className="text-sm">
                  Certificado{" "}
                  <span className="text-primary font-semibold">
                    {typeName(doc.typeId)}
                  </span>
                </Label>
                <div className="flex items-center gap-2">
                  {isReplacing && (
                    <button
                      type="button"
                      onClick={() => cancelReplacing(doc.typeId)}
                      disabled={disabled}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      Cancelar
                    </button>
                  )}
                  {!isLocked(doc.typeId) && (
                    <button
                      type="button"
                      onClick={() => toggleType(doc.typeId)}
                      disabled={disabled}
                      className="text-muted-foreground hover:text-red-500"
                      aria-label={`Quitar ${typeName(doc.typeId)}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="relative h-10 w-full">
                <FileUpIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 z-10" />
                <Input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  disabled={disabled || doc.isUnavailable}
                  onChange={(e) => setFile(doc.typeId, e.target.files?.[0])}
                  className="pl-10 pr-3 py-2 w-full border border-gray-300 rounded shadow-xs focus:outline-hidden focus:ring-2 focus:ring-[#6E23DD] focus:border-transparent cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={`physical-${doc.typeId}`}
                    checked={doc.isPhysical ?? false}
                    onCheckedChange={(checked) =>
                      setPhysical(doc.typeId, checked === true)
                    }
                    disabled={disabled || doc.isUnavailable}
                  />
                  <Label
                    htmlFor={`physical-${doc.typeId}`}
                    className="text-xs font-normal cursor-pointer"
                  >
                    Documento recibido en físico
                  </Label>
                </div>
                {canMarkUnavailable && (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`unavailable-${doc.typeId}`}
                      checked={doc.isUnavailable ?? false}
                      onCheckedChange={(checked) =>
                        setUnavailable(doc.typeId, checked === true)
                      }
                      disabled={disabled}
                    />
                    <Label
                      htmlFor={`unavailable-${doc.typeId}`}
                      className="text-xs font-normal cursor-pointer text-muted-foreground"
                    >
                      No se puede obtener
                    </Label>
                  </div>
                )}
              </div>
              {canMarkUnavailable && doc.isUnavailable ? (
                <div className="space-y-1 pt-1">
                  <UnavailableDocumentReasonSelect
                    disabled={disabled}
                    value={doc.unavailableReason ?? ""}
                    onChange={(reason) =>
                      setUnavailableReason(doc.typeId, reason)
                    }
                    className="h-8"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Obligatorio. Quedará registrado con el motivo para consulta
                    en recepción e incoming.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {doc.file
                    ? doc.file.name
                    : isReplacing
                      ? "Seleccione el archivo que reemplazará al documento actual. El cambio se guarda junto con el resto del formulario."
                      : "PDF o imagen. Máx. 10 MB. Puede dejarse vacío y consignarse luego."}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {previewDoc && (
        <SecureFileViewer
          isOpen={!!previewDoc}
          onClose={() => setPreviewDoc(null)}
          title={previewDoc.file_path?.split("/").pop()}
          isImage={isImageDocument(previewDoc.file_path)}
          fetchBlobUrl={async () => {
            const { data } = await axiosInstance.get(
              `/${selectedCompany?.slug}/article-documents/${previewDoc.id}/view`,
              { responseType: "blob" },
            );
            return URL.createObjectURL(data);
          }}
        />
      )}
    </div>
  );
};

export default ArticleDocumentsSelector;
