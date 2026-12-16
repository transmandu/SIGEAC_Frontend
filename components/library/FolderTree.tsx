"use client";

import { memo, useState, useEffect, useMemo, useRef } from "react";
import {
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  MoreHorizontal,
  Loader2,
  Lock,
} from "lucide-react";
import { ActionMenuItems } from "@/components/library/ActionMenuItems";
import {
  ActionsContextMenu,
  useContextMenu,
} from "@/components/library/ActionsContextMenu";
import { folderActions } from "@/components/library/menu-actions";
import { FolderNode } from "@/lib/libraryService";
import {
  hasDraggedDocuments,
  readDraggedDocumentIds,
} from "@/lib/Library/drag";
import { isOwnEvent } from "@/lib/Library/shortcuts";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Punto de color que distingue un departamento de otro.
const DEPARTMENT_DOTS = [
  "bg-blue-500",
  "bg-orange-500",
  "bg-green-500",
  "bg-yellow-500",
  "bg-amber-700",
  "bg-purple-500",
  "bg-pink-500",
  "bg-teal-500",
];

function getDeptShape(index: number) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-2.5 shrink-0 rounded-full",
        DEPARTMENT_DOTS[index % DEPARTMENT_DOTS.length],
      )}
    />
  );
}

export interface DepartmentFolderGroup {
  departmentId: number;
  departmentName: string;
  folders: FolderNode[];
  department_parent_id?: number | null;
  descendants?: DepartmentFolderGroup[];
}

interface FolderTreeProps {
  departmentFolders: DepartmentFolderGroup[];
  isMultiDept: boolean;
  selectedDeptName: string | null;
  selectedFolderPath: string | null;
  onSelect: (folderPath: string, departmentName: string) => void;
  onRename: (
    folder: FolderNode,
    departmentId: number,
    departmentName: string,
  ) => void;
  onDelete: (
    folder: FolderNode,
    departmentId: number,
    departmentName: string,
  ) => void;
  onAccess: (
    folder: FolderNode,
    departmentId: number,
    departmentName: string,
  ) => void;
  onShare: (
    folder: FolderNode,
    departmentId: number,
    departmentName: string,
  ) => void;
  onDropDocument: (
    documentIds: number[],
    folderPath: string,
    departmentId: number,
    departmentName: string,
  ) => void;
  onToggleDept?: (departmentId: number) => void;
  companySlug: string;
  loadingDeptIds?: number[];
  canManage: boolean;
}

/** Devuelve todas las rutas de ancestros (y la propia ruta) para expandirlas. */
function ancestorFolderPaths(folderPath: string | null): string[] {
  if (!folderPath || folderPath === "/") return [];
  const parts = folderPath.split("/").filter(Boolean);
  const paths: string[] = [];
  let acc = "";
  for (const part of parts) {
    acc += `/${part}`;
    paths.push(acc);
  }
  return paths;
}

function FolderNodeRow({
  node,
  selectedFolderPath,
  onSelect,
  onRename,
  onDelete,
  onAccess,
  onShare,
  onDropDocument,
  canManage,
  departmentId,
  departmentName,
  level = 0,
  isFolderExpanded,
  onToggleFolder,
  onExpandFolder,
}: {
  node: FolderNode;
  selectedFolderPath: string | null;
  onSelect: (path: string, deptName: string) => void;
  onRename: (folder: FolderNode, deptId: number, deptName: string) => void;
  onDelete: (folder: FolderNode, deptId: number, deptName: string) => void;
  onAccess: (folder: FolderNode, deptId: number, deptName: string) => void;
  onShare: (folder: FolderNode, deptId: number, deptName: string) => void;
  onDropDocument: (
    documentIds: number[],
    folderPath: string,
    deptId: number,
    deptName: string,
  ) => void;
  canManage: boolean;
  departmentId: number;
  departmentName: string;
  level: number;
  isFolderExpanded: (path: string) => boolean;
  onToggleFolder: (path: string) => void;
  onExpandFolder: (path: string) => void;
}) {
  const [dragOver, setDragOver] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const hasChildren = node.children.length > 0;
  const isSelected = selectedFolderPath === node.path;
  const isExpanded = isFolderExpanded(node.path);

  useEffect(() => {
    if (isSelected) {
      rowRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [isSelected]);

  const handleDrop = (e: React.DragEvent) => {
    if (!canManage) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const ids = readDraggedDocumentIds(e.dataTransfer);
    if (ids.length > 0) {
      onDropDocument(ids, node.path, departmentId, departmentName);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    // Solo documentos de la biblioteca: un archivo del escritorio se sube al
    // panel de contenido, no se suelta sobre una carpeta del árbol.
    if (!canManage || !hasDraggedDocuments(e.dataTransfer)) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!canManage) return;
    // Pasar a un hijo de la fila (icono, texto) no es salir de ella.
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  };

  const contextMenu = useContextMenu();
  const menuActions = folderActions({
    node,
    canManage,
    onOpen: () => onSelect(node.path, departmentName),
    onRename: () => onRename(node, departmentId, departmentName),
    onAccess: () => onAccess(node, departmentId, departmentName),
    onShare: () => onShare(node, departmentId, departmentName),
    onDelete: () => onDelete(node, departmentId, departmentName),
  });
  const actions = menuActions.filter((action) => action.key !== "open");

  return (
    <div>
      <div
        ref={rowRef}
        className={cn(
          "group relative flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium motion-safe:transition-colors max-md:py-2.5",
          isSelected
            ? "bg-primary/10 font-semibold text-primary"
            : dragOver
              ? "bg-primary/5 text-primary ring-2 ring-primary/40"
              : "text-slate-700 hover:bg-muted/60 dark:text-slate-300",
        )}
        style={{ paddingLeft: `${8 + level * 14}px` }}
        onClick={(e) => {
          // El menú y sus diálogos cuelgan de la fila (portal): un clic en ellos
          // no debe abrir la carpeta.
          if (!isOwnEvent(e)) return;
          onSelect(node.path, departmentName);
          if (hasChildren) onExpandFolder(node.path);
        }}
        onContextMenu={
          menuActions.length > 0 ? contextMenu.onContextMenu : undefined
        }
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        data-tour="biblioteca-folder-node"
      >
        {hasChildren ? (
          <button
            type="button"
            aria-label={isExpanded ? "Contraer carpeta" : "Expandir carpeta"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFolder(node.path);
            }}
            className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {isExpanded ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
          </button>
        ) : (
          <span className="w-5 shrink-0" />
        )}

        {isSelected || (hasChildren && isExpanded) ? (
          <FolderOpen className="size-4 shrink-0" />
        ) : (
          <Folder className="size-4 shrink-0" />
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <span
              className={cn(
                "flex-1 truncate",
                node.navigation_only && "opacity-60",
              )}
            >
              {node.name}
            </span>
          </TooltipTrigger>
          <TooltipContent>{node.name}</TooltipContent>
        </Tooltip>

        {node.restricted && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Lock
                className="size-3.5 shrink-0 text-amber-500"
                aria-label="Carpeta con acceso restringido"
              />
            </TooltipTrigger>
            <TooltipContent>
              {typeof node.member_count === "number"
                ? `Acceso restringido · ${node.member_count} ${node.member_count === 1 ? "persona" : "personas"}`
                : "Acceso restringido"}
            </TooltipContent>
          </Tooltip>
        )}

        {actions.length > 0 && (
          <div data-tour="biblioteca-folder-actions">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Acciones de ${node.name}`}
                  onClick={(e) => e.stopPropagation()}
                  className="grid size-6 place-items-center rounded-md opacity-0 outline-hidden hover:bg-muted focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100 max-md:size-8"
                >
                  <MoreHorizontal className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-44">
                <ActionMenuItems actions={actions} />
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        <ActionsContextMenu
          point={contextMenu.point}
          onClose={contextMenu.close}
          actions={menuActions}
        />
      </div>

      {hasChildren && isExpanded && (
        <div>
          {node.children.map((child) => (
            <FolderNodeRow
              key={child.id}
              node={child}
              selectedFolderPath={selectedFolderPath}
              onSelect={onSelect}
              onRename={onRename}
              onDelete={onDelete}
              onAccess={onAccess}
              onShare={onShare}
              onDropDocument={onDropDocument}
              canManage={canManage}
              departmentId={departmentId}
              departmentName={departmentName}
              level={level + 1}
              isFolderExpanded={isFolderExpanded}
              onToggleFolder={onToggleFolder}
              onExpandFolder={onExpandFolder}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FolderTree({
  departmentFolders,
  isMultiDept,
  selectedDeptName,
  selectedFolderPath,
  onSelect,
  onRename,
  onDelete,
  onAccess,
  onShare,
  onDropDocument,
  onToggleDept,
  loadingDeptIds = [],
  canManage,
  companySlug,
}: FolderTreeProps) {
  const [openedDepts, setOpenedDepts] = useState<number[]>([]);
  // Si el usuario contrae manualmente un departamento o carpeta mientras sigue
  // en la misma ubicación, se respeta hasta que navegue a otra ruta.
  const [collapsedDeptsForKey, setCollapsedDeptsForKey] = useState<
    Record<number, string>
  >({});
  const [collapsedFoldersForKey, setCollapsedFoldersForKey] = useState<
    Record<string, string>
  >({});
  const [dragOverDeptId, setDragOverDeptId] = useState<number | null>(null);

  const STORAGE_KEY = `biblioteca_expanded_folders_${companySlug}`;

  const [expandedFolders, setExpandedFolders] = useState<
    Record<string, boolean>
  >(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const selectionKey = `${selectedDeptName ?? ""}::${selectedFolderPath ?? ""}`;

  // Departamento y carpetas ancestro de la ubicación actual: se despliegan
  // automáticamente para mostrar siempre en el árbol dónde está parado el usuario.
  const { activeDeptId, activeFolderKeys } = useMemo(() => {
    const folderKeys = new Set<string>();

    if (!selectedDeptName) {
      return {
        activeDeptId: null as number | null,
        activeFolderKeys: folderKeys,
      };
    }

    const activeDept = departmentFolders.find(
      (d) => d.departmentName === selectedDeptName,
    );
    if (!activeDept) {
      return {
        activeDeptId: null as number | null,
        activeFolderKeys: folderKeys,
      };
    }

    if (selectedFolderPath && selectedFolderPath !== "/") {
      for (const ancestor of ancestorFolderPaths(selectedFolderPath)) {
        folderKeys.add(`${activeDept.departmentId}:${ancestor}`);
      }
    }

    return {
      activeDeptId: activeDept.departmentId,
      activeFolderKeys: folderKeys,
    };
  }, [departmentFolders, selectedDeptName, selectedFolderPath]);

  const isDeptExpanded = (deptId: number): boolean => {
    if (!isMultiDept) return true;
    if (openedDepts.includes(deptId)) return true;
    return (
      activeDeptId === deptId && collapsedDeptsForKey[deptId] !== selectionKey
    );
  };

  const isFolderExpanded = (deptId: number, path: string): boolean => {
    const key = `${deptId}:${path}`;
    if (collapsedFoldersForKey[key] === selectionKey) return false;
    if (expandedFolders[key]) return true;
    return activeFolderKeys.has(key);
  };

  const persistFolders = (next: Record<string, boolean>) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleToggleFolder = (deptId: number, path: string) => {
    const key = `${deptId}:${path}`;
    const currentlyExpanded = isFolderExpanded(deptId, path);

    if (currentlyExpanded) {
      setCollapsedFoldersForKey((prev) => ({ ...prev, [key]: selectionKey }));
      setExpandedFolders((prev) => {
        const next = { ...prev, [key]: false };
        persistFolders(next);
        return next;
      });
    } else {
      setCollapsedFoldersForKey((prev) => {
        if (!(key in prev)) return prev;
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
      setExpandedFolders((prev) => {
        const next = { ...prev, [key]: true };
        persistFolders(next);
        return next;
      });
    }
  };

  const handleExpandFolder = (deptId: number, path: string) => {
    const key = `${deptId}:${path}`;
    setCollapsedFoldersForKey((prev) => {
      if (!(key in prev)) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    setExpandedFolders((prev) => {
      if (prev[key]) return prev;
      const next = { ...prev, [key]: true };
      persistFolders(next);
      return next;
    });
  };

  const toggledDepts = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!isMultiDept && departmentFolders.length > 0) {
      departmentFolders.forEach((d) => {
        if (
          d.folders.length === 0 &&
          !toggledDepts.current.has(d.departmentId)
        ) {
          toggledDepts.current.add(d.departmentId);
          onToggleDept?.(d.departmentId);
        }
      });
    }
  }, [departmentFolders, isMultiDept, onToggleDept]);

  // Al navegar a un departamento desde búsqueda/accesos rápidos, pedimos sus carpetas si faltan.
  useEffect(() => {
    if (!isMultiDept || !selectedDeptName) return;
    const activeDept = departmentFolders.find(
      (d) => d.departmentName === selectedDeptName,
    );
    if (
      activeDept &&
      activeDept.folders.length === 0 &&
      !toggledDepts.current.has(activeDept.departmentId)
    ) {
      toggledDepts.current.add(activeDept.departmentId);
      onToggleDept?.(activeDept.departmentId);
    }
  }, [departmentFolders, isMultiDept, selectedDeptName, onToggleDept]);

  const toggleDept = (id: number) => {
    // La decisión y el aviso al padre van fuera de la función actualizadora:
    // React la ejecuta durante el render y el padre (`onToggleDept`) hace
    // setState, lo que dispara «Cannot update a component while rendering».
    const currentlyExpanded = isDeptExpanded(id);

    if (currentlyExpanded) {
      setOpenedDepts((prev) => prev.filter((n) => n !== id));
      setCollapsedDeptsForKey((prev) => ({ ...prev, [id]: selectionKey }));
      return;
    }

    setCollapsedDeptsForKey((prev) => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    setOpenedDepts((prev) => (prev.includes(id) ? prev : [...prev, id]));
    onToggleDept?.(id);
  };

  const renderDept = (dept: DepartmentFolderGroup, idx: number) => {
    const expanded = isDeptExpanded(dept.departmentId);
    const isLoading = loadingDeptIds.includes(dept.departmentId);
    const isSelected =
      selectedDeptName === dept.departmentName && selectedFolderPath === "/";
    const isDragOver = dragOverDeptId === dept.departmentId;
    const hasSubItems = dept.folders.length > 0;

    return (
      <div key={dept.departmentId}>
        <div
          className={cn(
            "flex w-full items-center gap-1 rounded-lg p-1 motion-safe:transition-colors",
            isSelected
              ? "bg-primary/10"
              : isDragOver
                ? "bg-primary/5 ring-2 ring-primary/40"
                : "hover:bg-muted/60",
          )}
          data-tour="biblioteca-dept-row"
          onDragOver={(e) => {
            if (!canManage || !hasDraggedDocuments(e.dataTransfer)) return;
            e.preventDefault();
            e.stopPropagation();
            setDragOverDeptId(dept.departmentId);
          }}
          onDragLeave={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node)) return;
            setDragOverDeptId((prev) =>
              prev === dept.departmentId ? null : prev,
            );
          }}
          onDrop={(e) => {
            if (!canManage) return;
            e.preventDefault();
            e.stopPropagation();
            setDragOverDeptId(null);
            const ids = readDraggedDocumentIds(e.dataTransfer);
            if (ids.length > 0) {
              onDropDocument(ids, "/", dept.departmentId, dept.departmentName);
            }
          }}
        >
          {isMultiDept && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleDept(dept.departmentId);
              }}
              type="button"
              aria-label={
                expanded ? "Contraer departamento" : "Expandir departamento"
              }
              className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted max-md:p-2.5"
            >
              {expanded ? (
                <ChevronDown className="size-4" />
              ) : (
                <ChevronRight className="size-4" />
              )}
            </button>
          )}
          <button
            onClick={() => {
              onSelect("/", dept.departmentName);
              if (isMultiDept && !expanded) toggleDept(dept.departmentId);
            }}
            type="button"
            className={cn(
              "flex flex-1 items-center gap-2.5 truncate p-1.5 text-left text-sm font-semibold max-md:py-2.5",
              isSelected
                ? "text-primary"
                : "text-slate-700 dark:text-slate-200",
            )}
          >
            {getDeptShape(idx)}
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="truncate">{dept.departmentName}</span>
              </TooltipTrigger>
              <TooltipContent>{dept.departmentName}</TooltipContent>
            </Tooltip>
            {isLoading && (
              <Loader2 className="ml-1 size-3.5 shrink-0 animate-spin text-primary" />
            )}
          </button>
        </div>

        {expanded && (isLoading || hasSubItems) && (
          <div className="mb-1.5 ml-3 mt-0.5 space-y-0.5 border-l border-border/60 pl-2">
            {isLoading && dept.folders.length === 0 ? (
              <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3 animate-spin" />
                Cargando carpetas...
              </div>
            ) : (
              dept.folders.map((folder) => (
                <FolderNodeRow
                  key={folder.id}
                  node={folder}
                  selectedFolderPath={
                    selectedDeptName === dept.departmentName
                      ? selectedFolderPath
                      : null
                  }
                  onSelect={onSelect}
                  onRename={onRename}
                  onDelete={onDelete}
                  onAccess={onAccess}
                  onShare={onShare}
                  onDropDocument={onDropDocument}
                  canManage={canManage}
                  departmentId={dept.departmentId}
                  departmentName={dept.departmentName}
                  level={0}
                  isFolderExpanded={(path) =>
                    isFolderExpanded(dept.departmentId, path)
                  }
                  onToggleFolder={(path) =>
                    handleToggleFolder(dept.departmentId, path)
                  }
                  onExpandFolder={(path) =>
                    handleExpandFolder(dept.departmentId, path)
                  }
                />
              ))
            )}
          </div>
        )}
      </div>
    );
  };

  if (departmentFolders.length === 0) {
    return (
      <p className="px-2 py-6 text-center text-sm text-muted-foreground">
        No tiene departamentos asignados.
      </p>
    );
  }

  return (
    <TooltipProvider delayDuration={300}>
      <div className="space-y-0.5">
        {departmentFolders.map((d, i) => renderDept(d, i))}
      </div>
    </TooltipProvider>
  );
}

export default memo(FolderTree);
