import type { InputHTMLAttributes } from "react";
import type { DroppedFileEntry } from "@/lib/Library/folder-drop";
import type { FolderNode } from "@/lib/libraryService";

export interface UploadModalProps {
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

export interface UploadItem {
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

export interface SelectOption {
  id: string;
  label: string;
}

export const ROOT = "/";

export const DIRECTORY_INPUT_PROPS = {
  webkitdirectory: "",
  directory: "",
} as InputHTMLAttributes<HTMLInputElement>;

/** Nombre base del archivo sin extensión, acotado al máximo del título. */
export const titleFromFile = (candidate?: File | null): string => {
  if (!candidate) return "";
  const base = candidate.name.replace(/\.[^/.]+$/, "").trim();
  return (base || candidate.name.trim()).slice(0, 255);
};

export const formatFileSize = (bytes: number): string =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export const makeItem = (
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

export const flattenFolders = (
  nodes: FolderNode[],
  prefix = "",
): SelectOption[] =>
  nodes.flatMap((node) => [
    { id: node.path, label: `${prefix}${node.name}` },
    ...flattenFolders(node.children, `${prefix}${node.name} / `),
  ]);
