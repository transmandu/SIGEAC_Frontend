"use client";

import {
  CheckCircle2,
  ChevronRight,
  FileUp,
  FolderUp,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { PanelSection } from "@/components/forms/PanelSection";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { fileKindOf } from "@/lib/Library/document-info";
import {
  extractDroppedEntries,
  type DroppedFileEntry,
} from "@/lib/Library/folder-drop";
import { extensionOf } from "@/lib/Library/preview";
import { cn } from "@/lib/utils";
import { formatFileSize, type UploadItem } from "./upload-types";
import {
  UploadItemFields,
  type UploadItemFieldsSharedProps,
} from "./UploadItemFields";

interface UploadBatchListProps extends UploadItemFieldsSharedProps {
  items: UploadItem[];
  effectiveExpandedId: string | null;
  onToggleExpand: (id: string) => void;
  onOpenFolderPicker: () => void;
  onOpenFilesPicker: () => void;
  onDropEntries: (
    entries: DroppedFileEntry[],
    emptyFolders: string[],
    truncated: boolean,
  ) => void;
  isItemValid: (item: UploadItem) => boolean;
  onRemoveItem: (id: string) => void;
}

export function UploadBatchList({
  items,
  saving,
  effectiveExpandedId,
  onToggleExpand,
  onOpenFolderPicker,
  onOpenFilesPicker,
  onDropEntries,
  isItemValid,
  onRemoveItem,
  defaultDepartmentId,
  departmentLocked,
  departmentOptions,
  departmentsPending,
  categoryOptions,
  categoriesPending,
  foldersCount,
  folderOptions,
  onPatch,
  onApplyClassificationToOthers,
}: UploadBatchListProps) {
  return (
    <PanelSection
      icon={FileUp}
      title={`Archivos a subir (${items.length})`}
      flush
      action={
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={saving}
                aria-label="Subir carpeta"
                onClick={onOpenFolderPicker}
                className="h-7 gap-1 px-2 text-xs text-primary hover:text-primary"
              >
                <FolderUp className="size-3.5" />
                <span className="max-sm:hidden">Subir carpeta</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent className="sm:hidden">Subir carpeta</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={saving}
                aria-label="Agregar más archivos"
                onClick={onOpenFilesPicker}
                className="h-7 gap-1 px-2 text-xs text-primary hover:text-primary"
              >
                <Plus className="size-3.5" />
                <span className="max-sm:hidden">Agregar más</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent className="sm:hidden">
              Agregar más archivos
            </TooltipContent>
          </Tooltip>
        </div>
      }
    >
      <div
        data-tour="biblioteca-upload-dropzone"
        className="divide-y divide-border/60"
        onDragOver={(e) => {
          if (!saving && e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
          }
        }}
        onDrop={async (e) => {
          if (saving || !e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          const extracted = await extractDroppedEntries(e.dataTransfer);
          onDropEntries(
            extracted.files,
            extracted.emptyFolders,
            extracted.truncated,
          );
        }}
      >
        {items.map((item) => {
          const ext = extensionOf(item.file.name);
          const kind = fileKindOf(ext);
          const KindIcon = kind.icon;
          const open = effectiveExpandedId === item.id;
          const valid = isItemValid(item);
          const locked = saving || item.status === "done";

          return (
            <div key={item.id}>
              <div className="flex items-center gap-2 px-3 py-2.5 transition-colors hover:bg-muted/30">
                <button
                  type="button"
                  onClick={() => onToggleExpand(open ? "" : item.id)}
                  aria-expanded={open}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left outline-none"
                >
                  <ChevronRight
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
                      open && "rotate-90 text-primary",
                    )}
                  />
                  <div
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-lg",
                      kind.iconClass,
                    )}
                  >
                    <KindIcon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {item.title.trim() || item.file.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.file.name} · {formatFileSize(item.file.size)}
                      {item.relativeFolder
                        ? ` · ${item.relativeFolder.replace(/\//g, " / ")}`
                        : ""}
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  {item.status === "done" ? (
                    <TagBadge tone="emerald">
                      <CheckCircle2 className="mr-1 size-3" />
                      Subido
                    </TagBadge>
                  ) : item.status === "uploading" ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary tabular-nums">
                      <Loader2 className="size-3.5 animate-spin" />
                      {item.progress >= 100
                        ? "Procesando..."
                        : `${item.progress} %`}
                    </span>
                  ) : item.status === "error" ? (
                    <TagBadge tone="rose">Error</TagBadge>
                  ) : valid ? (
                    <TagBadge tone="emerald">Listo</TagBadge>
                  ) : (
                    <TagBadge tone="amber">Faltan datos</TagBadge>
                  )}

                  {!locked && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Quitar ${item.file.name}`}
                          className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        >
                          <X className="size-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>Quitar archivo</TooltipContent>
                    </Tooltip>
                  )}
                </div>
              </div>

              {item.status === "uploading" && (
                <div className="px-4 pb-2">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all duration-150"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </div>
              )}

              {item.status === "error" && item.error && (
                <p className="px-4 pb-2 text-xs text-destructive">
                  {item.error}
                </p>
              )}

              {open && (
                <div className="border-t border-border/60 bg-muted/20 p-3 sm:p-4">
                  <UploadItemFields
                    item={item}
                    inAccordion
                    saving={saving}
                    defaultDepartmentId={defaultDepartmentId}
                    departmentLocked={departmentLocked}
                    departmentOptions={departmentOptions}
                    departmentsPending={departmentsPending}
                    categoryOptions={categoryOptions}
                    categoriesPending={categoriesPending}
                    foldersCount={foldersCount}
                    folderOptions={folderOptions}
                    onPatch={onPatch}
                    onApplyClassificationToOthers={
                      onApplyClassificationToOthers
                    }
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </PanelSection>
  );
}
