/**
 * El visor de la biblioteca muestra PDF, imágenes, videos y documentos de
 * Office/LibreOffice (el servidor convierte estos últimos a PDF cacheado con
 * LibreOffice al abrirlos).
 */
const OFFICE_EXTENSIONS = new Set([
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "odt",
  "ods",
  "odp",
]);

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v"]);

export const NO_PREVIEW_MESSAGE =
  "Este formato de archivo no tiene vista previa en el navegador. Descárguelo para abrirlo.";

export const normalizeExtension = (ext?: string | null): string =>
  String(ext ?? "")
    .trim()
    .replace(/^\./, "")
    .toLowerCase();

export const extensionOf = (path?: string | null): string =>
  String(path ?? "")
    .split(".")
    .pop()
    ?.toLowerCase() ?? "";

export const isOfficeExtension = (extension?: string | null): boolean =>
  OFFICE_EXTENSIONS.has(normalizeExtension(extension));

export const isPdfExtension = (extension?: string | null): boolean =>
  normalizeExtension(extension) === "pdf";

export const isImageExtension = (extension?: string | null): boolean =>
  IMAGE_EXTENSIONS.has(normalizeExtension(extension));

export const isVideoExtension = (extension?: string | null): boolean =>
  VIDEO_EXTENSIONS.has(normalizeExtension(extension));

/**
 * Indica si el archivo se puede mostrar en el visor del navegador (PDF, imagen,
 * video o documento de Office/LibreOffice convertido a PDF en el servidor).
 * Sin extensión conocida se intenta como PDF por compatibilidad con enlaces heredados.
 */
export const canPreviewInBrowser = (extension?: string | null): boolean => {
  const clean = normalizeExtension(extension);
  return (
    !clean ||
    isPdfExtension(clean) ||
    isImageExtension(clean) ||
    isVideoExtension(clean) ||
    isOfficeExtension(clean)
  );
};

export const hasNoPreview = (extension?: string | null): boolean =>
  !canPreviewInBrowser(extension);

export const buildDownloadName = (
  title: string,
  extension?: string | null,
): string => {
  const clean = normalizeExtension(extension);
  const safeTitle = title.trim() || "documento";
  if (!clean) return safeTitle;
  return safeTitle.toLowerCase().endsWith(`.${clean}`)
    ? safeTitle
    : `${safeTitle}.${clean}`;
};
