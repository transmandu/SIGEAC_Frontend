"use client";

import {
  useDeferredValue,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTourContext } from "@/components/tour/TourProvider";
import { bibliotecaPageSteps } from "@/components/tour/steps/general/biblioteca/biblioteca-page";
import useLibraryNotifications from "@/hooks/notifications/useLibraryNotifications";
import { useParams } from "next/navigation";
import { useActionDialog } from "@/hooks/helpers/use-action-dialog";
import { ContentLayout } from "@/components/layout/ContentLayout";
import LibraryToolbar, {
  type SortKey,
} from "@/components/library/LibraryToolbar";
import { useLibraryView } from "@/hooks/useLibraryView";
import { useTabParam } from "@/hooks/helpers/use-tab-param";
import { useAuth } from "@/contexts/AuthContext";
import {
  FolderPlus,
  LayoutGrid,
  List,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { useGetDepartments } from "@/hooks/ajustes/departamento/useGetDepartment";
import {
  isUserLibraryAdmin,
  useLibraryAdminUserIds,
  useLibraryMaxVideoMb,
} from "@/hooks/general/useCompanySettings";
import type { DepartmentFolderGroup } from "@/components/library/FolderTree";
import type { QuickAccess } from "@/components/library/QuickAccessNav";
import { useContextMenu } from "@/components/library/ActionsContextMenu";
import {
  folderActions,
  type MenuAction,
} from "@/components/library/menu-actions";
import type { DroppedFileEntry } from "@/lib/Library/folder-drop";
import { hasOpenOverlay, isInteractiveTarget } from "@/lib/Library/shortcuts";
import libraryService, { FolderNode, Document } from "@/lib/libraryService";
import axiosInstance from "@/lib/axios";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { notifyError } from "@/lib/notify-error";
import { hasNoPreview, NO_PREVIEW_MESSAGE } from "@/lib/Library/preview";
import { departmentNameOf } from "@/lib/Library/document-info";
import {
  BIBLIOTECA_SECTIONS,
  RECENTS_SHOWN,
  TITLE_COLLATOR,
  expiryOf,
  flattenUniqueDepartments,
  type FolderActionTarget,
} from "./_components/biblioteca-helpers";
import { FolderSidebarContent } from "./_components/FolderSidebarContent";
import { BibliotecaWorkspaceContent } from "./_components/BibliotecaWorkspaceContent";
import { BibliotecaOverlays } from "./_components/BibliotecaOverlays";

const BibliotecaPage = () => {
  const params = useParams();
  const { user } = useAuth();
  const companySlug = (params.company as string) || "transmandu";

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [mobileFolderOpen, setMobileFolderOpen] = useState(false);

  const { data: rawDepartments = [] } = useGetDepartments(companySlug);
  const [foldersMap, setFoldersMap] = useState<Record<number, FolderNode[]>>(
    {},
  );
  const [pickedDeptName, setSelectedDeptName] = useState<string | null>(null);
  const [selectedFolderPath, setSelectedFolderPath] = useState<string | null>(
    null,
  );
  const [loadingDeptIds, setLoadingDeptIds] = useState<number[]>([]);
  const [movingDocument, setMovingDocument] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("default");
  const [view, setView] = useLibraryView();
  // Archivos o carpetas del escritorio soltados sobre el panel.
  const [droppedEntries, setDroppedEntries] = useState<DroppedFileEntry[]>([]);
  const [droppedEmptyFolders, setDroppedEmptyFolders] = useState<string[]>([]);
  const [isFileDragging, setIsFileDragging] = useState(false);
  const [pickedDocumentIds, setSelectedDocumentIds] = useState<number[]>([]);
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  // Documentos que se están copiando y el departamento al que pertenecen todos.
  const [copyTarget, setCopyTarget] = useState<{
    ids: number[];
    department: { id: number; name: string };
  } | null>(null);
  // Qué ocupa el panel de contenido: las carpetas, los favoritos o recientes
  // (documentos de todos los departamentos, sin carpeta) o la papelera. Se
  // puede fijar con `?tab=` desde el buscador global.
  const [section, setSection] = useTabParam(BIBLIOTECA_SECTIONS, "carpetas");

  const [isModalOpen, setIsModalOpen] = useActionDialog("subir-documento");
  const [viewingDocId, setViewingDocId] = useState<number | string | null>(
    null,
  );
  const [viewingFileExt, setViewingFileExt] = useState<string | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const maxVideoMb = useLibraryMaxVideoMb();
  const [auditTarget, setAuditTarget] = useState<number | "global" | null>(
    null,
  );
  const [shareRequestsOpen, setShareRequestsOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [downloadFoldersOpen, setDownloadFoldersOpen] = useState(false);

  const [createFolderOpen, setCreateFolderOpen] =
    useActionDialog("crear-carpeta");
  const [renameTarget, setRenameTarget] = useState<FolderActionTarget | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<FolderActionTarget | null>(
    null,
  );
  const [shareFolderTarget, setShareFolderTarget] =
    useState<FolderActionTarget | null>(null);
  const [folderSharesOpen, setFolderSharesOpen] = useState(false);
  const [accessTarget, setAccessTarget] = useState<FolderActionTarget | null>(
    null,
  );

  const libraryAdminUserIds = useLibraryAdminUserIds();

  const isSuperUser = useMemo(() => {
    return (
      user?.roles?.some((role) => role.name.toUpperCase() === "SUPERUSER") ??
      false
    );
  }, [user]);

  const isDipDirector = useMemo(
    () => isUserLibraryAdmin(user, libraryAdminUserIds),
    [user, libraryAdminUserIds],
  );

  const isDirector = useMemo(() => {
    if (isSuperUser) return true;
    return (
      user?.employee?.some((emp: any) => {
        const name = emp.job_title?.name || "";
        return name.toUpperCase().includes("DIRECTOR");
      }) ?? false
    );
  }, [isSuperUser, user]);

  const canManage = useMemo(() => {
    if (!user) return false;
    return !!(isSuperUser || isDirector || isDipDirector);
  }, [user, isSuperUser, isDirector, isDipDirector]);

  // La papelera es de quien gestiona: la URL no salta ese permiso.
  const trashOpen = section === "papelera" && canManage;
  const quickAccess: QuickAccess | null =
    section === "favoritos"
      ? "favorites"
      : section === "recientes"
        ? "recents"
        : null;

  const canViewDashboard = isSuperUser || isDirector || isDipDirector;

  const accessibleDepartmentIds = useMemo<number[]>(() => {
    if (!user) return [];
    return (
      user.employee
        ?.map((emp: any) => Number(emp.department?.id))
        .filter((id: number) => !Number.isNaN(id)) ?? []
    );
  }, [user]);

  const allFlatDepartments = useMemo(
    () => flattenUniqueDepartments(rawDepartments),
    [rawDepartments],
  );

  const documentsQuery = useQuery({
    queryKey: ["library-documents", companySlug],
    queryFn: async () => {
      const response = await libraryService.getDocuments(companySlug);
      return {
        grouped: (response.data || {}) as Record<string, Document[]>,
        // Departamentos de los que el backend devuelve carpetas: el propio y los
        // que le comparten carpetas a este usuario.
        visibleDepartmentNames: Object.keys(response.folders || {}),
      };
    },
    enabled: !!companySlug,
  });

  const visibleDepartmentNames = useMemo(
    () => documentsQuery.data?.visibleDepartmentNames ?? [],
    [documentsQuery.data],
  );

  const departments = useMemo(() => {
    if (isSuperUser || isDipDirector) {
      return allFlatDepartments;
    }

    // Cada departamento visible (propio o compartido) se muestra de forma
    // individual al mismo nivel, nunca anidado dentro de otro departamento.
    const own = allFlatDepartments.filter((d) =>
      accessibleDepartmentIds.includes(Number(d.id)),
    );
    const ownIds = new Set(own.map((d) => Number(d.id)));
    const shared = allFlatDepartments.filter(
      (d) =>
        visibleDepartmentNames.includes(d.name) && !ownIds.has(Number(d.id)),
    );

    return [...own, ...shared];
  }, [
    allFlatDepartments,
    isSuperUser,
    isDipDirector,
    accessibleDepartmentIds,
    visibleDepartmentNames,
  ]);

  // Con un solo departamento no hay nada que elegir: queda seleccionado de
  // entrada en vez de fijarlo con un efecto tras el primer render.
  const selectedDeptName =
    pickedDeptName ??
    (departments.length === 1 ? (departments[0].name as string) : null);

  const isMultiDept = useMemo(() => {
    return isSuperUser || departments.length > 1;
  }, [isSuperUser, departments]);

  const categoriesQuery = useQuery({
    queryKey: ["library-categories", companySlug],
    queryFn: async () => {
      const response = await axiosInstance.get(
        `/${companySlug}/library/categories-list`,
      );
      return (response.data || []) as { id: number; name: string }[];
    },
    enabled: !!companySlug,
  });

  const pendingRequestsQuery = useQuery({
    queryKey: ["library-pending-requests", companySlug],
    queryFn: async () => {
      const res = await libraryService.getShareRequests(companySlug, {
        status: "pending",
      });
      const list = Array.isArray(res) ? res : res.data || [];
      return list.length as number;
    },
    enabled: !!companySlug,
    // Un fallo de red no debe mostrarse como "no hay solicitudes": se conserva
    // el último conteo bueno en lugar de caer a cero.
    placeholderData: (previous: number | undefined) => previous,
  });

  // El ?? crea un valor nuevo en cada render, así que se memoiza para no
  // invalidar los useMemo que dependen de estos datos.
  const groupedDocuments = useMemo(
    () => documentsQuery.data?.grouped ?? {},
    [documentsQuery.data],
  );
  const categoriesList = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );
  const pendingRequestCount = pendingRequestsQuery.data ?? 0;

  const loading =
    documentsQuery.isPending ||
    categoriesQuery.isPending ||
    pendingRequestsQuery.isPending;

  useEffect(() => {
    if (documentsQuery.isError) {
      // dedupe: el manejador global de consultas ya avisa de fallos de red o
      // del sistema; así los dos avisos se funden en uno.
      notifyError(documentsQuery.error, {
        action: "sincronizar los documentos",
        dedupe: true,
      });
    }
  }, [documentsQuery.isError, documentsQuery.error]);

  useEffect(() => {
    if (categoriesQuery.isError) {
      notifyError(categoriesQuery.error, {
        action: "cargar las categorías",
        dedupe: true,
      });
    }
  }, [categoriesQuery.isError, categoriesQuery.error]);

  // Mismo prefijo de clave que el diálogo de enlaces: aprobar o rechazar allí
  // refresca este conteo.
  const pendingFolderSharesQuery = useQuery({
    queryKey: ["library-folder-shares", companySlug, "pending"],
    queryFn: async () => {
      const shares = await libraryService.getFolderShares(companySlug);
      return shares.filter((s) => s.status === "pending").length;
    },
    enabled: !!companySlug && isDipDirector,
    placeholderData: (previous: number | undefined) => previous,
  });
  const pendingFolderShareCount = pendingFolderSharesQuery.data ?? 0;

  const { refetch: refetchDocuments } = documentsQuery;
  const { refetch: refetchPendingRequests } = pendingRequestsQuery;

  const fetchDocs = useCallback(async () => {
    await refetchDocuments();
  }, [refetchDocuments]);

  const queryClient = useQueryClient();

  // Solicitudes de documentos y de enlaces de carpeta: lo llama también el
  // aviso en tiempo real, así los contadores y el listado se mantienen al día.
  const refreshPendingCount = useCallback(async () => {
    await Promise.all([
      refetchPendingRequests(),
      queryClient.invalidateQueries({
        queryKey: ["library-folder-shares", companySlug],
      }),
    ]);
  }, [refetchPendingRequests, queryClient, companySlug]);

  const currentDeptDocs = useMemo(() => {
    if (!selectedDeptName || !groupedDocuments[selectedDeptName]) return [];
    return groupedDocuments[selectedDeptName] as Document[];
  }, [selectedDeptName, groupedDocuments]);

  // Favoritos y recientes cruzan departamentos: salen de todo lo que el
  // usuario ve, no de la carpeta abierta.
  const quickAccessDocs = useMemo(() => {
    const all = Object.values(groupedDocuments).flat() as Document[];
    return {
      favorites: all.filter((d) => d.is_favorite),
      recents: all
        .filter((d) => d.opened_at)
        .sort((a, b) => String(b.opened_at).localeCompare(String(a.opened_at)))
        .slice(0, RECENTS_SHOWN),
    };
  }, [groupedDocuments]);

  const categoriesToDisplay = useMemo(() => {
    if (categoriesList && categoriesList.length > 0) {
      return categoriesList;
    }
    // Fallback dinámico: Extraer categorías directamente de los documentos reales cargados
    const uniqueNames = new Set<string>();
    Object.values(groupedDocuments).forEach((docs: any) => {
      if (Array.isArray(docs)) {
        docs.forEach((d: any) => {
          const name = d.category_name || d.category?.name;
          if (name) uniqueNames.add(name);
        });
      }
    });
    return Array.from(uniqueNames)
      .sort()
      .map((name, index) => ({
        id: index,
        name: name,
      }));
  }, [categoriesList, groupedDocuments]);

  // El campo responde al instante; el filtrado (que repinta la lista) va un
  // paso detrás y se descarta si se sigue escribiendo.
  const deferredSearch = useDeferredValue(searchTerm);
  const isSearching = deferredSearch.trim() !== "";

  const filteredDocs = useMemo(() => {
    let docs = quickAccess ? quickAccessDocs[quickAccess] : currentDeptDocs;

    // Buscar recorre TODO el departamento, no solo la carpeta abierta (como en
    // MEGA): cada resultado indica en qué carpeta vive.
    if (quickAccess) {
      // Sin carpetas: solo se filtra por lo que se escriba en el buscador.
      if (isSearching) {
        const term = deferredSearch.trim().toLowerCase();
        docs = docs.filter((d) => (d.title ?? "").toLowerCase().includes(term));
      }
    } else if (!isSearching) {
      // Sin carpeta elegida la vista es la raíz: filtrarla igual que "/" evita
      // que se cuelen los documentos de las subcarpetas bajo el breadcrumb.
      // `folder_paths` incluye todas las carpetas en las que aparece el
      // documento (incluida la primaria por retrocompatibilidad).
      if (!selectedFolderPath || selectedFolderPath === "/") {
        docs = docs.filter(
          (d) => !d.folder_paths?.length || d.folder_paths.includes("/"),
        );
      } else {
        docs = docs.filter((d) => d.folder_paths?.includes(selectedFolderPath));
      }
    } else {
      const term = deferredSearch.trim().toLowerCase();
      docs = docs.filter((d) => (d.title ?? "").toLowerCase().includes(term));
    }

    if (selectedCategory) {
      docs = docs.filter((d) => {
        const catName = d.category_name || (d as any).category?.name;
        return catName?.toLowerCase() === selectedCategory.toLowerCase();
      });
    }

    if (selectedStatus) {
      docs = docs.filter((d) => {
        const statusValue = (d as any).expiry_status || d.status;
        return statusValue?.toLowerCase() === selectedStatus.toLowerCase();
      });
    }

    // Por defecto manda el orden del backend (LibraryDocument::compareCorrelative);
    // las demás opciones reordenan una copia.
    if (sortBy === "default") return docs;

    const byTitle = (a: Document, b: Document) =>
      TITLE_COLLATOR.compare(a.title ?? "", b.title ?? "");
    // Sin vencimiento (permanentes) siempre al final, sea cual sea el sentido.
    const byExpiry = (a: Document, b: Document, direction: 1 | -1) => {
      const ea = expiryOf(a);
      const eb = expiryOf(b);
      if (!ea && !eb) return byTitle(a, b);
      if (!ea) return 1;
      if (!eb) return -1;
      return direction * ea.localeCompare(eb) || byTitle(a, b);
    };

    return [...docs].sort((a, b) => {
      switch (sortBy) {
        case "title-asc":
          return byTitle(a, b);
        case "title-desc":
          return byTitle(b, a);
        case "expiry-asc":
          return byExpiry(a, b, 1);
        default:
          return byExpiry(a, b, -1);
      }
    });
  }, [
    currentDeptDocs,
    quickAccess,
    quickAccessDocs,
    selectedFolderPath,
    isSearching,
    deferredSearch,
    selectedCategory,
    selectedStatus,
    sortBy,
  ]);

  // Documentos que hay directamente en cada carpeta del departamento abierto.
  const folderDocCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const doc of currentDeptDocs) {
      for (const path of doc.folder_paths ?? []) {
        counts[path] = (counts[path] ?? 0) + 1;
      }
    }
    return counts;
  }, [currentDeptDocs]);

  // Solo cuentan los documentos que se están viendo: tras buscar o filtrar,
  // una selección anterior no debe mover documentos que ya no están a la vista.
  const selectedDocumentIds = useMemo(() => {
    const visible = new Set(filteredDocs.map((d) => d.id));
    return pickedDocumentIds.filter((id) => visible.has(id));
  }, [pickedDocumentIds, filteredDocs]);

  const selectedDocumentsAllFavorite = useMemo(
    () =>
      selectedDocumentIds.length > 0 &&
      filteredDocs
        .filter((d) => selectedDocumentIds.includes(d.id))
        .every((d) => d.is_favorite),
    [selectedDocumentIds, filteredDocs],
  );

  // Espejo de foldersMap para que los callbacks lean el valor vigente sin
  // depender de él: incluirlo en sus deps los recrearía en cada carga de carpetas.
  const foldersMapRef = useRef(foldersMap);
  useEffect(() => {
    foldersMapRef.current = foldersMap;
  }, [foldersMap]);

  const handleToggleDept = useCallback(
    async (deptId: number) => {
      const existing = foldersMapRef.current[deptId];
      if (existing && existing.length > 0) return;

      setLoadingDeptIds((prev) => [...prev, deptId]);
      try {
        const res = await libraryService.getFolders(companySlug, deptId);
        setFoldersMap((prev) => ({ ...prev, [deptId]: res.folders || [] }));
      } catch (error) {
        console.error("Error al cargar carpetas:", error);
        notifyError(error, { action: "cargar las carpetas del departamento" });
      } finally {
        setLoadingDeptIds((prev) => prev.filter((id) => id !== deptId));
      }
    },
    [companySlug],
  );

  // Polling eliminado — las notificaciones llegan vía WebSocket (useLibraryNotifications)

  const departmentFolders = useMemo<DepartmentFolderGroup[]>(
    () =>
      departments.map((dept: any) => ({
        departmentId: dept.id,
        departmentName: dept.name,
        folders: foldersMap[dept.id] || [],
      })),
    [departments, foldersMap],
  );

  const handleFolderRefresh = useCallback(
    async (deptId: number) => {
      try {
        const res = await libraryService.getFolders(companySlug, deptId);
        setFoldersMap((prev) => ({ ...prev, [deptId]: res.folders || [] }));
      } catch (error) {
        console.error("Error al refrescar carpetas:", error);
        notifyError(error, { action: "refrescar las carpetas" });
      }
    },
    [companySlug],
  );

  const handleDropDocument = useCallback(
    async (
      documentIds: number[],
      folderPath: string,
      departmentId: number,
      departmentName: string,
      // Desde el árbol se navega a la carpeta destino; al soltar sobre una tarjeta
      // del panel se queda donde está, como en un explorador de archivos.
      navigate = true,
    ) => {
      if (!departmentId) return;
      setMovingDocument(true);
      try {
        // Solo con una carpeta abierta se sabe de dónde sale cada documento: al
        // buscar o en favoritos/recientes los resultados vienen de cualquier
        // carpeta y se mueve el documento mismo, no una réplica de la abierta.
        const sourcePath =
          quickAccess || isSearching
            ? undefined
            : selectedFolderPath && selectedFolderPath !== "/"
              ? selectedFolderPath
              : "/";

        if (documentIds.length === 1) {
          await libraryService.moveDocument(
            companySlug,
            documentIds[0],
            folderPath,
            departmentId,
            sourcePath,
          );
          toast.success("Documento movido exitosamente");
        } else {
          await libraryService.moveDocumentsBatch(companySlug, {
            document_ids: documentIds,
            department_id: departmentId,
            folder_path: folderPath,
            source_folder_path: sourcePath,
          });
          toast.success(
            `${documentIds.length} documentos movidos exitosamente`,
          );
        }

        // El destino se navega y se refresca tras la mutación para que el
        // documento aparezca en la nueva carpeta y el árbol quede al día.
        if (navigate) {
          setSelectedDeptName(departmentName);
          setSelectedFolderPath(folderPath);
        }
        setSelectedDocumentIds([]);

        // Mover documentos no cambia el árbol de carpetas: solo se piden los documentos.
        await fetchDocs();
      } catch (error: any) {
        notifyError(error, { action: "mover los documentos" });
      } finally {
        setMovingDocument(false);
      }
    },
    [companySlug, selectedFolderPath, quickAccess, isSearching, fetchDocs],
  );

  const handleSelectFolder = useCallback(
    (folderPath: string, departmentName: string) => {
      setSelectedDeptName(departmentName);
      setSelectedFolderPath(folderPath);
      // Al cambiar de vista la selección anterior deja de tener sentido: se
      // limpia para no mover documentos que ya no están visibles.
      setSelectedDocumentIds([]);
      setMobileFolderOpen(false);
      setSection("carpetas");
    },
    [setSection],
  );

  const handleQuickAccess = useCallback(
    (value: QuickAccess) => {
      setSection(value === "favorites" ? "favoritos" : "recientes");
      setSelectedDocumentIds([]);
      setMobileFolderOpen(false);
    },
    [setSection],
  );

  const handleBatchMoveSuccess = useCallback(
    async (departmentId: number, folderPath: string) => {
      const target = departments.find(
        (d) => Number(d.id) === Number(departmentId),
      );

      setSelectedDocumentIds([]);
      setMoveDialogOpen(false);
      setSection("carpetas");

      // Solo hacen falta los documentos: el árbol de carpetas no cambia al
      // mover documentos, y el grupo por departamento y carpeta sale de ellos.
      await fetchDocs();

      if (target) {
        setSelectedDeptName(target.name);
        setSelectedFolderPath(folderPath);
      }
    },
    [departments, fetchDocs, setSection],
  );

  useLibraryNotifications(
    user?.id ? Number(user.id) : undefined,
    refreshPendingCount,
  );

  // Los marcadores del documento (favorito, último acceso) se cambian en la
  // caché del listado para verse al instante, sin esperar otra consulta.
  const patchDocument = useCallback(
    (id: number, patch: Partial<Document>) => {
      queryClient.setQueryData<{
        grouped: Record<string, Document[]>;
        visibleDepartmentNames: string[];
      }>(["library-documents", companySlug], (old) =>
        old
          ? {
              ...old,
              grouped: Object.fromEntries(
                Object.entries(old.grouped).map(([department, docs]) => [
                  department,
                  docs.map((d) => (d.id === id ? { ...d, ...patch } : d)),
                ]),
              ),
            }
          : old,
      );
    },
    [queryClient, companySlug],
  );

  const handleToggleFavorite = useCallback(
    async (id: number, favorite: boolean) => {
      patchDocument(id, { is_favorite: favorite });
      try {
        await libraryService.setFavorite(companySlug, id, favorite);
      } catch (error) {
        patchDocument(id, { is_favorite: !favorite });
        notifyError(error, { action: "actualizar los favoritos" });
      }
    },
    [companySlug, patchDocument],
  );

  // Acciones sobre la selección: un solo viaje al servidor por acción.
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const handleBulkFavorite = useCallback(
    async (ids: number[], favorite: boolean) => {
      ids.forEach((id) => patchDocument(id, { is_favorite: favorite }));
      try {
        await libraryService.setFavoriteBatch(companySlug, ids, favorite);
      } catch (error) {
        ids.forEach((id) => patchDocument(id, { is_favorite: !favorite }));
        notifyError(error, { action: "actualizar los favoritos" });
      }
    },
    [companySlug, patchDocument],
  );

  const docsRef = useRef<Document[]>([]);
  useEffect(() => {
    docsRef.current = filteredDocs;
  }, [filteredDocs]);

  // Estable a propósito: si dependiera de la lista, cada filtro, favorito o
  // apertura lo recrearía y repintaría TODAS las filas (que están memoizadas).
  const handleViewDocument = useCallback(
    (id: number) => {
      const doc = docsRef.current.find((d) => d.id === id);
      const ext = (doc as any)?.file_type ?? null;
      if (hasNoPreview(ext)) {
        toast.info(NO_PREVIEW_MESSAGE);
        return;
      }
      setViewingDocId(id);
      setViewingFileExt(ext);
      setIsViewerOpen(true);

      // Reciente al instante; el servidor lo anota aparte y, si falla, no importa.
      patchDocument(id, { opened_at: new Date().toISOString() });
      libraryService.markOpened(companySlug, id).catch(() => {});
    },
    [patchDocument, companySlug],
  );

  const handleDocRefresh = useCallback(async () => {
    await fetchDocs();
  }, [fetchDocs]);

  const breadcrumbText = useMemo(() => {
    if (!selectedFolderPath || selectedFolderPath === "/") return "Raíz";
    return selectedFolderPath.replace(/\//g, " > ").replace(/^ > /, "");
  }, [selectedFolderPath]);

  // Mover documentos exige ser director del departamento destino (o
  // administrador): los departamentos ajenos que solo comparten carpetas no se
  // ofrecen, porque el servidor los rechazaría.
  const moveTargetDepartments = useMemo(
    () =>
      departments
        .filter(
          (d) =>
            isSuperUser ||
            isDipDirector ||
            accessibleDepartmentIds.includes(Number(d.id)),
        )
        .map((d) => ({ id: Number(d.id), name: d.name as string })),
    [departments, isSuperUser, isDipDirector, accessibleDepartmentIds],
  );

  const currentDeptForDialog = useMemo(() => {
    if (!selectedDeptName) return null;
    return departments.find((d) => d.name === selectedDeptName) || null;
  }, [selectedDeptName, departments]);

  const currentFoldersForDialog = useMemo(() => {
    if (!selectedDeptName) return [];
    // Find in recursive departmentFolders
    const find = (
      list: DepartmentFolderGroup[],
    ): DepartmentFolderGroup | null => {
      for (const g of list) {
        if (g.departmentName === selectedDeptName) return g;
        if (g.descendants && g.descendants.length > 0) {
          const r = find(g.descendants);
          if (r) return r;
        }
      }
      return null;
    };
    const group = find(departmentFolders);
    return group?.folders || [];
  }, [selectedDeptName, departmentFolders]);

  // Carpetas que contiene la que se está viendo (o las de primer nivel en la
  // raíz) y su carpeta superior, para recorrerlas desde el panel de documentos.
  const { subfolders, parentFolderPath } = useMemo(() => {
    const atRoot = !selectedFolderPath || selectedFolderPath === "/";
    if (atRoot) {
      return { subfolders: currentFoldersForDialog, parentFolderPath: null };
    }
    const find = (nodes: FolderNode[]): FolderNode | null => {
      for (const node of nodes) {
        if (node.path === selectedFolderPath) return node;
        const found = find(node.children);
        if (found) return found;
      }
      return null;
    };
    const parent = selectedFolderPath.slice(
      0,
      selectedFolderPath.lastIndexOf("/"),
    );
    return {
      subfolders: find(currentFoldersForDialog)?.children ?? [],
      parentFolderPath: parent || "/",
    };
  }, [selectedFolderPath, currentFoldersForDialog]);

  // Scroll lock del drawer de carpetas en móvil: mientras esté abierto la
  // página de fondo no debe moverse.
  useEffect(() => {
    if (!mobileFolderOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileFolderOpen]);

  // Escape cierra el panel lateral abierto. Si encima hay un diálogo, este ya
  // atendió la tecla (Radix la marca como atendida) y el panel se queda.
  const sidePanelOpen = auditTarget !== null || shareRequestsOpen;
  useEffect(() => {
    if (!sidePanelOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setAuditTarget(null);
      setShareRequestsOpen(false);
      refreshPendingCount();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidePanelOpen, refreshPendingCount]);

  // «/» lleva al buscador, como en tantos exploradores y gestores web. No actúa
  // si ya se está escribiendo o si hay un diálogo, menú, visor o panel abierto.
  const overlayOpen =
    isViewerOpen ||
    auditTarget !== null ||
    shareRequestsOpen ||
    mobileFolderOpen;
  useEffect(() => {
    if (overlayOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.defaultPrevented ||
        isInteractiveTarget(event.target) ||
        hasOpenOverlay()
      )
        return;

      const input = document.querySelector<HTMLInputElement>(
        '[data-tour="biblioteca-search-input"] input',
      );
      if (!input) return;
      event.preventDefault();
      input.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [overlayOpen]);

  const { registerTour, unregisterTour } = useTourContext();

  useEffect(() => {
    registerTour(
      "biblioteca-principal",
      "Biblioteca Digital",
      bibliotecaPageSteps,
      { onlyVisible: true },
    );
    return () => unregisterTour("biblioteca-principal");
  }, [registerTour, unregisterTour]);

  // Estables para que el árbol (memoizado) no se repinte con cada tecla del buscador.
  const openRename = useCallback(
    (node: FolderNode, departmentId: number, departmentName: string) =>
      setRenameTarget({ node, departmentId, departmentName }),
    [],
  );
  const openDelete = useCallback(
    (node: FolderNode, departmentId: number, departmentName: string) =>
      setDeleteTarget({ node, departmentId, departmentName }),
    [],
  );
  const openAccess = useCallback(
    (node: FolderNode, departmentId: number, departmentName: string) =>
      setAccessTarget({ node, departmentId, departmentName }),
    [],
  );
  const openShare = useCallback(
    (node: FolderNode, departmentId: number, departmentName: string) =>
      setShareFolderTarget({ node, departmentId, departmentName }),
    [],
  );

  const openUpload = useCallback(() => setIsModalOpen(true), [setIsModalOpen]);
  const openGlobalHistory = useCallback(() => setAuditTarget("global"), []);
  const openShareRequests = useCallback(() => setShareRequestsOpen(true), []);
  const openFolderShares = useCallback(() => setFolderSharesOpen(true), []);
  const openDashboard = useCallback(() => setDashboardOpen(true), []);
  const openDownloadFolders = useCallback(
    () => setDownloadFoldersOpen(true),
    [],
  );

  // Mover desde el menú de un documento: si ya está en la selección se mueve
  // toda la selección; si no, solo ese documento.
  const selectedIdsRef = useRef<number[]>([]);
  useEffect(() => {
    selectedIdsRef.current = selectedDocumentIds;
  }, [selectedDocumentIds]);

  // Copiar es una réplica dentro del departamento del documento: todos los que
  // se copian deben ser de uno solo (en favoritos y recientes pueden mezclarse).
  const startCopy = useCallback(
    (ids: number[]) => {
      const names = new Set(
        docsRef.current
          .filter((d) => ids.includes(d.id))
          .map((d) => departmentNameOf(d)),
      );
      const department = moveTargetDepartments.find((d) => names.has(d.name));

      if (names.size !== 1 || !department) {
        toast.error(
          names.size > 1
            ? "Seleccione documentos de un solo departamento para copiarlos."
            : "No puede copiar documentos de ese departamento.",
        );
        return;
      }
      setCopyTarget({ ids, department });
    },
    [moveTargetDepartments],
  );

  // Desde el menú de un documento: si ya está seleccionado se copia toda la
  // selección; si no, solo ese documento.
  const handleCopyDocument = useCallback(
    (id: number) => {
      const current = selectedIdsRef.current;
      startCopy(current.includes(id) ? current : [id]);
    },
    [startCopy],
  );

  const handleMoveDocument = useCallback((id: number) => {
    setSelectedDocumentIds((current) =>
      current.includes(id) ? current : [id],
    );
    setMoveDialogOpen(true);
  }, []);

  // Menú de clic derecho de las carpetas del panel de contenido.
  const getSubfolderActions = useCallback(
    (folder: FolderNode): MenuAction[] => {
      if (!currentDeptForDialog || !selectedDeptName) return [];
      const departmentId = Number(currentDeptForDialog.id);
      return folderActions({
        node: folder,
        canManage,
        onOpen: () => handleSelectFolder(folder.path, selectedDeptName),
        onRename: () => openRename(folder, departmentId, selectedDeptName),
        onAccess: () => openAccess(folder, departmentId, selectedDeptName),
        onShare: () => openShare(folder, departmentId, selectedDeptName),
        onDelete: () => openDelete(folder, departmentId, selectedDeptName),
      });
    },
    [
      currentDeptForDialog,
      selectedDeptName,
      canManage,
      handleSelectFolder,
      openRename,
      openAccess,
      openShare,
      openDelete,
    ],
  );

  // Clic derecho en un hueco del panel de contenido: lo que se hace «aquí».
  const backgroundMenu = useContextMenu();
  const backgroundActions: MenuAction[] =
    selectedDeptName && !quickAccess
      ? [
          ...(canManage
            ? ([
                {
                  key: "upload",
                  label: "Subir documento",
                  icon: UploadCloud,
                  tone: "blue",
                  onSelect: openUpload,
                },
                {
                  key: "folder",
                  label: "Nueva carpeta",
                  icon: FolderPlus,
                  tone: "blue",
                  onSelect: () => setCreateFolderOpen(true),
                },
              ] satisfies MenuAction[])
            : []),
          {
            key: "view",
            label: view === "grid" ? "Ver como lista" : "Ver como cuadrícula",
            icon: view === "grid" ? List : LayoutGrid,
            tone: "blue",
            separatorBefore: canManage,
            onSelect: () => setView(view === "grid" ? "list" : "grid"),
          },
        ]
      : [];

  // El panel de carpetas se usa dos veces: fijo en escritorio y dentro del
  // drawer móvil.
  const folderPanelBody = (
    <FolderSidebarContent
      loading={loading}
      trashOpen={trashOpen}
      quickAccess={quickAccess}
      onQuickAccessChange={handleQuickAccess}
      quickAccessCounts={{
        favorites: quickAccessDocs.favorites.length,
        recents: quickAccessDocs.recents.length,
      }}
      departmentFolders={departmentFolders}
      isMultiDept={isMultiDept}
      selectedDeptName={selectedDeptName}
      selectedFolderPath={selectedFolderPath}
      onSelectFolder={handleSelectFolder}
      onRename={openRename}
      onDelete={openDelete}
      onAccess={openAccess}
      onShare={openShare}
      onDropDocument={handleDropDocument}
      onToggleDept={handleToggleDept}
      loadingDeptIds={loadingDeptIds}
      canManage={canManage}
      companySlug={companySlug}
      onCloseMobile={() => setMobileFolderOpen(false)}
      onCreateFolder={() => setCreateFolderOpen(true)}
    />
  );

  // En favoritos, recientes o la papelera no hay carpeta abierta: subir desde
  // ahí no debe caer en la última carpeta que se miró.
  const detached = !!quickAccess || trashOpen;

  const folderParam =
    selectedFolderPath && selectedFolderPath !== "/" ? selectedFolderPath : "/";

  return (
    <ContentLayout
      title="Biblioteca Digital"
      loading={loading}
      loadingProgress={{
        completed:
          Number(!documentsQuery.isPending) +
          Number(!categoriesQuery.isPending) +
          Number(!pendingRequestsQuery.isPending),
        total: 3,
      }}
    >
      <div className="flex flex-col gap-6 lg:h-[calc(100dvh-8rem)]">
        <PageHeader />

        <div className="flex shrink-0 flex-col gap-2 border-b pb-4">
          <h1
            className="text-2xl font-semibold tracking-tight sm:text-3xl"
            data-tour="biblioteca-title"
          >
            Biblioteca Digital
          </h1>
          <p className="text-sm text-muted-foreground">
            Gestión de documentos técnicos y certificados de {companySlug}.
          </p>
        </div>

        <LibraryToolbar
          search={searchTerm}
          onSearchChange={setSearchTerm}
          category={selectedCategory}
          onCategoryChange={setSelectedCategory}
          categories={categoriesToDisplay}
          status={selectedStatus}
          onStatusChange={setSelectedStatus}
          sort={sortBy}
          onSortChange={setSortBy}
          view={view}
          onViewChange={setView}
          count={
            loading || trashOpen || (!selectedDeptName && !quickAccess)
              ? undefined
              : filteredDocs.length
          }
          trashOpen={trashOpen}
          onTrash={() => {
            setSelectedDocumentIds([]);
            setSection(trashOpen ? "carpetas" : "papelera");
          }}
          canManage={canManage}
          isDipDirector={isDipDirector}
          canViewDashboard={canViewDashboard}
          pendingRequestCount={pendingRequestCount}
          pendingFolderShareCount={pendingFolderShareCount}
          onUpload={openUpload}
          onHistory={openGlobalHistory}
          onRequests={openShareRequests}
          onFolderShares={openFolderShares}
          onDashboard={openDashboard}
          onDownloadFolders={openDownloadFolders}
        />

        {/* Explorador: carpetas a la izquierda, contenido a la derecha. En
            escritorio cada columna desplaza por dentro y la página no se mueve. */}
        <div className="relative flex min-h-112 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60 lg:min-h-0 lg:flex-1 lg:flex-row">
          {movingDocument && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-background/75">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p className="text-sm font-medium text-muted-foreground">
                Moviendo documentos...
              </p>
            </div>
          )}

          <aside className="hidden shrink-0 flex-col border-r lg:flex lg:w-72 xl:w-80">
            {folderPanelBody}
          </aside>

          <BibliotecaWorkspaceContent
            companySlug={companySlug}
            loading={loading}
            trashOpen={trashOpen}
            quickAccess={quickAccess}
            canManage={canManage}
            isDipDirector={isDipDirector}
            user={user}
            selectedDeptName={selectedDeptName}
            selectedFolderPath={selectedFolderPath}
            breadcrumbText={breadcrumbText}
            isSearching={isSearching}
            deferredSearch={deferredSearch}
            selectedCategory={selectedCategory}
            selectedStatus={selectedStatus}
            view={view}
            maxVideoMb={maxVideoMb}
            isFileDragging={isFileDragging}
            onFileDraggingChange={setIsFileDragging}
            onFilesDropped={(valid, emptyFolders) => {
              setDroppedEntries(valid);
              setDroppedEmptyFolders(emptyFolders);
              setIsModalOpen(true);
            }}
            onExitTrash={() => setSection("carpetas")}
            onRefreshDocs={fetchDocs}
            onOpenMobileFolders={() => setMobileFolderOpen(true)}
            onSelectFolder={handleSelectFolder}
            selectedDocumentIds={selectedDocumentIds}
            selectedDocumentsAllFavorite={selectedDocumentsAllFavorite}
            onSelectionChange={setSelectedDocumentIds}
            onOpenMoveDialog={() => setMoveDialogOpen(true)}
            onStartCopy={startCopy}
            onBulkFavorite={handleBulkFavorite}
            onOpenBulkDelete={() => setBulkDeleteOpen(true)}
            backgroundMenu={backgroundMenu}
            backgroundActions={backgroundActions}
            subfolders={subfolders}
            folderDocCounts={folderDocCounts}
            parentFolderPath={parentFolderPath}
            currentDeptId={
              currentDeptForDialog ? Number(currentDeptForDialog.id) : null
            }
            getSubfolderActions={getSubfolderActions}
            onDropDocument={handleDropDocument}
            filteredDocs={filteredDocs}
            folderParam={folderParam}
            overlayOpen={overlayOpen}
            onMoveDocument={handleMoveDocument}
            onCopyDocument={handleCopyDocument}
            onViewDocument={handleViewDocument}
            onToggleFavorite={handleToggleFavorite}
            onOpenUpload={() => setIsModalOpen(true)}
          />
        </div>
      </div>

      <BibliotecaOverlays
        companySlug={companySlug}
        canManage={canManage}
        isDipDirector={isDipDirector}
        detached={detached}
        isSearching={isSearching}
        selectedDeptName={selectedDeptName}
        selectedFolderPath={selectedFolderPath}
        onSelectedFolderPathChange={setSelectedFolderPath}
        currentDeptId={currentDeptForDialog?.id ?? null}
        departments={departments}
        currentFoldersForDialog={currentFoldersForDialog}
        departmentFolders={departmentFolders}
        groupedDocuments={groupedDocuments}
        loadingDeptIds={loadingDeptIds}
        moveTargetDepartments={moveTargetDepartments}
        isModalOpen={isModalOpen}
        onCloseUploadModal={() => {
          setIsModalOpen(false);
          setDroppedEntries([]);
          setDroppedEmptyFolders([]);
        }}
        droppedEntries={droppedEntries}
        droppedEmptyFolders={droppedEmptyFolders}
        onDocRefresh={handleDocRefresh}
        onFolderRefresh={handleFolderRefresh}
        viewingDocId={viewingDocId}
        viewingFileExt={viewingFileExt}
        isViewerOpen={isViewerOpen}
        onCloseViewer={() => setIsViewerOpen(false)}
        createFolderOpen={createFolderOpen}
        onCloseCreateFolder={() => setCreateFolderOpen(false)}
        renameTarget={renameTarget}
        onCloseRename={() => setRenameTarget(null)}
        shareFolderTarget={shareFolderTarget}
        onCloseShareFolder={() => setShareFolderTarget(null)}
        folderSharesOpen={folderSharesOpen}
        onCloseFolderShares={() => setFolderSharesOpen(false)}
        accessTarget={accessTarget}
        onCloseAccess={() => setAccessTarget(null)}
        deleteTarget={deleteTarget}
        onCloseDelete={() => setDeleteTarget(null)}
        auditTarget={auditTarget}
        onCloseAudit={() => setAuditTarget(null)}
        shareRequestsOpen={shareRequestsOpen}
        onCloseShareRequests={() => setShareRequestsOpen(false)}
        onRefreshPendingCount={refreshPendingCount}
        mobileFolderOpen={mobileFolderOpen}
        onCloseMobileFolder={() => setMobileFolderOpen(false)}
        folderPanelBody={folderPanelBody}
        dashboardOpen={dashboardOpen}
        onCloseDashboard={() => setDashboardOpen(false)}
        downloadFoldersOpen={downloadFoldersOpen}
        onCloseDownloadFolders={() => setDownloadFoldersOpen(false)}
        onToggleDept={handleToggleDept}
        copyTarget={copyTarget}
        onCloseCopyTarget={() => setCopyTarget(null)}
        bulkDeleteOpen={bulkDeleteOpen}
        onBulkDeleteOpenChange={setBulkDeleteOpen}
        selectedDocumentIds={selectedDocumentIds}
        onClearSelection={() => setSelectedDocumentIds([])}
        moveDialogOpen={moveDialogOpen}
        onCloseMoveDialog={() => setMoveDialogOpen(false)}
        onBatchMoveSuccess={handleBatchMoveSuccess}
        onFetchDocs={fetchDocs}
      />
    </ContentLayout>
  );
};

export default BibliotecaPage;
