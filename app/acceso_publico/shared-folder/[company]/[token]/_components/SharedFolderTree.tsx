"use client";

import { ArrowLeft, Folder } from "lucide-react";
import type { FolderNode } from "@/lib/libraryService";

export function findNode(nodes: FolderNode[], path: string): FolderNode | null {
  for (const node of nodes) {
    if (node.path === path) return node;
    const found = findNode(node.children, path);
    if (found) return found;
  }
  return null;
}

interface SharedFolderTreeProps {
  breadcrumb: string;
  canGoUp: boolean;
  onGoUp: () => void;
  subfolders: FolderNode[];
  onSelectFolder: (path: string) => void;
}

export function SharedFolderTree({
  breadcrumb,
  canGoUp,
  onGoUp,
  subfolders,
  onSelectFolder,
}: SharedFolderTreeProps) {
  return (
    <>
      <div className="flex items-center gap-2.5">
        {canGoUp && (
          <button
            type="button"
            onClick={onGoUp}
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
              onClick={() => onSelectFolder(folder.path)}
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
    </>
  );
}
