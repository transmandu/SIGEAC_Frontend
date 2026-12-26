"use client";

import {
  Clock,
  FolderOpen,
  Inbox,
  Menu,
  Plus,
  SearchX,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { StripButton } from "@/components/library/StripButton";
import { ActionsContextMenu } from "@/components/library/ActionsContextMenu";
import type { MenuAction } from "@/components/library/menu-actions";
import LibraryBreadcrumb from "@/components/library/LibraryBreadcrumb";
import SubfolderGrid from "@/components/library/SubfolderGrid";
import TrashView from "@/components/library/TrashView";
import type { QuickAccess } from "@/components/library/QuickAccessNav";
import type { LibraryView } from "@/components/library/LibraryToolbar";
import { fileProblem } from "@/lib/Library/upload-rules";
import {
  extractDroppedEntries,
  MAX_BATCH_FILES,
  type DroppedFileEntry,
} from "@/lib/Library/folder-drop";
import type { Document, FolderNode } from "@/lib/libraryService";
import DocumentTable from "@/app/[company]/general/biblioteca/DocumentTable";
import { SelectionActionBar } from "./SelectionActionBar";
import { WorkspaceSkeleton } from "./biblioteca-helpers";

interface ContextMenuState {
  point: { x: number; y: number } | null;
  onContextMenu: (event: React.MouseEvent<HTMLElement>) => void;
  close: () => void;
}

interface BibliotecaWorkspaceContentProps {
  companySlug: string;
  loading: boolean;
  trashOpen: boolean;
  quickAccess: QuickAccess | null;
  canManage: boolean;
  isDipDirector: boolean;
  user: any;
  selectedDeptName: string | null;
  selectedFolderPath: string | null;
  breadcrumbText: string;
  isSearching: boolean;
  deferredSearch: string;
  selectedCategory: string;
  selectedStatus: string;
  view: LibraryView;
  maxVideoMb: number;
  isFileDragging: boolean;
  onFileDraggingChange: (dragging: boolean) => void;
  onFilesDropped: (entries: DroppedFileEntry[], emptyFolders: string[]) => void;
  onExitTrash: () => void;
  onRefreshDocs: () => Promise<void>;
  onOpenMobileFolders: () => void;
  onSelectFolder: (folderPath: string, departmentName: string) => void;
  selectedDocumentIds: number[];
  selectedDocumentsAllFavorite: boolean;
  onSelectionChange: (ids: number[]) => void;
  onOpenMoveDialog: () => void;
  onStartCopy: (ids: number[]) => void;
  onBulkFavorite: (ids: number[], favorite: boolean) => void;
  onOpenBulkDelete: () => void;
  backgroundMenu: ContextMenuState;
  backgroundActions: MenuAction[];
  subfolders: FolderNode[];
  folderDocCounts: Record<string, number>;
  parentFolderPath: string | null;
  currentDeptId: number | null;
  getSubfolderActions: (folder: FolderNode) => MenuAction[];
  onDropDocument: (
    documentIds: number[],
    folderPath: string,
    departmentId: number,
    departmentName: string,
    navigate?: boolean,
  ) => void;
  filteredDocs: Document[];
  folderParam: string;
  overlayOpen: boolean;
  onMoveDocument: (id: number) => void;
  onCopyDocument: (id: number) => void;
  onViewDocument: (id: number) => void;
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onOpenUpload: () => void;
}

export function BibliotecaWorkspaceContent({
  companySlug,
  loading,
  trashOpen,
  quickAccess,
  canManage,
  isDipDirector,
  user,
  selectedDeptName,
  selectedFolderPath,
  breadcrumbText,
  isSearching,
  deferredSearch,
  selectedCategory,
  selectedStatus,
  view,
  maxVideoMb,
  isFileDragging,
  onFileDraggingChange,
  onFilesDropped,
  onExitTrash,
  onRefreshDocs,
  onOpenMobileFolders,
  onSelectFolder,
  selectedDocumentIds,
  selectedDocumentsAllFavorite,
  onSelectionChange,
  onOpenMoveDialog,
  onStartCopy,
  onBulkFavorite,
  onOpenBulkDelete,
  backgroundMenu,
  backgroundActions,
  subfolders,
  folderDocCounts,
  parentFolderPath,
  currentDeptId,
  getSubfolderActions,
  onDropDocument,
  filteredDocs,
  folderParam,
  overlayOpen,
  onMoveDocument,
  onCopyDocument,
  onViewDocument,
  onToggleFavorite,
  onOpenUpload,
}: BibliotecaWorkspaceContentProps) {
  return (
    <section
      className="relative flex min-h-0 min-w-0 flex-1 flex-col"
      data-tour="biblioteca-documentos-header"
      // Arrastrar un archivo del escritorio sobre el panel lo sube a la
      // carpeta abierta. Solo cuentan los archivos (Files): mover
      // documentos de la biblioteca usa otro tipo y no se toca aquí.
      onDragOver={(e) => {
        if (
          trashOpen ||
          quickAccess ||
          !canManage ||
          !selectedDeptName ||
          !e.dataTransfer.types.includes("Files")
        )
          return;
        e.preventDefault();
        onFileDraggingChange(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          onFileDraggingChange(false);
        }
      }}
      onDrop={async (e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        onFileDraggingChange(false);
        if (trashOpen || quickAccess || !canManage || !selectedDeptName) return;

        const extracted = await extractDroppedEntries(e.dataTransfer);
        if (extracted.truncated) {
          toast.warning(
            `Se cargaron los primeros ${MAX_BATCH_FILES} archivos del lote (límite por subida).`,
          );
        }

        if (extracted.files.length === 0) {
          toast.error("No se encontraron archivos admitidos en la selección.");
          return;
        }

        const valid: DroppedFileEntry[] = [];
        let firstProblem: string | null = null;
        for (const entry of extracted.files) {
          const problem = fileProblem(entry.file, maxVideoMb);
          if (problem) {
            firstProblem ??= problem;
          } else {
            valid.push(entry);
          }
        }

        if (valid.length === 0) {
          if (firstProblem) toast.error(firstProblem);
          return;
        }

        const rejectedCount = extracted.files.length - valid.length;
        if (rejectedCount > 0) {
          toast.warning(
            rejectedCount === 1
              ? "Se omitió 1 archivo por formato o tamaño no permitido."
              : `Se omitieron ${rejectedCount} archivos por formato o tamaño no permitido.`,
          );
        }

        onFilesDropped(valid, extracted.emptyFolders);
      }}
    >
      {isFileDragging && (
        <div className="pointer-events-none absolute inset-2 z-10 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-primary bg-primary/5 text-primary">
          <Plus className="size-8" />
          <p className="text-sm font-semibold">
            Suelte archivos o carpetas para subirlos a{" "}
            {breadcrumbText === "Raíz" ? selectedDeptName : breadcrumbText}
          </p>
        </div>
      )}

      {trashOpen ? (
        <TrashView
          company={companySlug}
          onExit={onExitTrash}
          onChanged={onRefreshDocs}
        />
      ) : (
        <>
          {/* Ruta de la carpeta abierta (o, al buscar, el alcance de la búsqueda) */}
          <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b bg-muted/30 px-4 py-2">
            <StripButton
              icon={Menu}
              onClick={onOpenMobileFolders}
              data-tour="biblioteca-carpetas-movil-btn"
              className="lg:hidden"
            >
              Carpetas
            </StripButton>

            <div className="min-w-0 flex-1">
              {quickAccess ? (
                <p className="truncate text-sm text-slate-600 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {quickAccess === "favorites" ? "Favoritos" : "Recientes"}
                  </span>
                  {isSearching && (
                    <> · resultados de «{deferredSearch.trim()}»</>
                  )}
                </p>
              ) : !selectedDeptName ? (
                <p className="text-sm text-muted-foreground">
                  Seleccione una carpeta
                </p>
              ) : isSearching ? (
                <p className="truncate text-sm text-slate-600 dark:text-slate-400">
                  Resultados de «{deferredSearch.trim()}» en todo{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {selectedDeptName}
                  </span>
                </p>
              ) : (
                <LibraryBreadcrumb
                  departmentName={selectedDeptName}
                  path={selectedFolderPath ?? "/"}
                  onNavigate={(path) => onSelectFolder(path, selectedDeptName)}
                />
              )}
            </div>
          </div>

          {selectedDocumentIds.length > 0 && canManage && (
            <SelectionActionBar
              count={selectedDocumentIds.length}
              allFavorite={selectedDocumentsAllFavorite}
              onMove={onOpenMoveDialog}
              onCopy={() => onStartCopy(selectedDocumentIds)}
              onToggleFavorite={() =>
                onBulkFavorite(
                  selectedDocumentIds,
                  !selectedDocumentsAllFavorite,
                )
              }
              onDelete={onOpenBulkDelete}
              onClear={() => onSelectionChange([])}
            />
          )}

          <div
            className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4 max-sm:p-3"
            onContextMenu={
              backgroundActions.length > 0
                ? backgroundMenu.onContextMenu
                : undefined
            }
          >
            <ActionsContextMenu
              point={backgroundMenu.point}
              onClose={backgroundMenu.close}
              actions={backgroundActions}
            />
            {loading ? (
              <WorkspaceSkeleton />
            ) : (
              <>
                {selectedDeptName && !isSearching && !quickAccess && (
                  <SubfolderGrid
                    getActions={getSubfolderActions}
                    folders={subfolders}
                    counts={folderDocCounts}
                    parentPath={parentFolderPath}
                    onDropDocument={
                      canManage && currentDeptId !== null
                        ? (documentIds, folderPath) =>
                            onDropDocument(
                              documentIds,
                              folderPath,
                              currentDeptId,
                              selectedDeptName,
                              false,
                            )
                        : undefined
                    }
                    onOpenParent={
                      parentFolderPath
                        ? () =>
                            onSelectFolder(parentFolderPath, selectedDeptName)
                        : undefined
                    }
                    onOpen={(path) => onSelectFolder(path, selectedDeptName)}
                  />
                )}

                {!selectedDeptName && !quickAccess ? (
                  <EmptyState
                    icon={FolderOpen}
                    title="Seleccione una carpeta"
                    description="Elija una carpeta del árbol para ver sus documentos."
                    className="flex-1 py-12"
                    action={
                      <StripButton
                        icon={FolderOpen}
                        onClick={onOpenMobileFolders}
                        data-tour="biblioteca-empty-folder"
                        className="mt-2 lg:hidden"
                      >
                        Ver carpetas
                      </StripButton>
                    }
                  />
                ) : filteredDocs.length === 0 ? (
                  <div
                    data-tour="biblioteca-empty-docs"
                    className="flex flex-1 items-center justify-center py-8"
                  >
                    {quickAccess &&
                    !isSearching &&
                    !selectedCategory &&
                    !selectedStatus ? (
                      <EmptyState
                        icon={quickAccess === "favorites" ? Star : Clock}
                        title={
                          quickAccess === "favorites"
                            ? "Aún no tiene favoritos"
                            : "Aún no ha abierto documentos"
                        }
                        description={
                          quickAccess === "favorites"
                            ? "Marque un documento con la estrella para tenerlo siempre a mano."
                            : "Los documentos que abra aparecerán aquí."
                        }
                      />
                    ) : isSearching || selectedCategory || selectedStatus ? (
                      <EmptyState
                        icon={SearchX}
                        title="Ningún documento coincide"
                        description="Pruebe con otro nombre o limpie los filtros."
                      />
                    ) : (
                      <EmptyState
                        icon={Inbox}
                        title="No hay documentos en esta carpeta"
                        action={
                          canManage ? (
                            <ActionTriggerButton
                              type="button"
                              onClick={onOpenUpload}
                              className="mt-2"
                            >
                              <Plus className="mr-2 size-4" />
                              Subir aquí
                            </ActionTriggerButton>
                          ) : undefined
                        }
                      />
                    )}
                  </div>
                ) : (
                  <div
                    // shrink-0: en una columna flex, un hijo con
                    // overflow-hidden puede encogerse hasta caber, y con
                    // muchos documentos la tabla se recortaba en vez de
                    // desbordar y activar el scroll de este panel.
                    className="shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60"
                  >
                    <DocumentTable
                      onMove={onMoveDocument}
                      onCopy={onCopyDocument}
                      company={companySlug}
                      documents={filteredDocs}
                      view={view}
                      onRefresh={onRefreshDocs}
                      onView={onViewDocument}
                      canManage={canManage}
                      isDipDirector={isDipDirector}
                      user={user}
                      selectedIds={selectedDocumentIds}
                      onSelectionChange={onSelectionChange}
                      // Sin carpeta de referencia en favoritos y recientes: cada documento
                      // se trata en su propia carpeta (eliminar no debe confundirlo con una réplica).
                      folderPath={quickAccess ? undefined : folderParam}
                      showFolderPath={isSearching || !!quickAccess}
                      showDepartment={!!quickAccess}
                      onToggleFavorite={onToggleFavorite}
                      shortcutsEnabled={!overlayOpen}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
