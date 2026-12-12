"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Loader2, ShieldCheck, Lock, Frown, RotateCcw } from "lucide-react";
import { SecurePdfViewer } from "@/components/library/SecurePdfViewer";
import { Button } from "@/components/ui/button";
import { useBlobUrlLoader } from "@/hooks/useBlobUrlLoader";

interface SecureFileViewerProps {
  isOpen: boolean;
  onClose: () => void;
  /** Título breve mostrado en el header del visor (p. ej. nombre del documento). */
  title?: string;
  /** Resuelve el archivo a mostrar como una Object URL de blob. */
  fetchBlobUrl: () => Promise<string>;
  /**
   * Resuelve una URL directa de streaming (p. ej. para videos MP4/WEBM con
   * soporte de Range sin descargar el archivo entero en RAM).
   */
  fetchStreamUrl?: () => Promise<string>;
  /**
   * Renderiza el blob como imagen en vez de PDF. Necesario donde se aceptan
   * adjuntos jpg/png (documentación de artículos): el visor de PDF no los
   * puede montar.
   */
  isImage?: boolean;
  /** Renderiza el archivo como video en streaming nativo (`<video>`). */
  isVideo?: boolean;
  /**
   * Qué se está viendo. Si cambia con el visor abierto se vuelve a cargar;
   * sin él, "abierto" es la única identidad y el archivo se pide una vez.
   */
  signature?: string;
  /** Marcas del recorrido guiado de cada zona del visor. */
  tour?: { title?: string; close?: string; toolbar?: string; footer?: string };
}

const LOAD_ERROR =
  "No pudimos establecer una conexión segura para cargar este documento.";

/**
 * Visor seguro de documentos (fork genérico de components/library/SecureVisualizer,
 * desacoplado de libraryService): recibe cómo resolver el blob en vez de asumir
 * el endpoint de la Biblioteca, para poder reutilizarse en otros módulos.
 */
export default function SecureFileViewer(props: SecureFileViewerProps) {
  if (!props.isOpen) return null;
  return <SecureFileViewerModal {...props} />;
}

function SecureFileViewerModal({
  isOpen,
  onClose,
  title,
  fetchBlobUrl,
  fetchStreamUrl,
  isImage,
  isVideo,
  signature = "open",
  tour,
}: SecureFileViewerProps) {
  const [currentTheme, setCurrentTheme] = useState<"light" | "dark">("dark");
  // La detección queda ligada a la URL que la produjo: al cambiar de archivo
  // deja de valer sin tener que reiniciarla desde un efecto.
  const [detected, setDetected] = useState<{
    url: string;
    kind: "image" | "video";
  } | null>(null);
  const [streamState, setStreamState] = useState<{
    signature: string;
    url: string | null;
    failed: boolean;
    attempt: number;
  }>({ signature: "", url: null, failed: false, attempt: 0 });
  const [streamRetryCount, setStreamRetryCount] = useState(0);
  const [failedVideoUrl, setFailedVideoUrl] = useState<string | null>(null);

  const useDirectStream = Boolean(isVideo && fetchStreamUrl);

  const {
    url: blobUrl,
    loading: blobLoading,
    failed: blobFailed,
    retry: retryBlob,
  } = useBlobUrlLoader(
    fetchBlobUrl,
    isOpen && !useDirectStream ? signature : null,
  );

  useEffect(() => {
    if (!isOpen || !useDirectStream || !fetchStreamUrl) return;
    let cancelled = false;
    const key = `${signature}|${streamRetryCount}`;

    fetchStreamUrl()
      .then((resolvedUrl) => {
        if (!cancelled) {
          setStreamState({
            signature: key,
            url: resolvedUrl,
            failed: false,
            attempt: streamRetryCount,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStreamState({
            signature: key,
            url: null,
            failed: true,
            attempt: streamRetryCount,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, useDirectStream, fetchStreamUrl, signature, streamRetryCount]);

  const currentStreamKey = `${signature}|${streamRetryCount}`;
  const streamReady = streamState.signature === currentStreamKey;
  const fileUrl = useDirectStream
    ? streamReady
      ? streamState.url
      : null
    : blobUrl;
  const loading = useDirectStream ? !streamReady : blobLoading;
  const videoFailed = Boolean(fileUrl && failedVideoUrl === fileUrl);
  const failed =
    videoFailed ||
    (useDirectStream ? streamReady && streamState.failed : blobFailed);
  const retry = useDirectStream
    ? () => {
        setFailedVideoUrl(null);
        setStreamRetryCount((n) => n + 1);
      }
    : () => {
        setFailedVideoUrl(null);
        retryBlob();
      };
  const error = failed ? LOAD_ERROR : null;

  useEffect(() => {
    if (!fileUrl || isImage || isVideo || useDirectStream) return;

    let cancelled = false;
    fetch(fileUrl)
      .then((res) => res.blob())
      .then((blob) => {
        if (cancelled) return;
        if (blob.type.startsWith("image/")) {
          setDetected({ url: fileUrl, kind: "image" });
        } else if (blob.type.startsWith("video/")) {
          setDetected({ url: fileUrl, kind: "video" });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [fileUrl, isImage, isVideo, useDirectStream]);

  const showAsVideo =
    Boolean(isVideo) ||
    (!!fileUrl && detected?.url === fileUrl && detected.kind === "video");
  const showAsImage =
    !showAsVideo &&
    (Boolean(isImage) ||
      (!!fileUrl && detected?.url === fileUrl && detected.kind === "image"));

  useEffect(() => {
    const updateTheme = () => {
      const isDark = document.documentElement.classList.contains("dark");
      setCurrentTheme(isDark ? "dark" : "light");
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  // Cuando el visor se abre desde dentro de un Dialog de Radix, ese Dialog
  // sigue montado: su overlay oscurece el visor por encima y su lock de scroll
  // impide desplazar el documento. Se neutraliza mientras dura el preview.
  useEffect(() => {
    if (!isOpen) return;

    const hidden = Array.from(
      document.querySelectorAll<HTMLElement>("[data-dialog-overlay]"),
    );

    hidden.forEach((el) => {
      el.style.display = "none";
    });

    // Radix reaplica su lock en el body mientras el diálogo sigue abierto, así
    // que aquí hace falta `important` para poder scrollear el documento.
    const previousOverflow = document.body.style.overflow;
    const previousPointerEvents = document.body.style.pointerEvents;
    document.body.style.setProperty("overflow", "auto", "important");
    document.body.style.setProperty("pointer-events", "auto", "important");

    return () => {
      hidden.forEach((el) => {
        el.style.display = "";
      });
      document.body.style.removeProperty("overflow");
      document.body.style.removeProperty("pointer-events");

      // Solo restaurar el bloqueo del body si sigue abierto un Dialog modal debajo.
      // Cuando el visor se abre desde un DropdownMenu o ContextMenu de Radix, ese menú
      // aún tenía `pointer-events: none` en el body al montarse el visor y ya cerró al
      // salir; restaurar `previousPointerEvents` dejaría toda la app inclickeable.
      const hasOpenModalDialog = !!document.querySelector(
        '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]',
      );
      if (hasOpenModalDialog) {
        if (previousOverflow) document.body.style.overflow = previousOverflow;
        if (previousPointerEvents) {
          document.body.style.pointerEvents = previousPointerEvents;
        }
      }
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isControl = e.ctrlKey || e.metaKey;
      const forbiddenKeys = ["s", "p", "u", "c"];
      if (isControl && forbiddenKeys.includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };

    // En captura y frenando la propagación: si el visor está encima de un
    // diálogo, Escape cierra solo el visor y no también lo que tiene debajo.
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      window.addEventListener("keydown", handleEscape, true);
      window.addEventListener("copy", handleCopy);
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keydown", handleEscape, true);
      window.removeEventListener("copy", handleCopy);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Al portal del body: montado dentro del layout, cualquier ancestro con
  // transform/filter convierte el `fixed` en relativo a ese ancestro y el
  // visor sale recortado por el sidebar/navbar en vez de cubrir la pantalla.
  return createPortal(
    // pointer-events-auto: si el visor se abre encima de un dialog modal de
    // Radix, este pone pointer-events:none en el body; sin re-activarlos aquí,
    // el visor queda visible pero inclickeable (no se puede cerrar).
    <div
      // El visor vive en el portal del body, fuera del DialogContent: sin
      // frenar la propagación, cada clic le llega al Dialog padre como "click
      // fuera" y lo cierra por debajo del visor.
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className={`pointer-events-auto fixed inset-0 z-200 flex items-center justify-center p-0 sm:p-2 md:p-6 ${
        currentTheme === "dark" ? "bg-black/95" : "bg-slate-900/40"
      }`}
    >
      <div
        className={`relative flex h-full w-full max-w-7xl flex-col overflow-hidden border shadow-2xl max-sm:rounded-none sm:rounded-xl ${
          currentTheme === "dark"
            ? "bg-[#111214] border-gray-800"
            : "bg-white border-gray-300"
        }`}
      >
        {/* HEADER */}
        <div
          className={`flex items-center justify-between border-b px-4 py-3 max-sm:pt-[max(0.75rem,env(safe-area-inset-top))] ${currentTheme === "dark" ? "bg-[#1a1c1e] border-gray-800" : "bg-gray-50 border-gray-200"}`}
        >
          <div className="flex items-center gap-3" data-tour={tour?.title}>
            <div className="grid size-10 place-items-center rounded-xl bg-emerald-500/10">
              <ShieldCheck className="size-5 text-emerald-500" />
            </div>
            <div>
              <h3
                className={`text-sm font-semibold leading-tight ${currentTheme === "dark" ? "text-white" : "text-slate-900"}`}
              >
                {title ?? "Visualizador Seguro"}
              </h3>
              <p className="text-xs text-gray-500">Transmisión protegida</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar visor"
            data-tour={tour?.close}
            className="grid size-10 place-items-center rounded-xl text-gray-500 transition-colors hover:bg-red-500/10 hover:text-red-500"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* ÁREA DE CONTENIDO */}
        <div
          className="flex-1 overflow-hidden relative select-text"
          onContextMenu={(e) => e.preventDefault()}
        >
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-inherit z-10">
              <Loader2 className="size-8 animate-spin text-emerald-500" />
              <p className="mt-4 px-4 text-center text-sm text-gray-500">
                Estableciendo conexión segura...
              </p>
            </div>
          )}

          {error ? (
            <div className="flex h-full flex-col items-center justify-center bg-inherit p-8 text-center">
              <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-amber-500/10">
                <Frown className="size-7 text-amber-500" />
              </div>
              <h2
                className={`mb-2 text-lg font-semibold ${currentTheme === "dark" ? "text-white" : "text-gray-900"}`}
              >
                {showAsVideo
                  ? "No se pudo reproducir el video"
                  : "No se pudo cargar el documento"}
              </h2>
              <p className="mb-8 max-w-md text-sm text-gray-500">{error}</p>

              <div className="flex w-full max-w-sm flex-col justify-center gap-3 sm:flex-row">
                <Button
                  type="button"
                  onClick={retry}
                  className="w-full gap-2 bg-emerald-600 hover:bg-emerald-700 sm:w-auto"
                >
                  <RotateCcw className="size-4" />
                  Reintentar
                </Button>
                <Button
                  type="button"
                  onClick={onClose}
                  variant="outline"
                  className="w-full border-gray-500 sm:w-auto"
                >
                  Cerrar visor
                </Button>
              </div>
            </div>
          ) : (
            fileUrl && (
              <div className="absolute inset-0">
                {showAsVideo ? (
                  <div className="flex h-full w-full items-center justify-center bg-black/95 p-2 sm:p-4">
                    <video
                      key={fileUrl}
                      src={fileUrl}
                      controls
                      autoPlay
                      controlsList="nodownload"
                      disablePictureInPicture
                      playsInline
                      preload="auto"
                      onError={() => setFailedVideoUrl(fileUrl)}
                      onContextMenu={(e) => e.preventDefault()}
                      className="max-h-full max-w-full rounded-lg bg-black shadow-lg outline-none"
                    />
                  </div>
                ) : showAsImage ? (
                  <div className="flex h-full w-full items-center justify-center overflow-auto p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={fileUrl}
                      alt={title ?? "Documento"}
                      draggable={false}
                      className="max-h-full max-w-full object-contain select-none"
                    />
                  </div>
                ) : (
                  <SecurePdfViewer
                    fileUrl={fileUrl}
                    theme={currentTheme}
                    toolbarTour={tour?.toolbar}
                  />
                )}
              </div>
            )
          )}
        </div>

        {/* FOOTER */}
        <div
          data-tour={tour?.footer}
          className={`flex items-center justify-center border-t px-3 py-2.5 max-sm:pb-[max(0.625rem,env(safe-area-inset-bottom))] ${currentTheme === "dark" ? "bg-[#1a1c1e] border-gray-800" : "bg-gray-50 border-gray-200"}`}
        >
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Lock className="size-3" />© SIGEAC Digital Library - 2026
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
