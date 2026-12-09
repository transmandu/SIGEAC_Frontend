"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  Frown,
  Image as ImageIcon,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { SecurePdfViewer } from "@/components/library/SecurePdfViewer";
import { Button } from "@/components/ui/button";
import {
  buildDownloadName,
  canPreviewInBrowser,
  isImageExtension,
  isVideoExtension,
  normalizeExtension,
} from "@/lib/Library/preview";
import libraryService, {
  FolderNode,
  SharedFolderContent,
} from "@/lib/libraryService";
import { notifyError } from "@/lib/notify-error";

function findNode(nodes: FolderNode[], path: string): FolderNode | null {
  for (const node of nodes) {
    if (node.path === path) return node;
    const found = findNode(node.children, path);
    if (found) return found;
  }
  return null;
}

/** Carpeta compartida por enlace: se recorre y se leen sus documentos, sin cuenta. */
export default function PublicSharedFolderPage() {
  const params = useParams();
  const { resolvedTheme } = useTheme();
  const company = params.company as string;
  const token = params.token as string;
  const pdfTheme = resolvedTheme === "dark" ? "dark" : "light";

  const [content, setContent] = useState<SharedFolderContent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPath, setCurrentPath] = useState<string | null>(null);
  const [viewing, setViewing] = useState<{
    id: number;
    title: string;
    fileType: string | null;
    url: string;
  } | null>(null);
  const [opening, setOpening] = useState<number | null>(null);
  const activeUrl = useRef<string | null>(null);
  const loaded = useRef(false);

  // Mismo bloqueo que el visor de documentos: no se copia el contenido.
  useEffect(() => {
    const block = (e: ClipboardEvent) => {
      e.preventDefault();
      e.clipboardData?.setData(
        "text/plain",
        "⚠️ Contenido Protegido por SIGEAC Library",
      );
    };
    window.addEventListener("copy", block);
    window.addEventListener("cut", block);
    return () => {
      window.removeEventListener("copy", block);
      window.removeEventListener("cut", block);
    };
  }, []);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    libraryService
      .getSharedFolderContent(company, token)
      .then((data) => {
        setContent(data);
        setCurrentPath(data.root_path);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));

    return () => {
      if (activeUrl.current?.startsWith("blob:")) {
        URL.revokeObjectURL(activeUrl.current);
      }
    };
  }, [company, token]);

  const subfolders = useMemo(() => {
    if (!content || !currentPath) return [];
    if (currentPath === content.root_path) return content.folders;
    return findNode(content.folders, currentPath)?.children ?? [];
  }, [content, currentPath]);

  const documents = useMemo(
    () =>
      content && currentPath
        ? content.documents.filter((d) => d.folder_paths.includes(currentPath))
        : [],
    [content, currentPath],
  );

  const goUp = () => {
    if (!content || !currentPath || currentPath === content.root_path) return;
    const parent = currentPath.slice(0, currentPath.lastIndexOf("/"));
    setCurrentPath(
      parent.length >= content.root_path.length ? parent : content.root_path,
    );
  };

  const triggerDownload = async (
    id: number,
    title: string,
    fileType: string | null,
  ) => {
    const url = await libraryService.getSharedFolderDocumentBlob(
      company,
      token,
      id,
      true,
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = buildDownloadName(title, fileType);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const openDocument = async (
    id: number,
    title: string,
    fileType: string | null,
  ) => {
    const ext = normalizeExtension(fileType);

    // Archivos de Office / no previsualizables: nunca se envían al visor PDF.
    if (!canPreviewInBrowser(ext)) {
      if (content?.read_only) {
        toast.info(
          `Los archivos .${ext.toUpperCase()} no tienen vista previa en el navegador y este enlace es de solo lectura.`,
        );
        return;
      }

      setOpening(id);
      try {
        await triggerDownload(id, title, fileType);
        toast.success("Descargando archivo...");
      } catch (err) {
        notifyError(err, { action: "descargar el documento" });
      } finally {
        setOpening(null);
      }
      return;
    }

    // Videos: streaming directo sin descargar el archivo completo en RAM.
    if (isVideoExtension(ext)) {
      if (activeUrl.current?.startsWith("blob:")) {
        URL.revokeObjectURL(activeUrl.current);
      }
      const streamUrl = libraryService.getSharedFolderDocumentStreamUrl(
        company,
        token,
        id,
      );
      activeUrl.current = streamUrl;
      setViewing({ id, title, fileType, url: streamUrl });
      return;
    }

    setOpening(id);
    try {
      const url = await libraryService.getSharedFolderDocumentBlob(
        company,
        token,
        id,
      );
      if (activeUrl.current?.startsWith("blob:")) {
        URL.revokeObjectURL(activeUrl.current);
      }
      activeUrl.current = url;
      setViewing({ id, title, fileType, url });
    } catch (err) {
      notifyError(err, { action: "abrir el documento" });
    } finally {
      setOpening(null);
    }
  };

  const download = async () => {
    if (!viewing) return;
    try {
      await triggerDownload(viewing.id, viewing.title, viewing.fileType);
    } catch (err) {
      notifyError(err, { action: "descargar el documento" });
    }
  };

  const breadcrumb =
    content && currentPath
      ? currentPath
          .slice(content.root_path.lastIndexOf("/"))
          .replace(/\//g, " › ")
          .replace(/^ › /, "")
      : "";

  const docIconFor = (ext?: string | null) => {
    const clean = normalizeExtension(ext);
    if (isVideoExtension(clean)) return FileVideo;
    if (isImageExtension(clean)) return ImageIcon;
    if (clean === "xls" || clean === "xlsx" || clean === "ods")
      return FileSpreadsheet;
    return FileText;
  };

  return (
    <div
      className="flex h-[calc(100dvh-3.5rem)] w-full flex-col overflow-hidden bg-background text-foreground select-text"
      onContextMenu={(e) => e.preventDefault()}
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-500/10 sm:size-10">
            <ShieldCheck className="size-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold leading-tight text-foreground">
              {viewing
                ? viewing.title
                : (content?.title ?? "Carpeta compartida")}
            </h3>
            <p className="truncate text-xs text-muted-foreground">
              {viewing && content?.title
                ? content.title
                : "Transmisión protegida por SIGEAC"}
            </p>
          </div>
        </div>

        {viewing && (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!content?.read_only && (
              <Button
                type="button"
                size="sm"
                onClick={download}
                aria-label="Descargar documento"
                className="gap-1.5 max-sm:h-9 max-sm:px-2.5"
              >
                <Download className="size-4" />
                <span className="max-sm:hidden">Descargar</span>
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setViewing(null)}
              aria-label="Volver a la carpeta"
              className="gap-1.5 max-sm:h-9 max-sm:px-2.5"
            >
              <ArrowLeft className="size-4" />
              <span>Volver</span>
            </Button>
          </div>
        )}
      </header>

      <main className="relative flex-1 overflow-hidden bg-muted/30">
        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <Loader2 className="size-8 animate-spin text-emerald-600 dark:text-emerald-400" />
            <p className="text-sm text-muted-foreground">Cargando carpeta...</p>
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center sm:p-8">
            <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-amber-500/10">
              <Frown className="size-7 text-amber-600 dark:text-amber-400" />
            </div>
            <h2 className="mb-2 text-lg font-semibold text-foreground">
              No se pudo abrir la carpeta
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">{error}</p>
          </div>
        ) : viewing ? (
          isVideoExtension(viewing.fileType) ? (
            <div className="flex h-full w-full items-center justify-center bg-black/95 p-2 sm:p-4">
              <video
                key={viewing.url}
                src={viewing.url}
                controls
                autoPlay
                controlsList={content?.read_only ? "nodownload" : undefined}
                disablePictureInPicture={content?.read_only}
                playsInline
                preload="auto"
                onError={() => {
                  toast.error(
                    "No se pudo reproducir el video. Verifique si el enlace sigue vigente.",
                  );
                  setViewing(null);
                }}
                onContextMenu={(e) => e.preventDefault()}
                className="max-h-full max-w-full rounded-lg bg-black shadow-lg outline-none"
              />
            </div>
          ) : isImageExtension(viewing.fileType) ? (
            <div className="flex h-full w-full items-center justify-center overflow-auto p-3 sm:p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={viewing.url}
                alt={viewing.title}
                className="max-h-full max-w-full rounded-lg border border-border object-contain shadow-md"
              />
            </div>
          ) : (
            <div className="h-full w-full">
              <SecurePdfViewer fileUrl={viewing.url} theme={pdfTheme} />
            </div>
          )
        ) : (
          <div className="h-full overflow-y-auto overscroll-contain p-3 sm:p-6">
            <div className="mx-auto max-w-4xl space-y-5">
              <div className="flex items-center gap-2.5">
                {content && currentPath !== content.root_path && (
                  <button
                    type="button"
                    onClick={goUp}
                    aria-label="Subir un nivel"
                    className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-accent"
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                )}
                <p className="min-w-0 text-xs text-muted-foreground wrap-anywhere sm:text-sm">
                  {breadcrumb}
                </p>
              </div>

              {subfolders.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {subfolders.map((folder) => (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setCurrentPath(folder.path)}
                      className="flex min-h-12 items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-left shadow-xs transition-colors hover:border-emerald-500/50 hover:bg-accent/50 active:bg-accent"
                    >
                      <Folder className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span className="truncate text-sm font-semibold text-foreground">
                        {folder.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {documents.length > 0 ? (
                <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                  {documents.map((doc) => {
                    const ext = normalizeExtension(doc.file_type);
                    const previewable = canPreviewInBrowser(ext);
                    const Icon = docIconFor(ext);

                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() =>
                          openDocument(doc.id, doc.title, doc.file_type)
                        }
                        disabled={opening === doc.id}
                        className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-accent/50 active:bg-accent disabled:opacity-60 sm:px-4"
                      >
                        <Icon className="size-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {doc.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                            {ext && (
                              <span className="rounded bg-muted px-1.5 py-0.5 font-medium uppercase tracking-wide text-foreground/80">
                                {ext}
                              </span>
                            )}
                            {doc.version && (
                              <span className="tabular-nums text-muted-foreground">
                                {doc.version}
                              </span>
                            )}
                            {!previewable && !content?.read_only && (
                              <span className="text-emerald-600 dark:text-emerald-400">
                                Toca para descargar
                              </span>
                            )}
                          </div>
                        </div>

                        {opening === doc.id ? (
                          <Loader2 className="size-4 shrink-0 animate-spin text-emerald-600 dark:text-emerald-400" />
                        ) : !previewable && !content?.read_only ? (
                          <Download className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : (
                subfolders.length === 0 && (
                  <p className="py-16 text-center text-sm text-muted-foreground">
                    No hay documentos en esta carpeta
                  </p>
                )
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="flex shrink-0 items-center justify-center border-t border-border bg-card px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="size-3" />© SIGEAC Digital Library - 2026
        </div>
      </footer>
    </div>
  );
}
