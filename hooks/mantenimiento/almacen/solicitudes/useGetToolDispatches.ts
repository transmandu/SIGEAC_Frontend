import { DispatchGroupRow } from "@/app/[company]/almacen/solicitudes/salida/page";
import { useDebounce } from "@/hooks/helpers/useDebounce";
import axiosInstance from "@/lib/axios";
import { useCompanyStore } from "@/stores/CompanyStore";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";

export type ToolDispatchStatusFilter = "in_use" | "returned" | "all";

export type ToolDispatchStatus = "IN_USE" | "PARTIALLY_RETURNED" | "RETURNED";

export interface ToolDispatchMeta {
  id: number | null;
  status: ToolDispatchStatus;
  returned_at: string | null;
  loan_location?: string | null;
  total_count: number;
  pending_count: number;
  days_out: number;
}

export type ToolDispatchRow = DispatchGroupRow & {
  tool_dispatch?: ToolDispatchMeta;
};

interface CursorPage {
  data: ToolDispatchRow[];
  next_cursor: string | null;
  prev_cursor: string | null;
  has_more: boolean;
}

const DEFAULT_PAGE_SIZE = 50;

export const useGetToolDispatches = () => {
  const { selectedCompany, selectedStation } = useCompanyStore();

  const [search, setSearchState] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [status, setStatusState] = useState<ToolDispatchStatusFilter>("in_use");
  const [pageSize, setPageSizeState] = useState(DEFAULT_PAGE_SIZE);
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null]);

  const signature = `${selectedCompany?.slug ?? ""}:${selectedStation ?? ""}:${debouncedSearch}:${status}:${pageSize}`;
  const [lastSignature, setLastSignature] = useState(signature);
  let effectiveStack = cursorStack;
  if (signature !== lastSignature) {
    setLastSignature(signature);
    setCursorStack([null]);
    effectiveStack = [null];
  }

  const cursor = effectiveStack[effectiveStack.length - 1];

  const query = useQuery<CursorPage>({
    queryKey: [
      "tool-dispatches",
      selectedCompany?.slug,
      selectedStation,
      debouncedSearch,
      status,
      pageSize,
      cursor,
    ],
    queryFn: async () => {
      const { data } = await axiosInstance.get<CursorPage>(
        `/${selectedCompany?.slug}/${selectedStation}/tool-dispatch-order`,
        {
          params: {
            cursor: cursor ?? undefined,
            search: debouncedSearch.trim() || undefined,
            status,
            per_page: pageSize,
          },
        },
      );
      return data;
    },
    enabled: !!selectedCompany && !!selectedStation,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const setSearch = useCallback((value: string) => setSearchState(value), []);
  const setStatus = useCallback(
    (value: ToolDispatchStatusFilter) => setStatusState(value),
    [],
  );
  const setPageSize = useCallback((size: number) => setPageSizeState(size), []);

  const isTransitioning = query.isPlaceholderData;

  const nextPage = useCallback(() => {
    const next = query.data?.next_cursor;
    if (!next || isTransitioning) return;
    setCursorStack((prev) => [...prev, next]);
  }, [query.data?.next_cursor, isTransitioning]);

  const prevPage = useCallback(() => {
    if (isTransitioning) return;
    setCursorStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, [isTransitioning]);

  return {
    data: query.data?.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isTransitioning,
    isError: query.isError,
    refetch: query.refetch,
    search,
    setSearch,
    status,
    setStatus,
    nextPage,
    prevPage,
    hasNextPage:
      !isTransitioning && !!query.data?.next_cursor && !!query.data?.has_more,
    hasPrevPage: !isTransitioning && effectiveStack.length > 1,
    pageIndex: effectiveStack.length - 1,
    pageSize,
    setPageSize,
  };
};
