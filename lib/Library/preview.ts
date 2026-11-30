/**
 * El visor de la biblioteca sabe mostrar PDF e imágenes. La biblioteca también
 * guarda documentos de Word, Excel y LibreOffice, que se descargan pero no se
 * previsualizan: mandarlos al visor terminaba en
 * «No se pudo leer el documento».
 */
const NO_PREVIEW_EXTENSIONS = [
  "doc",
  "docx",
  "xls",
  "xlsx",
  "odt",
  "ods",
  "odp",
];

export const NO_PREVIEW_MESSAGE =
  "Los documentos de Word, Excel y LibreOffice no tienen vista previa. Descárgalo para abrirlo.";

export const extensionOf = (path?: string | null): string =>
  String(path ?? "")
    .split(".")
    .pop()
    ?.toLowerCase() ?? "";

export const hasNoPreview = (extension?: string | null): boolean =>
  NO_PREVIEW_EXTENSIONS.includes(String(extension ?? "").toLowerCase());
