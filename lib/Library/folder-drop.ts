/**
 * Extracción recursiva de carpetas y archivos soltados (Drag & Drop con
 * `webkitGetAsEntry`) o elegidos mediante `<input webkitdirectory />`.
 */

export interface DroppedFileEntry {
  file: File;
  /** Ruta relativa de subcarpetas (ej. "Capacitacion/Videos"), o "" si es archivo suelto. */
  relativeFolder: string;
}

export interface FolderExtractionResult {
  files: DroppedFileEntry[];
  /** Subcarpetas vacías que igualmente conviene crear para conservar la estructura. */
  emptyFolders: string[];
  /** Verdadero si se alcanzó el tope de seguridad por lote. */
  truncated: boolean;
}

export const MAX_BATCH_FILES = 100;
export const MAX_FOLDER_DEPTH = 10;

const IGNORED_SYSTEM_FILES = new Set([
  ".ds_store",
  "thumbs.db",
  "desktop.ini",
]);

const isIgnoredSystemFile = (name: string): boolean => {
  const lower = name.trim().toLowerCase();
  return (
    lower === "" ||
    IGNORED_SYSTEM_FILES.has(lower) ||
    lower.startsWith("._")
  );
};

// Tipos mínimos de la API FileSystemEntry del navegador (Chrome, Edge, Firefox, Safari).
interface FsEntry {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
}

interface FsFileEntry extends FsEntry {
  isFile: true;
  file: (
    success: (file: File) => void,
    error?: (err: DOMException) => void,
  ) => void;
}

interface FsDirectoryReader {
  readEntries: (
    success: (entries: FsEntry[]) => void,
    error?: (err: DOMException) => void,
  ) => void;
}

interface FsDirectoryEntry extends FsEntry {
  isDirectory: true;
  createReader: () => FsDirectoryReader;
}

const readFileEntry = (entry: FsFileEntry): Promise<File | null> =>
  new Promise((resolve) => {
    entry.file(
      (file) => resolve(file),
      () => resolve(null),
    );
  });

/**
 * Chrome devuelve como máximo 100 entradas por llamada a `readEntries()`:
 * hay que iterar hasta recibir un arreglo vacío.
 */
const readAllDirectoryEntries = async (
  dir: FsDirectoryEntry,
): Promise<FsEntry[]> => {
  const reader = dir.createReader();
  const all: FsEntry[] = [];

  while (true) {
    const batch = await new Promise<FsEntry[]>((resolve) => {
      reader.readEntries(
        (entries) => resolve(entries),
        () => resolve([]),
      );
    });
    if (batch.length === 0) break;
    all.push(...batch);
  }

  return all;
};

/**
 * Recorre todos los archivos y carpetas soltados en un evento `drop`.
 */
export async function extractDroppedEntries(
  dataTransfer: DataTransfer,
): Promise<FolderExtractionResult> {
  const items = Array.from(dataTransfer.items ?? []);
  const rootEntries: FsEntry[] = [];

  for (const item of items) {
    if (item.kind !== "file") continue;
    const withEntry = item as DataTransferItem & {
      webkitGetAsEntry?: () => FsEntry | null;
    };
    const entry = withEntry.webkitGetAsEntry?.();
    if (entry) rootEntries.push(entry);
  }

  // Fallback para navegadores sin `webkitGetAsEntry`.
  if (rootEntries.length === 0) {
    const rawFiles = Array.from(dataTransfer.files ?? []).filter(
      (f) => !isIgnoredSystemFile(f.name),
    );
    const truncated = rawFiles.length > MAX_BATCH_FILES;
    return {
      files: rawFiles.slice(0, MAX_BATCH_FILES).map((file) => ({
        file,
        relativeFolder: "",
      })),
      emptyFolders: [],
      truncated,
    };
  }

  const files: DroppedFileEntry[] = [];
  const emptyFolders: string[] = [];
  let truncated = false;

  const walk = async (
    entry: FsEntry,
    parentFolder: string,
    depth: number,
  ): Promise<void> => {
    if (files.length >= MAX_BATCH_FILES) {
      truncated = true;
      return;
    }

    if (entry.isFile) {
      if (isIgnoredSystemFile(entry.name)) return;
      const file = await readFileEntry(entry as FsFileEntry);
      if (file) {
        files.push({ file, relativeFolder: parentFolder });
      }
      return;
    }

    if (entry.isDirectory) {
      if (depth >= MAX_FOLDER_DEPTH) {
        truncated = true;
        return;
      }

      const folderName = entry.name.trim();
      if (!folderName || folderName.startsWith(".")) return;

      const currentFolder = parentFolder
        ? `${parentFolder}/${folderName}`
        : folderName;

      const children = await readAllDirectoryEntries(entry as FsDirectoryEntry);
      const beforeFiles = files.length;
      const beforeEmpty = emptyFolders.length;

      for (const child of children) {
        if (files.length >= MAX_BATCH_FILES) {
          truncated = true;
          break;
        }
        await walk(child, currentFolder, depth + 1);
      }

      // Si la carpeta no aportó archivos ni subcarpetas vacías, la conservamos.
      if (
        files.length === beforeFiles &&
        emptyFolders.length === beforeEmpty &&
        !truncated
      ) {
        emptyFolders.push(currentFolder);
      }
    }
  };

  for (const entry of rootEntries) {
    if (files.length >= MAX_BATCH_FILES) {
      truncated = true;
      break;
    }
    await walk(entry, "", 0);
  }

  return { files, emptyFolders, truncated };
}

/**
 * Extrae archivos con su ruta relativa desde `<input type="file" webkitdirectory />`.
 */
export function extractDirectoryInputFiles(
  fileList: FileList | File[],
): FolderExtractionResult {
  const all = Array.from(fileList).filter((f) => !isIgnoredSystemFile(f.name));
  const truncated = all.length > MAX_BATCH_FILES;
  const slice = all.slice(0, MAX_BATCH_FILES);

  const files: DroppedFileEntry[] = slice.map((file) => {
    const rel = (
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ?? ""
    ).replace(/\\/g, "/");
    const parts = rel.split("/").filter(Boolean);
    // El último segmento es el nombre del archivo; lo anterior son las carpetas.
    const relativeFolder =
      parts.length > 1 ? parts.slice(0, -1).join("/") : "";
    return { file, relativeFolder };
  });

  return { files, emptyFolders: [], truncated };
}
