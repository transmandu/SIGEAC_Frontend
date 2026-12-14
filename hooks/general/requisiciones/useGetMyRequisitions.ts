import { useDebounce } from "@/hooks/helpers/useDebounce";
import axios from "@/lib/axios";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { MyRequisition, RequisitionType } from "@/types/purchase";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ColumnFiltersState, SortingState } from "@tanstack/react-table";
import { useCallback, useState } from "react";

interface CursorPage {
  data: MyRequisition[];
  next_cursor: string | null;
  prev_cursor: string | null;
  has_more: boolean;
}

export interface MyRequisitionCounts {
  all: number;
  aeronautical: number;
  general: number;
  external?: number;
}

export type MyRequisitionTypeFilter = "ALL" | RequisitionType | "EXTERNAL";

export type MyRequisitionStatusFilter =
  | "ALL"
  | "CREATED"
  | "RECEIVED"
  | "IN_PROGRESS"
  | "QUOTED"
  | "APPROVED"
  | "REJECTED";

export type MyRequisitionSortDir = "desc" | "asc";

const EMPTY_COUNTS: MyRequisitionCounts = {
  all: 0,
  aeronautical: 0,
  general: 0,
  external: 0,
};

/**
 * Listado de "mis solicitudes", paginado por cursor.
 *
 * El alcance —todo, lo de almacén, o solo lo propio— lo decide el servidor a
 * partir del rol de quien consulta. Antes lo decidía esta pantalla sobre una
 * respuesta que ya traía las solicitudes de todos, de modo que las ajenas
 * viajaban al navegador aunque no se pintaran.
 *
 * Los conteos de los tabs vienen de su propio endpoint porque con paginación
 * por cursor el cliente solo tiene la página actual y no puede calcularlos.
 */
export const useGetMyRequisitions = () => {
  const { selectedCompany, selectedStation } = useCompanyStore();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [typeFilter, setTypeFilterState] =
    useState<MyRequisitionTypeFilter>("ALL");
  const [statusFilter, setStatusFilterState] =
    useState<MyRequisitionStatusFilter>("ALL");
  const [dateFrom, setDateFromState] = useState<string | undefined>(undefined);
  const [dateTo, setDateToState] = useState<string | undefined>(undefined);
  const [sortDir, setSortDirState] = useState<MyRequisitionSortDir>("desc");
  const [columnFilters, setColumnFiltersState] = useState<ColumnFiltersState>(
    [],
  );
  const [sorting, setSortingState] = useState<SortingState>([]);
  const [pageSize, setPageSizeState] = useState(15);
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null]);
  const cursor = cursorStack[cursorStack.length - 1];

  const resetPaging = useCallback(() => setCursorStack([null]), []);

  const rawOrderNumber =
    typeof columnFilters.find((f) => f.id === "order_number")?.value ===
    "string"
      ? (
          columnFilters.find((f) => f.id === "order_number")?.value as string
        ).trim()
      : "";
  const rawRequestedBy =
    typeof columnFilters.find((f) => f.id === "requested_by")?.value ===
    "string"
      ? (
          columnFilters.find((f) => f.id === "requested_by")?.value as string
        ).trim()
      : "";
  const rawJustification =
    typeof columnFilters.find((f) => f.id === "justification")?.value ===
    "string"
      ? (
          columnFilters.find((f) => f.id === "justification")?.value as string
        ).trim()
      : "";

  const orderNumber = useDebounce(rawOrderNumber, 350);
  const requestedBy = useDebounce(rawRequestedBy, 350);
  const justification = useDebounce(rawJustification, 350);

  const activeSort = sorting[0];
  const sortBy = activeSort?.id ?? undefined;
  const effectiveSortDir: MyRequisitionSortDir = activeSort
    ? activeSort.desc
      ? "desc"
      : "asc"
    : sortDir;

  const enabled = !!selectedCompany && !!selectedStation;
  const isExternalTab = typeFilter === "EXTERNAL";
  const type = typeFilter === "ALL" || isExternalTab ? undefined : typeFilter;
  const status = statusFilter === "ALL" ? undefined : statusFilter;
  const searchParam = debouncedSearch || undefined;

  const query = useQuery<CursorPage>({
    queryKey: [
      "requisitions-orders",
      "mine",
      selectedCompany?.slug,
      selectedStation,
      typeFilter,
      statusFilter,
      dateFrom,
      dateTo,
      sortBy,
      effectiveSortDir,
      orderNumber,
      requestedBy,
      justification,
      cursor,
      debouncedSearch,
      pageSize,
    ],
    queryFn: async () => {
      const endpoint = isExternalTab
        ? `/${selectedCompany?.slug}/${selectedStation}/my-requisition-orders/external`
        : `/${selectedCompany?.slug}/${selectedStation}/my-requisition-orders`;

      const { data } = await axios.get(endpoint, {
        params: isExternalTab
          ? {
              status,
              search: searchParam,
              order_number: orderNumber || undefined,
              requested_by: requestedBy || undefined,
              justification: justification || undefined,
              date_from: dateFrom,
              date_to: dateTo,
              sort_by: sortBy,
              sort_dir: effectiveSortDir,
            }
          : {
              type,
              status,
              order_number: orderNumber || undefined,
              requested_by: requestedBy || undefined,
              justification: justification || undefined,
              date_from: dateFrom,
              date_to: dateTo,
              sort_by: sortBy,
              sort_dir: effectiveSortDir,
              cursor: cursor ?? undefined,
              search: searchParam,
              per_page: pageSize,
            },
      });
      return data;
    },
    enabled,
    placeholderData: keepPreviousData,
  });

  // Los conteos no dependen del tab activo ni del cursor: son el total de cada
  // familia bajo la búsqueda y filtros vigentes, que es lo que cada tab anuncia.
  const countsQuery = useQuery<MyRequisitionCounts>({
    queryKey: [
      "requisitions-orders",
      "mine-counts",
      selectedCompany?.slug,
      selectedStation,
      debouncedSearch,
      orderNumber,
      requestedBy,
      justification,
      statusFilter,
      dateFrom,
      dateTo,
    ],
    queryFn: async () => {
      const { data } = await axios.get(
        `/${selectedCompany?.slug}/${selectedStation}/my-requisition-orders/counts`,
        {
          params: {
            search: searchParam,
            order_number: orderNumber || undefined,
            requested_by: requestedBy || undefined,
            justification: justification || undefined,
            status,
            date_from: dateFrom,
            date_to: dateTo,
          },
        },
      );
      return data;
    },
    enabled,
    placeholderData: keepPreviousData,
  });

  const isTransitioning = query.isPlaceholderData;

  const setDateRange = useCallback(
    (from?: string, to?: string) => {
      setDateFromState(from);
      setDateToState(to);
      resetPaging();
    },
    [resetPaging],
  );

  const setSortDir = useCallback(
    (value: MyRequisitionSortDir) => {
      setSortDirState(value);
      setSortingState([]);
      resetPaging();
    },
    [resetPaging],
  );

  return {
    ...query,
    data: query.data?.data,
    counts: countsQuery.data ?? EMPTY_COUNTS,
    isTransitioning,
    hasNextPage:
      !isTransitioning && !!query.data?.next_cursor && query.data.has_more,
    hasPrevPage: !isTransitioning && cursorStack.length > 1,
    pageIndex: cursorStack.length - 1,
    nextPage: () => {
      if (query.data?.next_cursor) {
        setCursorStack((stack) => [...stack, query.data!.next_cursor]);
      }
    },
    prevPage: () => {
      setCursorStack((stack) =>
        stack.length > 1 ? stack.slice(0, -1) : stack,
      );
    },
    search,
    setSearch: (value: string) => {
      setSearch(value);
      resetPaging();
    },
    typeFilter,
    setTypeFilter: (value: MyRequisitionTypeFilter) => {
      setTypeFilterState(value);
      resetPaging();
    },
    statusFilter,
    setStatusFilter: (value: MyRequisitionStatusFilter) => {
      setStatusFilterState(value);
      setColumnFiltersState((prev) => {
        const rest = prev.filter((f) => f.id !== "status");
        return value === "ALL" ? rest : [...rest, { id: "status", value }];
      });
      resetPaging();
    },
    columnFilters,
    setColumnFilters: (next: ColumnFiltersState) => {
      setColumnFiltersState(next);
      const nextStatus = next.find((f) => f.id === "status")?.value;
      setStatusFilterState(
        typeof nextStatus === "string" && nextStatus
          ? (nextStatus as MyRequisitionStatusFilter)
          : "ALL",
      );
      resetPaging();
    },
    sorting,
    setSorting: (next: SortingState) => {
      setSortingState(next);
      resetPaging();
    },
    dateFrom,
    dateTo,
    setDateRange,
    sortDir,
    setSortDir,
    pageSize,
    setPageSize: (value: number) => {
      setPageSizeState(value);
      resetPaging();
    },
  };
};
