import { useDebounce } from "@/hooks/helpers/useDebounce";
import axios from "@/lib/axios";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { DateRangeFilterValue } from "@/components/tables/DataTableHeader";
import type { Requisition, RequisitionType } from "@/types/purchase";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ColumnFiltersState, SortingState } from "@tanstack/react-table";
import { useState } from "react";

interface CursorPage {
  data: Requisition[];
  next_cursor: string | null;
  prev_cursor: string | null;
  has_more: boolean;
  /** Total bajo los filtros vigentes, no de la página: lo cuenta el servidor. */
  total: number;
}

export interface PurchaseRequisitionFilters {
  status: string;
  priority: string;
}

const ALL = "ALL";

function getTextFilter(filters: ColumnFiltersState, id: string): string {
  const value = filters.find((f) => f.id === id)?.value;
  return typeof value === "string" ? value.trim() : "";
}

function getDateFilter(
  filters: ColumnFiltersState,
  id: string,
): DateRangeFilterValue {
  const value = filters.find((f) => f.id === id)?.value;
  return value && typeof value === "object"
    ? (value as DateRangeFilterValue)
    : {};
}

/**
 * Listado de requisiciones del módulo de compras, paginado por cursor.
 *
 * Búsqueda, filtros por columna y orden corren en el servidor: con paginación
 * por cursor el cliente solo tiene la página actual y no puede filtrar ni
 * ordenar en memoria el conjunto completo.
 */
export const useGetPurchaseRequisitions = (type: RequisitionType) => {
  const { selectedCompany, selectedStation } = useCompanyStore();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [filters, setFiltersState] = useState<PurchaseRequisitionFilters>({
    status: ALL,
    priority: ALL,
  });
  const [columnFilters, setColumnFiltersState] = useState<ColumnFiltersState>(
    [],
  );
  const [sorting, setSortingState] = useState<SortingState>([]);
  const [pageSize, setPageSizeState] = useState(15);
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null]);
  const cursor = cursorStack[cursorStack.length - 1];

  const resetPaging = () => setCursorStack([null]);

  const rawOrderNumber = getTextFilter(columnFilters, "order_number");
  const rawRequestedBy = getTextFilter(columnFilters, "requested_by");
  const rawJustification = getTextFilter(columnFilters, "justification");
  const columnStatus = getTextFilter(columnFilters, "status");
  const dateRange = getDateFilter(columnFilters, "submission_date");

  const orderNumber = useDebounce(rawOrderNumber, 350);
  const requestedBy = useDebounce(rawRequestedBy, 350);
  const justification = useDebounce(rawJustification, 350);

  const effectiveStatus =
    columnStatus || (filters.status === ALL ? undefined : filters.status);

  const activeSort = sorting[0];
  const sortBy = activeSort?.id ?? undefined;
  const sortDir = activeSort ? (activeSort.desc ? "desc" : "asc") : undefined;

  const query = useQuery<CursorPage>({
    queryKey: [
      "requisitions-orders",
      "purchase",
      selectedCompany?.slug,
      selectedStation,
      type,
      cursor,
      debouncedSearch,
      orderNumber,
      requestedBy,
      justification,
      effectiveStatus,
      filters.priority,
      dateRange.from,
      dateRange.to,
      sortBy,
      sortDir,
      pageSize,
    ],
    queryFn: async () => {
      const { data } = await axios.get(
        `/${selectedCompany?.slug}/${selectedStation}/purchase/requisition-orders`,
        {
          params: {
            type,
            cursor: cursor ?? undefined,
            search: debouncedSearch || undefined,
            order_number: orderNumber || undefined,
            requested_by: requestedBy || undefined,
            justification: justification || undefined,
            status: effectiveStatus,
            priority: filters.priority === ALL ? undefined : filters.priority,
            date_from: dateRange.from || undefined,
            date_to: dateRange.to || undefined,
            sort_by: sortBy,
            sort_dir: sortDir,
            per_page: pageSize,
          },
        },
      );
      return data;
    },
    enabled: !!selectedCompany && !!selectedStation,
    placeholderData: keepPreviousData,
  });

  const isTransitioning = query.isPlaceholderData;

  const setFilter = (key: keyof PurchaseRequisitionFilters, value: string) => {
    setFiltersState((current) => ({ ...current, [key]: value }));
    if (key === "status") {
      setColumnFiltersState((prev) => {
        const rest = prev.filter((f) => f.id !== "status");
        return value === ALL ? rest : [...rest, { id: "status", value }];
      });
    }
    resetPaging();
  };

  const setColumnFilters = (next: ColumnFiltersState) => {
    setColumnFiltersState(next);
    const nextStatus = getTextFilter(next, "status");
    setFiltersState((current) => ({
      ...current,
      status: nextStatus || ALL,
    }));
    resetPaging();
  };

  const setSorting = (next: SortingState) => {
    setSortingState(next);
    resetPaging();
  };

  return {
    ...query,
    data: query.data?.data,
    total: query.data?.total ?? 0,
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
    filters,
    setFilter,
    columnFilters,
    setColumnFilters,
    sorting,
    setSorting,
    pageSize,
    setPageSize: (value: number) => {
      setPageSizeState(value);
      resetPaging();
    },
  };
};
