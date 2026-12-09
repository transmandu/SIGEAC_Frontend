/** Qué archivos admite la biblioteca al subir (el servidor aplica las mismas reglas). */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const DEFAULT_MAX_VIDEO_MB = 200;
export const DEFAULT_MAX_VIDEO_BYTES = DEFAULT_MAX_VIDEO_MB * 1024 * 1024;

export const VIDEO_EXTENSIONS = ["mp4", "webm", "mov", "m4v"] as const;

export const ALLOWED_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xlsx",
  "xls",
  "ppt",
  "pptx",
  "odt",
  "ods",
  "odp",
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  ...VIDEO_EXTENSIONS,
];

/**
 * Tipos MIME que acepta el selector. SVG queda fuera a propósito: servido en
 * línea puede ejecutar scripts.
 */
export const ACCEPTED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.oasis.opendocument.text",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.presentation",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
];

/** Cómo se nombran los formatos admitidos en pantalla. */
export const TYPES_LABEL = "PDF, Office, LibreOffice, imagen o video";

export function isVideoFile(file: File): boolean {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return (
    file.type.startsWith("video/") ||
    (VIDEO_EXTENSIONS as readonly string[]).includes(ext)
  );
}

export function maxBytesForLibraryFile(
  file: File,
  maxVideoMb: number = DEFAULT_MAX_VIDEO_MB,
): number {
  return isVideoFile(file) ? maxVideoMb * 1024 * 1024 : MAX_FILE_BYTES;
}

/** Mensaje de por qué no sirve el archivo, o `null` si es válido. */
export function fileProblem(
  file: File,
  maxVideoMb: number = DEFAULT_MAX_VIDEO_MB,
): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return "Solo se permiten archivos PDF, Office (Word, Excel o PowerPoint), LibreOffice, imágenes (JPG, PNG, WEBP o GIF) o videos (MP4, WEBM, MOV o M4V).";
  }

  const limit = maxBytesForLibraryFile(file, maxVideoMb);
  if (file.size > limit) {
    const label = isVideoFile(file) ? `${maxVideoMb} MB` : "10 MB";
    return `El archivo supera los ${label} permitidos.`;
  }

  return null;
}
