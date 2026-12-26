"use client";

import {
  Download,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import {
  canPreviewInBrowser,
  isImageExtension,
  isVideoExtension,
  normalizeExtension,
} from "@/lib/Library/preview";
import type { SharedFolderContent } from "@/lib/libraryService";

const docIconFor = (ext?: string | null) => {
  const clean = normalizeExtension(ext);
  if (isVideoExtension(clean)) return FileVideo;
  if (isImageExtension(clean)) return ImageIcon;
  if (clean === "xls" || clean === "xlsx" || clean === "ods")
    return FileSpreadsheet;
  return FileText;
};

interface SharedFolderFileListProps {
  documents: SharedFolderContent["documents"];
  hasSubfolders: boolean;
  readOnly: boolean;
  openingId: number | null;
  onOpenDocument: (id: number, title: string, fileType: string | null) => void;
}

export function SharedFolderFileList({
  documents,
  hasSubfolders,
  readOnly,
  openingId,
  onOpenDocument,
}: SharedFolderFileListProps) {
  if (documents.length === 0) {
    if (hasSubfolders) return null;
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        No hay documentos en esta carpeta
      </p>
    );
  }

  return (
    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      {documents.map((doc) => {
        const ext = normalizeExtension(doc.file_type);
        const previewable = canPreviewInBrowser(ext);
        const Icon = docIconFor(ext);

        return (
          <button
            key={doc.id}
            type="button"
            onClick={() => onOpenDocument(doc.id, doc.title, doc.file_type)}
            disabled={openingId === doc.id}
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
                {!previewable && !readOnly && (
                  <span className="text-emerald-600 dark:text-emerald-400">
                    Toca para descargar
                  </span>
                )}
              </div>
            </div>

            {openingId === doc.id ? (
              <Loader2 className="size-4 shrink-0 animate-spin text-emerald-600 dark:text-emerald-400" />
            ) : !previewable && !readOnly ? (
              <Download className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
