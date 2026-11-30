/** Qué archivos admite la biblioteca al subir (el servidor aplica las mismas reglas). */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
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
];

/** Cómo se nombran los formatos admitidos en pantalla. */
export const TYPES_LABEL = "PDF, Office, LibreOffice o imagen";

/** Mensaje de por qué no sirve el archivo, o `null` si es válido. */
export function fileProblem(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return "Solo se permiten archivos PDF, Office (Word, Excel o PowerPoint), LibreOffice o imágenes (JPG, PNG, WEBP o GIF).";
  }

  if (file.size > MAX_FILE_BYTES) {
    return "El archivo supera los 10 MB permitidos.";
  }

  return null;
}
