"use client";

import { FolderOpen, FolderPlus, X } from "lucide-react";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import FolderTree, {
  DepartmentFolderGroup,
} from "@/components/library/FolderTree";
import QuickAccessNav, {
  type QuickAccess,
} from "@/components/library/QuickAccessNav";
import type { FolderNode } from "@/lib/libraryService";
import { TreeSkeleton } from "./biblioteca-helpers";

interface FolderSidebarContentProps {
  loading: boolean;
  trashOpen: boolean;
  quickAccess: QuickAccess | null;
  onQuickAccessChange: (value: QuickAccess) => void;
  quickAccessCounts: {
    favorites: number;
    recents: number;
  };
  departmentFolders: DepartmentFolderGroup[];
  isMultiDept: boolean;
  selectedDeptName: string | null;
  selectedFolderPath: string | null;
  onSelectFolder: (folderPath: string, departmentName: string) => void;
  onRename: (
    node: FolderNode,
    departmentId: number,
    departmentName: string,
  ) => void;
  onDelete: (
    node: FolderNode,
    departmentId: number,
    departmentName: string,
  ) => void;
  onAccess: (
    node: FolderNode,
    departmentId: number,
    departmentName: string,
  ) => void;
  onShare: (
    node: FolderNode,
    departmentId: number,
    departmentName: string,
  ) => void;
  onDropDocument: (
    documentIds: number[],
    folderPath: string,
    departmentId: number,
    departmentName: string,
    navigate?: boolean,
  ) => void;
  onToggleDept: (deptId: number) => void;
  loadingDeptIds: number[];
  canManage: boolean;
  companySlug: string;
  onCloseMobile: () => void;
  onCreateFolder: () => void;
}

export function FolderSidebarContent({
  loading,
  trashOpen,
  quickAccess,
  onQuickAccessChange,
  quickAccessCounts,
  departmentFolders,
  isMultiDept,
  selectedDeptName,
  selectedFolderPath,
  onSelectFolder,
  onRename,
  onDelete,
  onAccess,
  onShare,
  onDropDocument,
  onToggleDept,
  loadingDeptIds,
  canManage,
  companySlug,
  onCloseMobile,
  onCreateFolder,
}: FolderSidebarContentProps) {
  return (
    <>
      <div
        className="flex shrink-0 items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2"
        data-tour="biblioteca-carpetas-header"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <FolderOpen className="size-4 shrink-0 text-muted-foreground" />
          <h2 className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
            Carpetas
          </h2>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Cerrar carpetas"
          className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted lg:hidden"
        >
          <X className="size-4" />
        </button>
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2"
        data-tour="biblioteca-folder-tree"
      >
        {loading ? (
          <TreeSkeleton />
        ) : (
          <>
            <QuickAccessNav
              value={trashOpen ? null : quickAccess}
              onChange={onQuickAccessChange}
              counts={quickAccessCounts}
            />
            <FolderTree
              departmentFolders={departmentFolders}
              isMultiDept={isMultiDept}
              selectedDeptName={quickAccess ? null : selectedDeptName}
              selectedFolderPath={quickAccess ? null : selectedFolderPath}
              onSelect={onSelectFolder}
              onRename={onRename}
              onDelete={onDelete}
              onAccess={onAccess}
              onShare={onShare}
              onDropDocument={onDropDocument}
              onToggleDept={onToggleDept}
              loadingDeptIds={loadingDeptIds}
              canManage={canManage}
              companySlug={companySlug}
            />
          </>
        )}
      </div>

      {canManage && (
        <div className="shrink-0 border-t p-3">
          <ActionTriggerButton
            type="button"
            data-tour="biblioteca-nueva-carpeta-btn"
            onClick={onCreateFolder}
            className="w-full"
          >
            <FolderPlus className="mr-2 size-4" />
            Nueva carpeta
          </ActionTriggerButton>
        </div>
      )}
    </>
  );
}
