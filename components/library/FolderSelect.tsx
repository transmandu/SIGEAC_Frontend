"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Folder,
  FolderOpen,
  Loader2,
  Layers,
  Star,
} from "lucide-react";
import { LibraryFolderNode } from "@/types";
import { useGetDepartments } from "@/hooks/ajustes/departamento/useGetDepartment";
import libraryService from "@/lib/libraryService";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { FormControl } from "@/components/ui/form";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { triggerButtonClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { cn } from "@/lib/utils";
import { useOnChange } from "@/hooks/useOnChange";

interface FolderSelectProps {
  company: string | null | undefined;
  departmentAcronym?: string;
  /** Recibe SIEMPRE un array de paths: permite seleccionar varias carpetas. */
  onChange: (folderPaths: string[]) => void;
  value?: string[];
  includeRoot?: boolean;
  /** Muestra/permite marcar la carpeta principal (estrella). */
  withPrimary?: boolean;
  /** Un solo folder: cada selección reemplaza la anterior y no hay estrella. */
  single?: boolean;
}

type ExpandedSet = Set<string>;

/**
 * Devuelve las rutas de todas las carpetas ancestro de las selecciones,
 * incluyendo las propias. Se usa para auto-expandir el árbol hasta las
 * carpetas ya seleccionadas cuando el popover se abre.
 */
function ancestorPaths(values: string[] = []): string[] {
  const paths: string[] = ["/"];
  for (const value of values) {
    if (!value || value === "/") continue;
    const segments = value.replace(/^\/+/, "").split("/").filter(Boolean);
    segments.reduce((current, segment) => {
      const next = `${current}/${segment}`;
      paths.push(next);
      return next;
    }, "");
  }
  return paths;
}

/** Convierte una ruta técnica en una etiqueta legible ("/A/B" -> "A / B"). */
function formatPathLabel(value: string): string {
  if (!value || value === "/") return "Raíz";
  return value
    .replace(/^\/+|\/+$/g, "")
    .split("/")
    .join(" / ");
}

interface FolderRowProps {
  node: LibraryFolderNode;
  level: number;
  selected: Set<string>;
  expanded: ExpandedSet;
  onToggle: (path: string) => void;
  onToggleExpand: (path: string) => void;
  onSetPrimary: (path: string) => void;
  primary: string | null;
  showPrimary: boolean;
}

function FolderRow({
  node,
  level,
  selected,
  expanded,
  onToggle,
  onToggleExpand,
  onSetPrimary,
  primary,
  showPrimary,
}: FolderRowProps) {
  const hasChildren = node.children.length > 0;
  const isExpanded = expanded.has(node.path);
  const isSelected = selected.has(node.path);
  const isPrimary = primary === node.path;
  // Carpeta ajena que solo se recorre para llegar a una compartida: no se puede
  // guardar nada en ella.
  const selectable = !node.navigation_only;

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-disabled={!selectable}
        onClick={() => selectable && onToggle(node.path)}
        onKeyDown={(e) => {
          if (selectable && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            onToggle(node.path);
          }
        }}
        className={cn(
          "flex w-full cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-sm outline-hidden motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-primary/30 max-md:py-2.5",
          isSelected
            ? "bg-primary/10 font-semibold text-primary"
            : "text-slate-700 hover:bg-muted/60 dark:text-slate-300",
          !selectable && "cursor-default opacity-50 hover:bg-transparent",
        )}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand(node.path);
            }}
            className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted"
            aria-label={isExpanded ? "Contraer" : "Expandir"}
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

        {isExpanded ? (
          <FolderOpen className="size-4 shrink-0" />
        ) : (
          <Folder className="size-4 shrink-0 text-muted-foreground" />
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <span className="truncate flex-1">{node.name}</span>
          </TooltipTrigger>
          <TooltipContent>{node.name}</TooltipContent>
        </Tooltip>

        {isSelected && showPrimary && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={
                  isPrimary ? "Carpeta principal" : "Marcar como principal"
                }
                onClick={(e) => {
                  e.stopPropagation();
                  onSetPrimary(node.path);
                }}
                className={cn(
                  "shrink-0 rounded p-0.5 hover:bg-muted motion-safe:transition-colors",
                  isPrimary ? "text-amber-500" : "text-muted-foreground",
                )}
              >
                <Star
                  className={cn("size-4", isPrimary ? "fill-amber-500" : "")}
                />
              </button>
            </TooltipTrigger>
            <TooltipContent>
              {isPrimary
                ? "Carpeta principal"
                : "Marcar como carpeta principal"}
            </TooltipContent>
          </Tooltip>
        )}
        {isSelected && <Check className="size-4 shrink-0 text-primary" />}
      </div>

      {hasChildren && isExpanded && (
        <div className="ml-2.5 border-l border-border/60 pl-2.5">
          {node.children.map((child) => (
            <FolderRow
              key={child.id}
              node={child}
              level={level + 1}
              selected={selected}
              expanded={expanded}
              onToggle={onToggle}
              onToggleExpand={onToggleExpand}
              onSetPrimary={onSetPrimary}
              primary={primary}
              showPrimary={showPrimary}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FolderSelect({
  company,
  departmentAcronym = "SMS",
  onChange,
  value = [],
  includeRoot = true,
  withPrimary = true,
  single = false,
}: FolderSelectProps) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<ExpandedSet>(() => {
    // Por defecto la raíz viene expandida.
    return includeRoot ? new Set(["/"]) : new Set<string>();
  });
  const [draft, setDraft] = useState<Set<string>>(new Set(value));
  const [primary, setPrimary] = useState<string | null>(value[0] ?? null);

  const { data: departments, isLoading: loadingDept } = useGetDepartments(
    company ?? undefined,
    { includeInactive: true },
  );

  const smsDepartment = useMemo(
    () =>
      departments?.find(
        (dep) =>
          dep.acronym?.toUpperCase() === departmentAcronym.toUpperCase() ||
          dep.name?.toUpperCase() === departmentAcronym.toUpperCase(),
      ),
    [departments, departmentAcronym],
  );

  const { data: foldersData, isLoading: loadingFolders } = useQuery({
    queryKey: ["library-folders", company, smsDepartment?.id],
    queryFn: () => libraryService.getFolders(company ?? "", smsDepartment!.id),
    enabled: !!smsDepartment,
    meta: { silent: true },
  });
  const folders: LibraryFolderNode[] = useMemo(
    () => foldersData?.folders || [],
    [foldersData],
  );

  // Al abrir el popover, expandir el árbol hasta las carpetas seleccionadas y
  // tomar como borrador la selección vigente. La carpeta principal es la que
  // ocupa el índice [0] del array (convención: principal primero).
  useOnChange([open], () => {
    if (open) {
      setExpanded(new Set([...ancestorPaths(value)]));
      setDraft(new Set(value));
      setPrimary(value[0] ?? null);
    }
  });

  const toggle = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const toggleSelection = (path: string) => {
    if (single) {
      // En modo single la selección reemplaza la anterior.
      setDraft(new Set([path]));
      return;
    }
    const isSelected = draft.has(path);
    if (isSelected) {
      const next = new Set(draft);
      next.delete(path);
      setDraft(next);
      // Si se deselecciona la carpeta marcada como principal, no puede
      // seguir reapareciendo en el siguiente aplicar (stale primary).
      if (path === primary) setPrimary(null);
    } else {
      const next = new Set(draft);
      next.add(path);
      setDraft(next);
      // La primera carpeta elegida queda como principal (estrella) por
      // defecto, sin tener que recordar marcarla.
      if (primary === null) setPrimary(path);
    }
  };

  const setPrimarySelection = (path: string) => {
    setDraft((prev) => {
      const next = new Set(prev);
      next.add(path);
      return next;
    });
    setPrimary(path);
  };

  const apply = () => {
    if (single) {
      onChange([...draft]);
      setOpen(false);
      return;
    }
    // La carpeta principal va SIEMPRE primero en el array; el backend la usa
    // como carpeta física/primaria (folderPath === folderPaths[0]).
    // Con una sola carpeta elegida no se necesita "estrella": esa carpeta es
    // la principal y se manda sola. Solo con 2+ se respeta [primary, ...réplicas]
    // y nunca se re-inyecta una primary que ya no está en el borrador.
    const values = [...draft];
    const effectivePrimary =
      values.length >= 2 && withPrimary && primary && values.includes(primary)
        ? primary
        : null;
    const next = effectivePrimary
      ? [
          effectivePrimary,
          ...values.filter((p) => p !== effectivePrimary).sort(),
        ]
      : values.sort();
    onChange(next);
    setOpen(false);
  };

  const clearSelection = () => {
    setDraft(new Set());
    setPrimary(null);
  };

  const rootNode: LibraryFolderNode = {
    id: "root",
    name: "Raíz",
    path: "/",
    children: folders,
  };

  const isLoading = !company || loadingDept || loadingFolders;
  const hasFolders = folders.length > 0;
  const selectedCount = value.length;

  const triggerLabel = useMemo(() => {
    if (value.length === 0) return "Sin carpetas seleccionadas";
    if (value.length === 1) return formatPathLabel(value[0]);
    if (withPrimary) {
      const rest = value.length - 1;
      return `${formatPathLabel(value[0])} +${rest} más`;
    }
    return `${value.length} carpetas seleccionadas`;
  }, [value, withPrimary]);

  return (
    <TooltipProvider delayDuration={200}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <FormControl>
            <Button
              variant="outline"
              role="combobox"
              type="button"
              disabled={loadingDept && !company}
              aria-expanded={open}
              className={cn(
                triggerButtonClass,
                "min-w-0 max-sm:text-base",
                !value.length && "text-muted-foreground",
              )}
            >
              <span className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                {value.length > 1 ? (
                  <Layers className="size-4 shrink-0 text-muted-foreground" />
                ) : (
                  <Folder className="size-4 shrink-0 text-muted-foreground" />
                )}
                <span className="min-w-0 truncate">{triggerLabel}</span>
              </span>
              <ChevronsUpDown className="ml-1 size-3.5 shrink-0 opacity-50" />
            </Button>
          </FormControl>
        </PopoverTrigger>

        <PopoverContent
          className="w-[min(420px,calc(100vw-1.5rem))] p-0"
          align="start"
          sideOffset={4}
        >
          <div className="border-b bg-muted/30 px-3 py-2">
            <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
              {smsDepartment?.name ?? departmentAcronym}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {value.length === 0
                ? "Sin carpetas seleccionadas"
                : value.length === 1
                  ? formatPathLabel(value[0])
                  : `${value.length} carpetas seleccionadas`}
            </p>
          </div>

          {isLoading && (
            <div className="flex items-center gap-2 px-3 py-4 text-sm text-muted-foreground">
              <Loader2 className="size-4 shrink-0 animate-spin" />
              Cargando carpetas...
            </div>
          )}

          {!isLoading && !smsDepartment && (
            <p className="px-3 py-4 text-sm text-muted-foreground">
              No se encontró el departamento {departmentAcronym}.
            </p>
          )}

          {!isLoading && smsDepartment && !hasFolders && (
            <p className="px-3 py-4 text-sm text-muted-foreground">
              No hay carpetas disponibles. Créelas desde el módulo Librería.
            </p>
          )}

          {!isLoading && smsDepartment && hasFolders && (
            <>
              <div className="max-h-72 overflow-y-auto overscroll-contain">
                <p className="px-3 pb-1 pt-2 text-xs leading-snug text-muted-foreground">
                  {single
                    ? "Seleccione la carpeta donde se guardará el documento."
                    : withPrimary
                      ? "Marque las carpetas donde aparecerá el documento y use la estrella para fijar la principal."
                      : "Marque las carpetas donde aparecerá el documento. Puede seleccionar varias."}
                </p>
                <div className="p-1">
                  {includeRoot && (
                    <FolderRow
                      node={rootNode}
                      level={0}
                      selected={draft}
                      expanded={expanded}
                      onToggle={toggleSelection}
                      onToggleExpand={toggle}
                      onSetPrimary={setPrimarySelection}
                      primary={withPrimary && !single ? primary : null}
                      showPrimary={withPrimary && !single}
                    />
                  )}
                  {!includeRoot &&
                    folders.map((node) => (
                      <FolderRow
                        key={node.id}
                        node={node}
                        level={0}
                        selected={draft}
                        expanded={expanded}
                        onToggle={toggleSelection}
                        onToggleExpand={toggle}
                        onSetPrimary={setPrimarySelection}
                        primary={withPrimary && !single ? primary : null}
                        showPrimary={withPrimary && !single}
                      />
                    ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t p-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="max-sm:h-10"
                  onClick={clearSelection}
                >
                  Limpiar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="max-sm:h-10"
                  onClick={apply}
                  disabled={draft.size === 0}
                >
                  Aplicar ({draft.size})
                </Button>
              </div>
            </>
          )}
        </PopoverContent>
      </Popover>
    </TooltipProvider>
  );
}
