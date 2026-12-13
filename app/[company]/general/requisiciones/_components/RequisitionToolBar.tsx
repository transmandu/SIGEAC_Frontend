"use client";

import { Loader2, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MyRequisitionSortDir } from "@/hooks/general/requisiciones/useGetMyRequisitions";

import RequisitionDateFilter from "./RequisitionDateFilter";

interface Props {
  search: string;
  onSearchChange: (value: string) => void;
  isFetching?: boolean;
  totalCount?: number;
  dateFrom?: string;
  dateTo?: string;
  onDateRangeChange: (from?: string, to?: string) => void;
  sortDir: MyRequisitionSortDir;
  onSortDirChange: (dir: MyRequisitionSortDir) => void;
}

export function RequisitionToolBar({
  search,
  onSearchChange,
  isFetching = false,
  totalCount,
  dateFrom,
  dateTo,
  onDateRangeChange,
  sortDir,
  onSortDirChange,
}: Props) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/40 bg-slate-200/40 px-3 py-2 backdrop-blur-md max-sm:flex-col max-sm:items-stretch max-sm:gap-2 dark:border-slate-700/60 dark:bg-slate-800/70 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]">
      <div className="flex w-full flex-1 flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por nro., artículo, justificación o solicitante..."
            className="h-8 rounded-lg border-slate-200/60 bg-white/80 pr-8 pl-8 text-xs shadow-xs max-sm:h-10 max-sm:text-base dark:border-slate-700/60 dark:bg-slate-900/60"
          />
          {isFetching ? (
            <Loader2 className="absolute top-1/2 right-2.5 z-10 size-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
          ) : search.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute top-1/2 right-1 z-10 size-6 -translate-y-1/2"
              onClick={() => onSearchChange("")}
              aria-label="Limpiar búsqueda"
            >
              <X className="size-3.5 text-muted-foreground" />
            </Button>
          ) : null}
        </div>

        {/* En móvil las cabeceras de tabla se ocultan, así que el filtro de
            fecha y orden del servidor viven en la barra. */}
        <div className="w-full md:hidden">
          <RequisitionDateFilter
            variant="toolbar"
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateRangeChange={onDateRangeChange}
            sortDir={sortDir}
            onSortDirChange={onSortDirChange}
          />
        </div>
      </div>

      <span className="shrink-0 text-xs text-muted-foreground tabular-nums max-sm:text-right">
        {totalCount === undefined
          ? "—"
          : `${totalCount} ${totalCount === 1 ? "solicitud" : "solicitudes"}`}
      </span>
    </div>
  );
}
