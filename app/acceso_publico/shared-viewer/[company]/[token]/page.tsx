"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Loader2,
  ShieldCheck,
  Lock,
  Frown,
  RotateCcw,
  Download,
  FileText,
} from "lucide-react";
import { SecurePdfViewer } from "@/components/library/SecurePdfViewer";
import { Button } from "@/components/ui/button";

import {
  buildDownloadName,
  canPreviewInBrowser,
  isImageExtension,
  isVideoExtension,
  normalizeExtension,
} from "@/lib/Library/preview";
import libraryService from "@/lib/libraryService";
import { notifyError } from "@/lib/notify-error";

export default function PublicNativeViewerPage() {
  const params = useParams();
  const { resolvedTheme } = useTheme();
  const company = params.company as string;
  const token = params.token as string;
  const pdfTheme = resolvedTheme === "dark" ? "dark" : "light";

  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileType, setFileType] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [readOnly, setReadOnly] = useState<boolean>(true);
  const [docTitle, setDocTitle] = useState<string>("");
  const activeUrlRef = useRef<string | null>(null);

  // --- 🛡️ BLOQUEO DE SEGURIDAD AMPLIADO (PERMITE SUBRAYAR, NIEGA COPIAR/CORTAR) ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isControl = e.ctrlKey || e.metaKey;

      // Bloqueamos Ctrl+S (guardar), P (imprimir), U (ver código), C (copiar), X (cortar)
      const forbiddenKeys = ["s", "p", "u", "c", "x"];
      if (isControl && forbiddenKeys.includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };

    const handleCopyCut = (e: ClipboardEvent) => {
      e.preventDefault();

      if (e.clipboardData) {
        e.clipboardData.setData(
          "text/plain",
          "⚠️ Contenido Protegido por SIGEAC Library",
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("copy", handleCopyCut);
    window.addEventListener("cut", handleCopyCut);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("copy", handleCopyCut);
      window.removeEventListener("cut", handleCopyCut);
    };
  }, []);

  const triggerDownload = useCallback(
    async (title: string, ext: string | null) => {
      setDownloading(true);
      try {
        const blobUrl = await libraryService.downloadSharedFile(company, token);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = buildDownloadName(title, ext);
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      } catch (err: any) {
        notifyError(err, { action: "descargar el documento" });
      } finally {
        setDownloading(false);
      }
    },
    [company, token],
  );

  // --- FUNCIÓN DE CARGA ---
  const loadFile = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError(null);

    try {
      const info = await libraryService.getSharedInfo(company, token);

      if (!info?.found) {
        setError(
          "El enlace no es válido o el documento ya no está disponible.",
        );
        return;
      }

      if (info.not_yet_active) {
        setError("Este enlace aún no está vigente.");
        return;
      }

      if (info.expired) {
        setError("Este enlace ha expirado.");
        return;
      }

      const isReadOnly =
        info.read_only === true ||
        info.read_only === "1" ||
        info.read_only === 1;
      const title = info.title || "";
      const ext = normalizeExtension(info.file_type) || null;

      setReadOnly(isReadOnly);
      setDocTitle(title);
      setFileType(ext);

      // Archivos que el navegador no previsualiza (Word, Excel, PowerPoint, etc.):
      // no se pasan a pdf.js; si permite descarga se descarga directamente.
      if (!canPreviewInBrowser(ext)) {
        if (!isReadOnly) {
          void triggerDownload(title, ext);
        }
        return;
      }

      // Videos: streaming directo desde el endpoint público (soporta Range/R2)
      // sin descargar todo el archivo a memoria como Blob.
      if (isVideoExtension(ext)) {
        if (activeUrlRef.current?.startsWith("blob:")) {
          URL.revokeObjectURL(activeUrlRef.current);
        }
        const streamUrl = libraryService.getSharedStreamUrl(company, token);
        activeUrlRef.current = streamUrl;
        setFileUrl(streamUrl);
        return;
      }

      const fileUrlResult = await libraryService.getFileBlob(company, token);

      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
      }

      activeUrlRef.current = fileUrlResult;
      setFileUrl(fileUrlResult);
    } catch {
      setError(
        "No pudimos validar este documento. Es posible que el enlace haya expirado o no sea válido.",
      );
    } finally {
      setLoading(false);
    }
  }, [company, token, triggerDownload]);

  const handleDownload = () => triggerDownload(docTitle, fileType);

  const hasLoaded = useRef(false);

  useEffect(() => {
    if (hasLoaded.current) return;
    hasLoaded.current = true;

    loadFile();

    return () => {
      if (activeUrlRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(activeUrlRef.current);
      }
      activeUrlRef.current = null;
      setFileUrl(null);
    };
  }, [loadFile]);

  const nonPreviewable = !loading && !error && !canPreviewInBrowser(fileType);

  return (
    <div
      className="flex h-[calc(100dvh-3.5rem)] w-full flex-col overflow-hidden bg-background text-foreground select-text"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* HEADER */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-500/10 sm:size-10">
            <ShieldCheck className="size-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold leading-tight text-foreground">
              {docTitle || "Visualizador seguro"}
            </h3>
            <p className="truncate text-xs text-muted-foreground">
              Transmisión protegida por SIGEAC
            </p>
          </div>
        </div>

        {!readOnly && !loading && !error && (
          <Button
            type="button"
            size="sm"
            disabled={downloading}
            onClick={handleDownload}
            aria-label="Descargar documento"
            className="shrink-0 gap-1.5 max-sm:h-9 max-sm:px-2.5"
          >
            {downloading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            <span className="max-sm:hidden">Descargar</span>
          </Button>
        )}
      </header>

      {/* ÁREA DE CONTENIDO */}
      <main className="relative flex-1 overflow-hidden bg-muted/30">
        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background">
            <Loader2 className="size-8 animate-spin text-emerald-600 dark:text-emerald-400" />
            <p className="mt-4 px-4 text-center text-sm text-muted-foreground">
              Cargando el documento...
            </p>
          </div>
        )}

        {error ? (
          <div className="flex h-full flex-col items-center justify-center bg-background p-6 text-center sm:p-8">
            <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-amber-500/10">
              <Frown className="size-7 text-amber-600 dark:text-amber-400" />
            </div>
            <h2 className="mb-2 text-lg font-semibold text-foreground">
              No se pudo cargar el documento
            </h2>
            <p className="mb-8 max-w-md text-sm text-muted-foreground">
              {error}
            </p>
            <Button
              type="button"
              onClick={loadFile}
              className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <RotateCcw className="size-4" />
              Reintentar
            </Button>
          </div>
        ) : nonPreviewable ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center sm:p-8">
            <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-emerald-500/10">
              <FileText className="size-7 text-emerald-600 dark:text-emerald-400" />
            </div>
            {fileType && (
              <span className="mb-2 rounded-md bg-muted px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-foreground/80">
                .{fileType}
              </span>
            )}
            <h2 className="mb-2 max-w-md text-base font-semibold text-foreground wrap-anywhere sm:text-lg">
              {docTitle || "Documento"}
            </h2>
            {readOnly ? (
              <p className="max-w-md text-sm text-muted-foreground">
                Este formato de archivo no tiene vista previa en el navegador y
                el enlace está configurado en solo lectura. Solicite un enlace
                con descarga habilitada para abrirlo.
              </p>
            ) : (
              <>
                <p className="mb-6 max-w-md text-sm text-muted-foreground">
                  Este formato no se puede previsualizar en el navegador. Si la
                  descarga no comenzó automáticamente, pulsa el botón de abajo.
                </p>
                <Button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownload}
                  className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700 max-sm:h-11 max-sm:w-full max-sm:max-w-xs"
                >
                  {downloading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Download className="size-4" />
                  )}
                  Descargar archivo
                </Button>
              </>
            )}
          </div>
        ) : fileUrl ? (
          isVideoExtension(fileType) ? (
            <div className="flex h-full w-full items-center justify-center bg-black/95 p-2 sm:p-4">
              <video
                key={fileUrl}
                src={fileUrl}
                controls
                autoPlay
                controlsList={readOnly ? "nodownload" : undefined}
                disablePictureInPicture={readOnly}
                playsInline
                preload="auto"
                onError={() =>
                  setError(
                    "No se pudo reproducir el video. Verifique su conexión o si el enlace sigue vigente.",
                  )
                }
                onContextMenu={(e) => e.preventDefault()}
                className="max-h-full max-w-full rounded-lg bg-black shadow-lg outline-none"
              />
            </div>
          ) : isImageExtension(fileType) ? (
            <div className="flex h-full w-full items-center justify-center overflow-auto p-3 sm:p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl}
                alt={docTitle || "Documento"}
                className="max-h-full max-w-full rounded-lg border border-border object-contain shadow-md"
              />
            </div>
          ) : (
            <div className="h-full w-full">
              <SecurePdfViewer fileUrl={fileUrl} theme={pdfTheme} />
            </div>
          )
        ) : null}
      </main>

      <footer className="flex shrink-0 items-center justify-center border-t border-border bg-card px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="size-3" />© SIGEAC Digital Library - 2026
        </div>
      </footer>
    </div>
  );
}
