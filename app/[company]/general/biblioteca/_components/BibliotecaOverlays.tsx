"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import DocumentViewer from "@/components/library/SecureVisualizer";
import TraceabilityPanel from "@/components/library/HistoryPanel";
import type { DepartmentFolderGroup } from "@/components/library/FolderTree";
import CreateFolderDialog from "@/components/library/CreateFolderDialog";
import RenameFolderDialog from "@/components/library/RenameFolderDialog";
import FolderAccessDialog from "@/components/library/FolderAccessDialog";
import FolderShareDialog from "@/components/library/FolderShareDialog";
import FolderSharesDialog from "@/components/library/FolderSharesDialog";
import DeleteFolderDialog from "@/components/library/DeleteFolderDialog";
import ShareRequestsPanel from "@/components/library/ShareRequestsPanel";
import DashboardModal from "@/components/library/DashboardModal";
import MoveDocumentsDialog from "@/components/library/MoveDocumentsDialog";
import DownloadFoldersDialog from "@/components/library/DownloadFoldersDialog";
import type { DroppedFileEntry } from "@/lib/Library/folder-drop";
import libraryService, {
  type Document,
  type FolderNode,
} from "@/lib/libraryService";
import { notifyError } from "@/lib/notify-error";
import UploadModal from "@/app/[company]/general/biblioteca/UploadModal";
import type { FolderActionTarget } from "./biblioteca-helpers";

interface BibliotecaOverlaysProps {
  companySlug: string;
  canManage: boolean;
  isDipDirector: boolean;
  detached: boolean;
  isSearching: boolean;
  selectedDeptName: string | null;
  selectedFolderPath: string | null;
  onSelectedFolderPathChange: (path: string) => void;
  currentDeptId: number | null;
  departments: any[];
  currentFoldersForDialog: FolderNode[];
  departmentFolders: DepartmentFolderGroup[];
  groupedDocuments: Record<string, Document[]>;
  loadingDeptIds: number[];
  moveTargetDepartments: { id: number; name: string }[];
  // Upload modal
  isModalOpen: boolean;
  onCloseUploadModal: () => void;
  droppedEntries: DroppedFileEntry[];
  droppedEmptyFolders: string[];
  onDocRefresh: () => Promise<void>;
  onFolderRefresh: (deptId: number) => Promise<void>;
  // Document viewer
  viewingDocId: number | string | null;
  viewingFileExt: string | null;
  isViewerOpen: boolean;
  onCloseViewer: () => void;
  // Folder dialogs
  createFolderOpen: boolean;
  onCloseCreateFolder: () => void;
  renameTarget: FolderActionTarget | null;
  onCloseRename: () => void;
  shareFolderTarget: FolderActionTarget | null;
  onCloseShareFolder: () => void;
  folderSharesOpen: boolean;
  onCloseFolderShares: () => void;
  accessTarget: FolderActionTarget | null;
  onCloseAccess: () => void;
  deleteTarget: FolderActionTarget | null;
  onCloseDelete: () => void;
  // Side panels & mobile drawer
  auditTarget: number | "global" | null;
  onCloseAudit: () => void;
  shareRequestsOpen: boolean;
  onCloseShareRequests: () => void;
  onRefreshPendingCount: () => Promise<void>;
  mobileFolderOpen: boolean;
  onCloseMobileFolder: () => void;
  folderPanelBody: ReactNode;
  // Secondary modals
  dashboardOpen: boolean;
  onCloseDashboard: () => void;
  downloadFoldersOpen: boolean;
  onCloseDownloadFolders: () => void;
  onToggleDept: (deptId: number) => Promise<void>;
  // Copy / Move / Bulk delete
  copyTarget: {
    ids: number[];
    department: { id: number; name: string };
  } | null;
  onCloseCopyTarget: () => void;
  bulkDeleteOpen: boolean;
  onBulkDeleteOpenChange: (open: boolean) => void;
  selectedDocumentIds: number[];
  onClearSelection: () => void;
  moveDialogOpen: boolean;
  onCloseMoveDialog: () => void;
  onBatchMoveSuccess: (
    departmentId: number,
    folderPath: string,
  ) => Promise<void>;
  onFetchDocs: () => Promise<void>;
}

export function BibliotecaOverlays({
  companySlug,
  canManage,
  isDipDirector,
  detached,
  isSearching,
  selectedDeptName,
  selectedFolderPath,
  onSelectedFolderPathChange,
  currentDeptId,
  departments,
  currentFoldersForDialog,
  departmentFolders,
  groupedDocuments,
  loadingDeptIds,
  moveTargetDepartments,
  isModalOpen,
  onCloseUploadModal,
  droppedEntries,
  droppedEmptyFolders,
  onDocRefresh,
  onFolderRefresh,
  viewingDocId,
  viewingFileExt,
  isViewerOpen,
  onCloseViewer,
  createFolderOpen,
  onCloseCreateFolder,
  renameTarget,
  onCloseRename,
  shareFolderTarget,
  onCloseShareFolder,
  folderSharesOpen,
  onCloseFolderShares,
  accessTarget,
  onCloseAccess,
  deleteTarget,
  onCloseDelete,
  auditTarget,
  onCloseAudit,
  shareRequestsOpen,
  onCloseShareRequests,
  onRefreshPendingCount,
  mobileFolderOpen,
  onCloseMobileFolder,
  folderPanelBody,
  dashboardOpen,
  onCloseDashboard,
  downloadFoldersOpen,
  onCloseDownloadFolders,
  onToggleDept,
  copyTarget,
  onCloseCopyTarget,
  bulkDeleteOpen,
  onBulkDeleteOpenChange,
  selectedDocumentIds,
  onClearSelection,
  moveDialogOpen,
  onCloseMoveDialog,
  onBatchMoveSuccess,
  onFetchDocs,
}: BibliotecaOverlaysProps) {
  return (
    <>
      <UploadModal
        company={companySlug}
        isOpen={isModalOpen && canManage}
        onClose={onCloseUploadModal}
        onSuccess={onDocRefresh}
        onFoldersChanged={(deptId) => onFolderRefresh(deptId)}
        initialEntries={droppedEntries}
        initialEmptyFolders={droppedEmptyFolders}
        departmentId={detached ? null : currentDeptId}
        folders={detached ? [] : currentFoldersForDialog}
        currentFolderPath={
          !detached && selectedFolderPath && selectedFolderPath !== "/"
            ? selectedFolderPath
            : ""
        }
      />

      <DocumentViewer
        company={companySlug}
        documentId={viewingDocId}
        fileExtension={viewingFileExt}
        isOpen={isViewerOpen}
        onClose={onCloseViewer}
      />

      <CreateFolderDialog
        open={createFolderOpen && canManage}
        onClose={onCloseCreateFolder}
        company={companySlug}
        departmentId={detached ? null : currentDeptId}
        departmentName={selectedDeptName}
        departments={departments}
        folders={detached ? [] : currentFoldersForDialog}
        selectedFolderPath={detached ? null : selectedFolderPath}
        isSuperUser={isDipDirector}
        onSuccess={(deptId) => onFolderRefresh(deptId)}
      />

      {renameTarget && (
        <RenameFolderDialog
          open={!!renameTarget}
          onClose={onCloseRename}
          company={companySlug}
          folderId={renameTarget.node.id}
          currentName={renameTarget.node.name}
          departmentId={renameTarget.departmentId}
          onSuccess={(newPath) => {
            const oldPath = renameTarget.node.path;
            // La carpeta abierta (o una de sus subcarpetas) cambió de ruta.
            if (
              newPath &&
              selectedDeptName === renameTarget.departmentName &&
              selectedFolderPath &&
              (selectedFolderPath === oldPath ||
                selectedFolderPath.startsWith(`${oldPath}/`))
            ) {
              onSelectedFolderPathChange(
                newPath + selectedFolderPath.slice(oldPath.length),
              );
            }
            return Promise.all([
              onFetchDocs(),
              onFolderRefresh(renameTarget.departmentId),
            ]);
          }}
        />
      )}

      {shareFolderTarget && (
        <FolderShareDialog
          open={!!shareFolderTarget}
          onClose={onCloseShareFolder}
          company={companySlug}
          folderId={shareFolderTarget.node.id}
          folderName={shareFolderTarget.node.name}
          departmentId={shareFolderTarget.departmentId}
        />
      )}

      <FolderSharesDialog
        open={folderSharesOpen}
        onClose={onCloseFolderShares}
        company={companySlug}
        canReview={isDipDirector}
      />

      {accessTarget && (
        <FolderAccessDialog
          open={!!accessTarget}
          onClose={onCloseAccess}
          company={companySlug}
          folderId={accessTarget.node.id}
          folderName={accessTarget.node.name}
          departmentId={accessTarget.departmentId}
          onSuccess={() =>
            Promise.all([
              onFetchDocs(),
              onFolderRefresh(accessTarget.departmentId),
            ])
          }
        />
      )}

      {deleteTarget && (
        <DeleteFolderDialog
          open={!!deleteTarget}
          onClose={onCloseDelete}
          company={companySlug}
          folderId={deleteTarget.node.id}
          folderName={deleteTarget.node.name}
          departmentId={deleteTarget.departmentId}
          onSuccess={() => {
            const deletedPath = deleteTarget.node.path;
            // Si se estaba viendo la carpeta borrada, se vuelve a la raíz.
            if (
              selectedDeptName === deleteTarget.departmentName &&
              selectedFolderPath &&
              (selectedFolderPath === deletedPath ||
                selectedFolderPath.startsWith(`${deletedPath}/`))
            ) {
              onSelectedFolderPathChange("/");
            }
            return onFolderRefresh(deleteTarget.departmentId);
          }}
        />
      )}

      {auditTarget &&
        createPortal(
          <div className="fixed inset-0 z-100 flex justify-end overflow-hidden">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={onCloseAudit}
            />
            <div className="relative z-10 h-full">
              <TraceabilityPanel
                documentId={auditTarget === "global" ? null : auditTarget}
                company={companySlug}
                onClose={onCloseAudit}
              />
            </div>
          </div>,
          document.body,
        )}

      {shareRequestsOpen &&
        createPortal(
          <div className="fixed inset-0 z-100 flex justify-end overflow-hidden">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={onCloseShareRequests}
            />
            <div className="relative z-10 h-full">
              <ShareRequestsPanel
                company={companySlug}
                onClose={() => {
                  onCloseShareRequests();
                  onRefreshPendingCount();
                }}
                onRefresh={onRefreshPendingCount}
              />
            </div>
          </div>,
          document.body,
        )}

      {/* Drawer de carpetas en móvil: al body, porque el layout crea su propio
          contexto de apilamiento y por dentro quedaría bajo la barra y el menú. */}
      {mobileFolderOpen &&
        createPortal(
          <div className="lg:hidden">
            <button
              type="button"
              aria-label="Cerrar carpetas"
              onClick={onCloseMobileFolder}
              className="fixed inset-0 z-40 bg-black/40"
            />
            <div className="fixed inset-y-0 left-0 z-50 flex w-[85vw] max-w-xs flex-col border-r border-border/50 bg-background shadow-2xl motion-safe:animate-item-in">
              {folderPanelBody}
            </div>
          </div>,
          document.body,
        )}

      <DashboardModal
        open={dashboardOpen}
        onClose={onCloseDashboard}
        company={companySlug}
      />

      <DownloadFoldersDialog
        open={downloadFoldersOpen}
        onClose={onCloseDownloadFolders}
        company={companySlug}
        departmentFolders={departmentFolders}
        documentsByDepartment={groupedDocuments}
        onLoadFolders={onToggleDept}
        loadingDepartmentIds={loadingDeptIds}
      />

      <MoveDocumentsDialog
        key="copy"
        mode="copy"
        open={!!copyTarget}
        onClose={onCloseCopyTarget}
        company={companySlug}
        documentIds={copyTarget?.ids ?? []}
        departmentFolders={departmentFolders}
        departments={copyTarget ? [copyTarget.department] : []}
        onLoadFolders={onToggleDept}
        loadingDepartmentIds={loadingDeptIds}
        onSuccess={async () => {
          onClearSelection();
          await onFetchDocs();
        }}
      />

      <ConfirmDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={onBulkDeleteOpenChange}
        title="Eliminar documentos"
        entityName={`${selectedDocumentIds.length} ${selectedDocumentIds.length === 1 ? "documento" : "documentos"}`}
        confirmLabel="Enviar a la papelera"
        warning="Van a la papelera: dejan de verse y sus enlaces dejan de funcionar, pero se pueden restaurar durante 30 días. Las réplicas de esta carpeta solo se quitan de ella."
        onConfirm={async () => {
          try {
            await libraryService.trashDocuments(
              companySlug,
              selectedDocumentIds,
              // La carpeta de origen decide si una réplica solo se quita de ella;
              // fuera de una carpeta (búsqueda, accesos rápidos) se elimina el documento.
              detached || isSearching ? undefined : (selectedFolderPath ?? "/"),
            );
            toast.success("Documentos enviados a la papelera");
            onClearSelection();
            await onFetchDocs();
          } catch (error) {
            notifyError(error, { action: "eliminar los documentos" });
            throw error;
          }
        }}
      />

      <MoveDocumentsDialog
        open={moveDialogOpen}
        onClose={onCloseMoveDialog}
        company={companySlug}
        documentIds={selectedDocumentIds}
        departmentFolders={departmentFolders}
        departments={moveTargetDepartments}
        onLoadFolders={onToggleDept}
        loadingDepartmentIds={loadingDeptIds}
        onSuccess={onBatchMoveSuccess}
        sourceFolderPath={
          selectedFolderPath && selectedFolderPath !== "/"
            ? selectedFolderPath
            : "/"
        }
      />
    </>
  );
}
