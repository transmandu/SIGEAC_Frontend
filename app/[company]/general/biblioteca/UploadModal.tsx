"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, FileUp, FolderUp, Plus, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import {
  isUserLibraryAdmin,
  useLibraryAdminUserIds,
  useLibraryMaxVideoMb,
} from "@/hooks/general/useCompanySettings";
import axiosInstance from "@/lib/axios";
import { describeApiError } from "@/lib/api-error";
import libraryService, { FolderNode } from "@/lib/libraryService";
import { notifyError } from "@/lib/notify-error";
import {
  ACCEPTED_MIME_TYPES,
  ALLOWED_EXTENSIONS,
  MAX_FILE_BYTES,
  TYPES_LABEL,
  fileProblem,
  isVideoFile,
  maxBytesForLibraryFile,
} from "@/lib/Library/upload-rules";
import {
  extractDirectoryInputFiles,
  MAX_BATCH_FILES,
  type DroppedFileEntry,
} from "@/lib/Library/folder-drop";
import {
  renderVideoThumbnailFromFile,
  storeThumbnail,
} from "@/lib/Library/thumbnail";
import { useTourContext } from "@/components/tour/TourProvider";
import { bibliotecaUploadSteps } from "@/components/tour/steps/general/biblioteca/biblioteca-upload";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { ArticleFormShell } from "@/components/forms/mantenimiento/almacen/articulos/ArticleFormShell";
import { PanelSection } from "@/components/forms/PanelSection";
import { FilePickerField } from "@/components/misc/FilePickerField";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DIRECTORY_INPUT_PROPS,
  ROOT,
  flattenFolders,
  makeItem,
  titleFromFile,
  type UploadItem,
  type UploadModalProps,
} from "./_components/upload/upload-types";
import { UploadItemFields } from "./_components/upload/UploadItemFields";
import { UploadBatchList } from "./_components/upload/UploadBatchList";

export default function UploadModal({
  company,
  isOpen,
  onClose,
  onSuccess,
  onFoldersChanged,
  departmentId,
  folders,
  currentFolderPath = "",
  initialFile = null,
  initialFiles,
  initialEntries,
  initialEmptyFolders = [],
}: UploadModalProps) {
  const { registerTour, unregisterTour } = useTourContext();

  const resolvedInitialEntries = useMemo<DroppedFileEntry[]>(() => {
    if (initialEntries && initialEntries.length > 0) return initialEntries;
    if (initialFiles && initialFiles.length > 0) {
      return initialFiles.map((file) => ({ file, relativeFolder: "" }));
    }
    return initialFile ? [{ file: initialFile, relativeFolder: "" }] : [];
  }, [initialEntries, initialFiles, initialFile]);

  const isMultiInitial =
    resolvedInitialEntries.length > 1 ||
    resolvedInitialEntries.some((e) => e.relativeFolder !== "");

  useEffect(() => {
    if (isOpen) {
      registerTour(
        "biblioteca-upload",
        "Subir Documento",
        bibliotecaUploadSteps,
        { onlyVisible: true },
      );
    }
    return () => unregisterTour("biblioteca-upload");
  }, [isOpen, registerTour, unregisterTour]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <FormDialogContent
        icon={UploadCloud}
        title={isMultiInitial ? "Subir documentos" : "Subir documento"}
        description={
          isMultiInitial
            ? "Despliegue cada archivo para revisar o editar su título, versión, clasificación y vigencia."
            : "El archivo queda como la primera versión del documento."
        }
        tourId="biblioteca-upload-title"
        className={isMultiInitial ? "sm:max-w-2xl" : "sm:max-w-xl"}
      >
        {/* El formulario vive dentro del diálogo: al cerrarlo se desmonta y
            la próxima vez que se abre parte limpio. */}
        <UploadForm
          company={company}
          onClose={onClose}
          onSuccess={onSuccess}
          onFoldersChanged={onFoldersChanged}
          departmentId={departmentId}
          folders={folders}
          currentFolderPath={currentFolderPath}
          initialEntries={resolvedInitialEntries}
          initialEmptyFolders={initialEmptyFolders}
        />
      </FormDialogContent>
    </Dialog>
  );
}

function UploadForm({
  company,
  onClose,
  onSuccess,
  onFoldersChanged,
  departmentId,
  folders,
  currentFolderPath,
  initialEntries,
  initialEmptyFolders,
}: {
  company: string;
  onClose: () => void;
  onSuccess: () => void;
  onFoldersChanged?: (departmentId: number) => Promise<void> | void;
  departmentId: number | null;
  folders: FolderNode[];
  currentFolderPath: string;
  initialEntries: DroppedFileEntry[];
  initialEmptyFolders: string[];
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const addMoreInputRef = useRef<HTMLInputElement>(null);
  const addFolderInputRef = useRef<HTMLInputElement>(null);
  const defaultFolder = currentFolderPath || ROOT;

  const [items, setItems] = useState<UploadItem[]>(() =>
    initialEntries.map((entry, i) =>
      makeItem(entry.file, i, defaultFolder, entry.relativeFolder),
    ),
  );
  const [emptyFolders, setEmptyFolders] = useState<string[]>(
    () => initialEmptyFolders,
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  // Al entrar con varios archivos despliega el primero por defecto; `""` indica
  // que el usuario contrajo explícitamente todos.
  const effectiveExpandedId =
    items.length > 1
      ? expandedId === ""
        ? null
        : expandedId !== null && items.some((it) => it.id === expandedId)
          ? expandedId
          : (items.find((it) => it.status !== "done")?.id ??
            items[0]?.id ??
            null)
      : null;

  const [saving, setSaving] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const libraryAdminUserIds = useLibraryAdminUserIds();
  const maxVideoMb = useLibraryMaxVideoMb();

  const isMulti = items.length > 1;
  const singleItem = items.length === 1 ? items[0] : undefined;

  const { isLibraryAdmin, userDepartmentId } = useMemo(() => {
    return {
      isLibraryAdmin: isUserLibraryAdmin(user, libraryAdminUserIds),
      userDepartmentId: user?.employee?.[0]?.department?.id ?? null,
    };
  }, [user, libraryAdminUserIds]);

  const departmentsQuery = useQuery({
    queryKey: ["library-departments-list", company],
    queryFn: async () => {
      const response = await axiosInstance.get(
        `/${company}/library/departments-list`,
      );
      return (response.data ?? []) as { id: number; name: string }[];
    },
    staleTime: 5 * 60_000,
  });

  // Misma clave y misma forma que la consulta de la página: se comparte.
  const categoriesQuery = useQuery({
    queryKey: ["library-categories", company],
    queryFn: async () => {
      const response = await axiosInstance.get(
        `/${company}/library/categories-list`,
      );
      return (response.data || []) as { id: number; name: string }[];
    },
  });

  const loadingData = departmentsQuery.isPending || categoriesQuery.isPending;

  const departments = useMemo(() => {
    const all = departmentsQuery.data ?? [];
    return !isLibraryAdmin && userDepartmentId
      ? all.filter((d) => Number(d.id) === Number(userDepartmentId))
      : all;
  }, [departmentsQuery.data, isLibraryAdmin, userDepartmentId]);

  // Sin elegir nada, el departamento abierto en la biblioteca o el único posible.
  const defaultDepartmentId = departments.some(
    (d) => Number(d.id) === Number(departmentId),
  )
    ? String(departmentId)
    : departments.length === 1
      ? String(departments[0].id)
      : "";
  const departmentLocked = !!departmentId || departments.length === 1;

  const departmentOptions = useMemo(
    () => departments.map((d) => ({ id: String(d.id), label: d.name })),
    [departments],
  );
  const categoryOptions = useMemo(
    () =>
      (categoriesQuery.data ?? []).map((c) => ({
        id: String(c.id),
        label: c.name,
      })),
    [categoriesQuery.data],
  );
  const folderOptions = useMemo(
    () => [
      { id: ROOT, label: "Raíz (sin carpeta)" },
      ...flattenFolders(folders),
    ],
    [folders],
  );

  const patchItem = (id: string, patch: Partial<UploadItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const handleSingleFileChange = (nextFile: File | undefined) => {
    if (!nextFile) {
      setItems([]);
      setEmptyFolders([]);
      return;
    }
    setItems((prev) => {
      const current = prev[0];
      if (!current) return [makeItem(nextFile, 0, defaultFolder)];
      const nextTitle =
        current.titleTouched && current.title.trim() !== ""
          ? current.title
          : titleFromFile(nextFile);
      return [
        {
          ...current,
          file: nextFile,
          title: nextTitle,
          status: "pending",
          progress: 0,
          error: undefined,
        },
      ];
    });
  };

  const appendEntries = (
    entries: DroppedFileEntry[],
    extraEmptyFolders: string[] = [],
    truncated = false,
  ) => {
    if (truncated) {
      toast.warning(
        `Se cargaron los primeros ${MAX_BATCH_FILES} archivos del lote (límite por subida).`,
      );
    }
    if (entries.length === 0) return;

    const valid: DroppedFileEntry[] = [];
    let firstProblem: string | null = null;
    for (const entry of entries) {
      const problem = fileProblem(entry.file, maxVideoMb);
      if (problem) {
        firstProblem ??= problem;
      } else {
        valid.push(entry);
      }
    }

    if (valid.length === 0) {
      if (firstProblem) toast.error(firstProblem);
      return;
    }

    const rejected = entries.length - valid.length;
    if (rejected > 0) {
      toast.warning(
        rejected === 1
          ? "Se omitió 1 archivo por formato o tamaño no permitido."
          : `Se omitieron ${rejected} archivos por formato o tamaño no permitido.`,
      );
    }

    setItems((prev) => {
      const remaining = Math.max(0, MAX_BATCH_FILES - prev.length);
      if (remaining === 0) {
        toast.warning(`Máximo ${MAX_BATCH_FILES} archivos por lote.`);
        return prev;
      }
      const slice = valid.slice(0, remaining);
      if (valid.length > remaining) {
        toast.warning(
          `Solo se agregaron ${remaining} archivos para no superar el límite de ${MAX_BATCH_FILES}.`,
        );
      }
      const added = slice.map((entry, idx) =>
        makeItem(
          entry.file,
          prev.length + idx,
          defaultFolder,
          entry.relativeFolder,
        ),
      );
      return [...prev, ...added];
    });

    if (extraEmptyFolders.length > 0) {
      setEmptyFolders((prev) =>
        Array.from(new Set([...prev, ...extraEmptyFolders])),
      );
    }
  };

  const appendFiles = (fileList: FileList | File[]) => {
    const entries = Array.from(fileList).map((file) => ({
      file,
      relativeFolder: "",
    }));
    appendEntries(entries);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (next.length === 0) setEmptyFolders([]);
      return next;
    });
    if (expandedId === id) setExpandedId(null);
  };

  const applyClassificationToOthers = (source: UploadItem) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === source.id || item.status === "done"
          ? item
          : {
              ...item,
              chosenDepartmentId: source.chosenDepartmentId,
              categoryId: source.categoryId,
              creatingCategory: source.creatingCategory,
              newCategoryName: source.newCategoryName,
              folderPath: source.folderPath,
            },
      ),
    );
    toast.success("Clasificación aplicada a los demás archivos");
  };

  const isItemValid = (item: UploadItem): boolean => {
    const deptId = item.chosenDepartmentId ?? defaultDepartmentId;
    const hasCategory = item.creatingCategory
      ? item.newCategoryName.trim() !== ""
      : item.categoryId !== "";
    return (
      item.title.trim() !== "" &&
      deptId !== "" &&
      hasCategory &&
      (!item.hasExpiry || item.expirationDate !== "")
    );
  };

  const pendingItems = items.filter((item) => item.status !== "done");
  const canSave =
    pendingItems.length > 0 && pendingItems.every(isItemValid) && !loadingData;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSave) return;

    const queue = [...items];
    let createdAnyCategory = false;
    let succeededCount = 0;
    let failedCount = 0;

    setSaving(true);
    try {
      // 1. Crear o reutilizar en lote las subcarpetas de una carpeta subida.
      const folderGroups = new Map<
        string,
        { deptId: number; basePath: string; paths: Set<string> }
      >();

      for (const item of queue) {
        if (item.status === "done" || !item.relativeFolder) continue;
        const deptId = Number(item.chosenDepartmentId ?? defaultDepartmentId);
        const basePath = item.folderPath || ROOT;
        const key = `${deptId}::${basePath}`;
        if (!folderGroups.has(key)) {
          folderGroups.set(key, { deptId, basePath, paths: new Set() });
        }
        folderGroups.get(key)!.paths.add(item.relativeFolder);
      }

      if (emptyFolders.length > 0 && defaultDepartmentId) {
        const deptId = Number(defaultDepartmentId);
        const key = `${deptId}::${defaultFolder}`;
        if (!folderGroups.has(key)) {
          folderGroups.set(key, {
            deptId,
            basePath: defaultFolder,
            paths: new Set(),
          });
        }
        for (const rel of emptyFolders) {
          folderGroups.get(key)!.paths.add(rel);
        }
      }

      const resolvedFolderMap = new Map<string, string>();
      const touchedFolderDepts = new Set<number>();

      for (const group of folderGroups.values()) {
        try {
          const res = await libraryService.ensureFolderPaths(company, {
            department_id: group.deptId,
            base_path: group.basePath,
            paths: Array.from(group.paths),
          });
          for (const [rel, fullPath] of Object.entries(
            res.resolved_paths ?? {},
          )) {
            resolvedFolderMap.set(
              `${group.deptId}::${group.basePath}::${rel}`,
              fullPath,
            );
          }
          if (res.created > 0) {
            touchedFolderDepts.add(group.deptId);
          }
        } catch (error) {
          notifyError(error, { action: "crear la estructura de carpetas" });
          return;
        }
      }

      for (const deptId of touchedFolderDepts) {
        if (onFoldersChanged) await onFoldersChanged(deptId);
      }

      for (let i = 0; i < queue.length; i++) {
        const current = queue[i];
        if (current.status === "done") continue;

        const deptId = current.chosenDepartmentId ?? defaultDepartmentId;
        const selectedDepartment = departments.find(
          (d) => String(d.id) === deptId,
        );

        const resolvedTargetFolder = current.relativeFolder
          ? (resolvedFolderMap.get(
              `${Number(deptId)}::${current.folderPath || ROOT}::${current.relativeFolder}`,
            ) ?? current.folderPath)
          : current.folderPath;

        setActiveIndex(i);
        setExpandedId(current.id);
        patchItem(current.id, {
          status: "uploading",
          progress: 0,
          error: undefined,
        });

        const data = new FormData();
        data.append("file", current.file);
        data.append("title", current.title.trim());
        data.append("department_id", deptId);
        data.append("department_name", selectedDepartment?.name ?? "");
        data.append(
          "category_id",
          current.creatingCategory ? "otro" : current.categoryId,
        );
        if (current.creatingCategory) {
          createdAnyCategory = true;
          data.append("new_category_name", current.newCategoryName.trim());
        }
        if (resolvedTargetFolder !== ROOT) {
          data.append("folder_path", resolvedTargetFolder);
        }
        if (current.versionLabel.trim()) {
          data.append("version_label", current.versionLabel.trim());
        }
        data.append("requires_expiry", current.hasExpiry ? "1" : "0");
        if (current.hasExpiry && current.expirationDate) {
          data.append("expiration_date", current.expirationDate);
        }

        try {
          const uploaded = await libraryService.uploadDocument(
            company,
            data,
            (percent) => patchItem(current.id, { progress: percent }),
          );

          if (isVideoFile(current.file) && uploaded?.id) {
            const thumb = await renderVideoThumbnailFromFile(
              current.file,
            ).catch(() => null);
            if (thumb) {
              await storeThumbnail(company, Number(uploaded.id), thumb);
            }
          }

          succeededCount += 1;
          patchItem(current.id, {
            status: "done",
            progress: 100,
            error: undefined,
          });
        } catch (error) {
          failedCount += 1;
          const message = describeApiError(error, {
            action: "guardar el documento",
          });
          patchItem(current.id, {
            status: "error",
            error: message.description || message.title,
          });
          if (!isMulti) {
            notifyError(error, { action: "guardar el documento" });
          }
        }
      }

      if (succeededCount > 0) {
        if (createdAnyCategory) {
          await queryClient.invalidateQueries({
            queryKey: ["library-categories", company],
          });
        }
        await queryClient.invalidateQueries({
          queryKey: ["library-storage-stats", company],
        });
        await onSuccess();
      }

      if (failedCount === 0) {
        toast.success(
          queue.length === 1
            ? "Documento subido"
            : `${queue.length} documentos subidos`,
        );
        onClose();
      } else if (isMulti) {
        toast.warning(
          succeededCount > 0
            ? `Se subieron ${succeededCount} de ${succeededCount + failedCount} documentos. Revise los que fallaron.`
            : "No se pudieron subir los documentos. Revise los errores marcados.",
        );
      }
    } finally {
      setSaving(false);
      setActiveIndex(null);
    }
  };

  const acceptAttr = [
    ...ACCEPTED_MIME_TYPES,
    ...ALLOWED_EXTENSIONS.map((ext) => `.${ext}`),
  ].join(",");

  const submitLabel = saving
    ? isMulti && activeIndex !== null
      ? `Subiendo ${activeIndex + 1} de ${items.length}...`
      : "Subiendo..."
    : isMulti
      ? `Guardar ${pendingItems.length} ${pendingItems.length === 1 ? "documento" : "documentos"}`
      : "Guardar documento";

  const sharedFieldProps = {
    saving,
    defaultDepartmentId,
    departmentLocked,
    departmentOptions,
    departmentsPending: departmentsQuery.isPending,
    categoryOptions,
    categoriesPending: categoriesQuery.isPending,
    foldersCount: folders.length,
    folderOptions,
    onPatch: patchItem,
    onApplyClassificationToOthers: applyClassificationToOthers,
  };

  return (
    <TooltipProvider delayDuration={300}>
      <ArticleFormShell
        onSubmit={handleSubmit}
        onCancel={onClose}
        busy={saving}
        canSave={canSave}
        submitLabel={submitLabel}
        submitIcon={<UploadCloud />}
        submitTourId="biblioteca-upload-save"
      >
        <input
          ref={addMoreInputRef}
          type="file"
          multiple
          accept={acceptAttr}
          className="hidden"
          disabled={saving}
          onChange={(event) => {
            if (event.target.files) appendFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <input
          ref={addFolderInputRef}
          type="file"
          multiple
          {...DIRECTORY_INPUT_PROPS}
          className="hidden"
          disabled={saving}
          onChange={(event) => {
            if (event.target.files) {
              const extracted = extractDirectoryInputFiles(event.target.files);
              appendEntries(
                extracted.files,
                extracted.emptyFolders,
                extracted.truncated,
              );
            }
            event.target.value = "";
          }}
        />

        {isMulti ? (
          <UploadBatchList
            items={items}
            effectiveExpandedId={effectiveExpandedId}
            onToggleExpand={setExpandedId}
            onOpenFolderPicker={() => addFolderInputRef.current?.click()}
            onOpenFilesPicker={() => addMoreInputRef.current?.click()}
            onDropEntries={appendEntries}
            isItemValid={isItemValid}
            onRemoveItem={removeItem}
            {...sharedFieldProps}
          />
        ) : (
          <>
            <PanelSection
              icon={FileUp}
              title="Archivo"
              compact
              action={
                <div className="flex items-center gap-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={saving}
                        aria-label="Subir carpeta"
                        onClick={() => addFolderInputRef.current?.click()}
                        className="h-7 gap-1 px-2 text-xs text-primary hover:text-primary"
                      >
                        <FolderUp className="size-3.5" />
                        <span className="max-sm:hidden">Subir carpeta</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent className="sm:hidden">
                      Subir carpeta
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={saving}
                        aria-label={
                          items.length > 0
                            ? "Agregar más archivos"
                            : "Seleccionar varios archivos"
                        }
                        onClick={() => addMoreInputRef.current?.click()}
                        className="h-7 gap-1 px-2 text-xs text-primary hover:text-primary"
                      >
                        <Plus className="size-3.5" />
                        <span className="max-sm:hidden">
                          {items.length > 0 ? "Agregar más" : "Varios archivos"}
                        </span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent className="sm:hidden">
                      {items.length > 0
                        ? "Agregar más archivos"
                        : "Seleccionar varios archivos"}
                    </TooltipContent>
                  </Tooltip>
                </div>
              }
            >
              <div
                data-tour="biblioteca-upload-dropzone"
                className="space-y-2.5"
              >
                <FilePickerField
                  file={singleItem?.file}
                  onChange={handleSingleFileChange}
                  acceptedTypes={ACCEPTED_MIME_TYPES}
                  acceptedExtensions={ALLOWED_EXTENSIONS}
                  typesLabel={TYPES_LABEL}
                  maxBytes={MAX_FILE_BYTES}
                  maxBytesForFile={(candidate) =>
                    maxBytesForLibraryFile(candidate, maxVideoMb)
                  }
                  limitLabel={`hasta 10 MB (videos hasta ${maxVideoMb} MB)`}
                  disabled={saving}
                  emptyLabel="Seleccionar archivo"
                />
                {saving && singleItem && singleItem.status === "uploading" && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {singleItem.progress >= 100
                          ? "Procesando y guardando en el servidor..."
                          : "Subiendo archivo..."}
                      </span>
                      <span className="font-medium tabular-nums">
                        {singleItem.progress} %
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary transition-all duration-150"
                        style={{ width: `${singleItem.progress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </PanelSection>

            {singleItem ? (
              <UploadItemFields
                item={singleItem}
                inAccordion={false}
                {...sharedFieldProps}
              />
            ) : (
              <PanelSection icon={FileText} title="Datos del documento" compact>
                <p className="text-sm text-muted-foreground">
                  Seleccione uno o varios archivos para completar su título,
                  versión, clasificación y vigencia.
                </p>
              </PanelSection>
            )}
          </>
        )}
      </ArticleFormShell>
    </TooltipProvider>
  );
}
