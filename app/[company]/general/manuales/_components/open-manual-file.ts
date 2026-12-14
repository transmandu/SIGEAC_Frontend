import axiosInstance from "@/lib/axios";
import { notifyBlobError } from "@/lib/notify-error";

/**
 * Descarga y abre el archivo digital del manual en una pestaña nueva usando
 * la sesión autenticada de Sanctum (los archivos viven en almacenamiento
 * privado por compañía). Si el navegador bloquea la pestaña emergente tras el
 * `await` (p. ej. Safari/iOS), cae limpiamente a descarga directa.
 */
export async function openManualFile(company: string, manualId: number) {
  try {
    const response = await axiosInstance.get(
      `/${company}/maintenance-catalog-manuals/${manualId}/file`,
      { responseType: "blob" },
    );
    const url = URL.createObjectURL(response.data);
    const opened = window.open(url, "_blank", "noopener,noreferrer");

    if (!opened) {
      const link = document.createElement("a");
      link.href = url;
      link.download = `manual-${manualId}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    }

    // Da margen al navegador para cargar el blob antes de liberar memoria.
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    await notifyBlobError(error, { action: "abrir el archivo del manual" });
  }
}
