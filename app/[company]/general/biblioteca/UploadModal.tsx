"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  CopyCheck,
  FileText,
  FileUp,
  Folder,
  FolderUp,
  Loader2,
  Plus,
  Tags,
  UploadCloud,
  X,
} from "lucide-react";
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
import { fileKindOf } from "@/lib/Library/document-info";
import { extensionOf } from "@/lib/Library/preview";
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
  extractDroppedEntries,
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
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { OptionCombobox } from "@/components/forms/general/OptionCombobox";
import {
  PanelSection,
  PanelStaticLabel,
  SwitchRow,
} from "@/components/forms/PanelSection";
import { DateField } from "@/components/misc/DateField";
import { FilePickerField } from "@/components/misc/FilePickerField";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface UploadModalProps {
  company: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  /** Se llama cuando la subida creó carpetas nuevas en un departamento. */
  onFoldersChanged?: (departmentId: number) => Promise<void> | void;
  departmentId: number | null;
  folders: FolderNode[];
  /** Carpeta que se está viendo: es el destino por defecto ("" = raíz). */
  currentFolderPath?: string;
  /** Archivo suelto soltado sobre el panel (compatibilidad). */
  initialFile?: File | null;
  /** Uno o varios archivos soltados sobre el panel (compatibilidad). */
  initialFiles?: File[];
  /** Archivos con su ruta relativa de subcarpeta (soporta subida de carpetas). */
  initialEntries?: DroppedFileEntry[];
  /** Subcarpetas vacías dentro de una carpeta soltada. */
  initialEmptyFolders?: string[];
}

interface UploadItem {
  id: string;
  file: File;
  /** Subcarpeta relativa a crear/reutilizar bajo `folderPath` (ej. "Capacitacion/Videos"). */
  relativeFolder: string;
  title: string;
  titleTouched: boolean;
  versionLabel: string;
  chosenDepartmentId: string | null;
  categoryId: string;
  creatingCategory: boolean;
  newCategoryName: string;
  folderPath: string;
  hasExpiry: boolean;
  expirationDate: string;
  status: "pending" | "uploading" | "done" | "error";
  progress: number;
  error?: string;
}

const ROOT = "/";

/** Nombre base del archivo sin extensión, acotado al máximo del título. */
const titleFromFile = (candidate?: File | null): string => {
  if (!candidate) return "";
  const base = candidate.name.replace(/\.[^/.]+$/, "").trim();
  return (base || candidate.name.trim()).slice(0, 255);
};

const formatFileSize = (bytes: number): string =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

const makeItem = (
  file: File,
  index: number,
  defaultFolder: string,
  relativeFolder = "",
): UploadItem => ({
  id: `${file.name}-${file.size}-${file.lastModified}-${index}-${Math.random().toString(36).slice(2, 7)}`,
  file,
  relativeFolder,
  title: titleFromFile(file),
  titleTouched: false,
  versionLabel: "",
  chosenDepartmentId: null,
  categoryId: "",
  creatingCategory: false,
  newCategoryName: "",
  folderPath: defaultFolder || ROOT,
  hasExpiry: false,
  expirationDate: "",
  status: "pending",
  progress: 0,
});

const flattenFolders = (
  nodes: FolderNode[],
  prefix = "",
): { id: string; label: string }[] =>
  nodes.flatMap((node) => [
    { id: node.path, label: `${prefix}${node.name}` },
    ...flattenFolders(node.children, `${prefix}${node.name} / `),
  ]);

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

const DIRECTORY_INPUT_PROPS = {
  webkitdirectory: "",
  directory: "",
} as React.InputHTMLAttributes<HTMLInputElement>;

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
    pendingItems.length > 0 &&
    pendingItems.every(isItemValid) &&
    !loadingData;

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

  const renderItemFields = (item: UploadItem, inAccordion: boolean) => {
    const locked = saving || item.status === "done";
    const selectedDept = item.chosenDepartmentId ?? defaultDepartmentId;
    const hasCategory = item.creatingCategory
      ? item.newCategoryName.trim() !== ""
      : item.categoryId !== "";

    return (
      <div className="space-y-4">
        <PanelSection icon={FileText} title="Datos del documento" compact>
          <div className="space-y-4">
            <div data-tour={!inAccordion ? "biblioteca-upload-name" : undefined}>
              <PanelStaticLabel>Nombre del documento *</PanelStaticLabel>
              <Input
                value={item.title}
                onChange={(event) => {
                  const value = event.target.value;
                  patchItem(item.id, {
                    title: value,
                    titleTouched: value.trim() !== "",
                  });
                }}
                placeholder="Ej. Manual de mantenimiento 2026"
                maxLength={255}
                disabled={locked}
                className={fieldClass}
              />
            </div>

            <div
              data-tour={!inAccordion ? "biblioteca-upload-version" : undefined}
            >
              <PanelStaticLabel>Etiqueta de versión</PanelStaticLabel>
              <Input
                value={item.versionLabel}
                onChange={(event) =>
                  patchItem(item.id, { versionLabel: event.target.value })
                }
                placeholder="Ej. Rev A, Borrador, Final"
                maxLength={100}
                disabled={locked}
                className={fieldClass}
              />
            </div>
          </div>
        </PanelSection>

        <PanelSection
          icon={Tags}
          title="Clasificación"
          compact
          action={
            inAccordion && !locked && hasCategory ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => applyClassificationToOthers(item)}
                className="h-7 gap-1 px-2 text-xs text-primary hover:text-primary"
              >
                <CopyCheck className="size-3.5" />
                Aplicar a todos
              </Button>
            ) : undefined
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div
              data-tour={!inAccordion ? "biblioteca-upload-depto" : undefined}
            >
              <PanelStaticLabel>Departamento *</PanelStaticLabel>
              <OptionCombobox
                value={selectedDept}
                onChange={(val) =>
                  patchItem(item.id, { chosenDepartmentId: val })
                }
                options={departmentOptions}
                placeholder="Seleccione..."
                loading={departmentsQuery.isPending}
                disabled={departmentLocked || locked}
              />
            </div>

            <div
              data-tour={
                !inAccordion ? "biblioteca-upload-categoria" : undefined
              }
            >
              <PanelStaticLabel>Categoría *</PanelStaticLabel>
              {item.creatingCategory ? (
                <div className="space-y-1.5">
                  <Input
                    value={item.newCategoryName}
                    onChange={(event) =>
                      patchItem(item.id, {
                        newCategoryName: event.target.value,
                      })
                    }
                    placeholder="Nombre de la categoría"
                    maxLength={100}
                    autoFocus
                    disabled={locked}
                    className={fieldClass}
                  />
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    disabled={locked}
                    className="h-auto p-0 text-[13px]"
                    onClick={() =>
                      patchItem(item.id, { creatingCategory: false })
                    }
                  >
                    Elegir una existente
                  </Button>
                </div>
              ) : (
                <OptionCombobox
                  value={item.categoryId}
                  onChange={(val) => patchItem(item.id, { categoryId: val })}
                  options={categoryOptions}
                  placeholder="Seleccione..."
                  searchPlaceholder="Buscar categoría..."
                  loading={categoriesQuery.isPending}
                  createLabel="Nueva categoría"
                  onCreate={() =>
                    patchItem(item.id, { creatingCategory: true })
                  }
                  disabled={locked}
                />
              )}
            </div>
          </div>

          {(folders.length > 0 || item.relativeFolder !== "") && (
            <div
              className="mt-4 space-y-2"
              data-tour={!inAccordion ? "biblioteca-upload-carpeta" : undefined}
            >
              {folders.length > 0 && (
                <div>
                  <PanelStaticLabel>
                    {item.relativeFolder
                      ? "Carpeta base"
                      : "Carpeta destino"}
                  </PanelStaticLabel>
                  <OptionCombobox
                    value={item.folderPath}
                    onChange={(val) => patchItem(item.id, { folderPath: val })}
                    options={folderOptions}
                    searchPlaceholder="Buscar carpeta..."
                    disabled={locked}
                  />
                </div>
              )}

              {item.relativeFolder !== "" && (
                <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2 text-slate-700 dark:text-slate-300">
                    <Folder className="size-3.5 shrink-0 text-primary" />
                    <span className="truncate">
                      Subcarpeta:{" "}
                      <span className="font-medium">
                        {item.relativeFolder.replace(/\//g, " / ")}
                      </span>
                    </span>
                  </div>
                  {!locked && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() =>
                            patchItem(item.id, { relativeFolder: "" })
                          }
                          aria-label="Quitar subcarpeta automática"
                          className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <X className="size-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        Guardar directo en la carpeta base sin subcarpeta
                      </TooltipContent>
                    </Tooltip>
                  )}
                </div>
              )}
            </div>
          )}
        </PanelSection>

        <PanelSection icon={CalendarClock} title="Vigencia" compact>
          <div
            className="space-y-4"
            data-tour={!inAccordion ? "biblioteca-upload-vigencia" : undefined}
          >
            <SwitchRow
              id={`library-upload-expiry-${item.id}`}
              checked={item.hasExpiry}
              onCheckedChange={(checked) =>
                patchItem(item.id, {
                  hasExpiry: checked,
                  expirationDate: checked ? item.expirationDate : "",
                })
              }
              label="El documento vence"
              description="Si no vence, queda registrado como permanente."
              disabled={locked}
            />

            {item.hasExpiry && (
              <div>
                <PanelStaticLabel>Fecha de vencimiento *</PanelStaticLabel>
                <DateField
                  value={item.expirationDate}
                  onChange={(val) =>
                    patchItem(item.id, { expirationDate: val })
                  }
                  disabled={locked}
                />
              </div>
            )}
          </div>
        </PanelSection>
      </div>
    );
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
          <PanelSection
            icon={FileUp}
            title={`Archivos a subir (${items.length})`}
            flush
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
                      aria-label="Agregar más archivos"
                      onClick={() => addMoreInputRef.current?.click()}
                      className="h-7 gap-1 px-2 text-xs text-primary hover:text-primary"
                    >
                      <Plus className="size-3.5" />
                      <span className="max-sm:hidden">Agregar más</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="sm:hidden">
                    Agregar más archivos
                  </TooltipContent>
                </Tooltip>
              </div>
            }
          >
            <div
              data-tour="biblioteca-upload-dropzone"
              className="divide-y divide-border/60"
              onDragOver={(e) => {
                if (!saving && e.dataTransfer.types.includes("Files")) {
                  e.preventDefault();
                }
              }}
              onDrop={async (e) => {
                if (saving || !e.dataTransfer.types.includes("Files")) return;
                e.preventDefault();
                const extracted = await extractDroppedEntries(e.dataTransfer);
                appendEntries(
                  extracted.files,
                  extracted.emptyFolders,
                  extracted.truncated,
                );
              }}
            >
              {items.map((item) => {
                const ext = extensionOf(item.file.name);
                const kind = fileKindOf(ext);
                const KindIcon = kind.icon;
                const open = effectiveExpandedId === item.id;
                const valid = isItemValid(item);
                const locked = saving || item.status === "done";

                return (
                  <div key={item.id}>
                    <div className="flex items-center gap-2 px-3 py-2.5 transition-colors hover:bg-muted/30">
                      <button
                        type="button"
                        onClick={() => setExpandedId(open ? "" : item.id)}
                        aria-expanded={open}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left outline-none"
                      >
                        <ChevronRight
                          className={cn(
                            "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
                            open && "rotate-90 text-primary",
                          )}
                        />
                        <div
                          className={cn(
                            "grid size-8 shrink-0 place-items-center rounded-lg",
                            kind.iconClass,
                          )}
                        >
                          <KindIcon className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {item.title.trim() || item.file.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.file.name} · {formatFileSize(item.file.size)}
                            {item.relativeFolder
                              ? ` · ${item.relativeFolder.replace(/\//g, " / ")}`
                              : ""}
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.status === "done" ? (
                          <TagBadge tone="emerald">
                            <CheckCircle2 className="mr-1 size-3" />
                            Subido
                          </TagBadge>
                        ) : item.status === "uploading" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary tabular-nums">
                            <Loader2 className="size-3.5 animate-spin" />
                            {item.progress >= 100
                              ? "Procesando..."
                              : `${item.progress} %`}
                          </span>
                        ) : item.status === "error" ? (
                          <TagBadge tone="rose">Error</TagBadge>
                        ) : valid ? (
                          <TagBadge tone="emerald">Listo</TagBadge>
                        ) : (
                          <TagBadge tone="amber">Faltan datos</TagBadge>
                        )}

                        {!locked && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                onClick={() => removeItem(item.id)}
                                aria-label={`Quitar ${item.file.name}`}
                                className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                              >
                                <X className="size-4" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>Quitar archivo</TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </div>

                    {item.status === "uploading" && (
                      <div className="px-4 pb-2">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full bg-primary transition-all duration-150"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {item.status === "error" && item.error && (
                      <p className="px-4 pb-2 text-xs text-destructive">
                        {item.error}
                      </p>
                    )}

                    {open && (
                      <div className="border-t border-border/60 bg-muted/20 p-3 sm:p-4">
                        {renderItemFields(item, true)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </PanelSection>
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
              renderItemFields(singleItem, false)
            ) : (
              <PanelSection
                icon={FileText}
                title="Datos del documento"
                compact
              >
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
