"use client";

import { useMemo, useState } from "react";
import { Boxes, Inbox, Search, X } from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetGeneralArticleIndividuals } from "@/hooks/mantenimiento/almacen/almacen_general/useGeneralArticleIndividuals";
import type { GeneralArticleIndividual } from "@/types/general-article-individual";
import { cn, formatQuantity } from "@/lib/utils";

interface GeneralIndividualsDialogProps {
  articleId: number | null;
  articleTitle?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STATUS_META: Record<
  string,
  { label: string; tone: "emerald" | "blue" | "amber" | "slate" }
> = {
  STORED: { label: "En almacén", tone: "emerald" },
  INTOOLBOX: { label: "En caja de herramientas", tone: "blue" },
  DISPATCHED: { label: "Despachado", tone: "amber" },
  MAINTENANCE: { label: "En mantenimiento", tone: "amber" },
  IN_TRANSFER: { label: "En traslado", tone: "blue" },
};

export function GeneralIndividualsDialog({
  articleId,
  articleTitle,
  open,
  onOpenChange,
}: GeneralIndividualsDialogProps) {
  const [filter, setFilter] = useState("");
  const { data, isLoading } = useGetGeneralArticleIndividuals(articleId, open);

  const items = useMemo(() => {
    const raw: GeneralArticleIndividual[] = (data?.individuals ?? []).filter(
      (i) => i.status !== "DISPOSED",
    );
    const term = filter.trim().toLowerCase();
    if (!term) return raw;

    return raw.filter((i) => {
      const code = (i.identifier ?? "").toLowerCase();
      return code.includes(term);
    });
  }, [data?.individuals, filter]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setFilter("");
        onOpenChange(next);
      }}
    >
      <FormDialogContent
        lockOutside={false}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="sm:max-w-2xl"
        icon={Boxes}
        title={articleTitle || "Unidades identificadas"}
        description="Listado en solo lectura de unidades identificadas de este artículo."
      >

        <div className="space-y-4">
          {(data?.individuals?.length ?? 0) > 6 && (
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Buscar por serial o identificador..."
                aria-label="Buscar por serial o identificador"
                className={cn(fieldClass, "pr-9 pl-9")}
              />
              {filter && (
                <button
                  type="button"
                  aria-label="Limpiar búsqueda"
                  onClick={() => setFilter("")}
                  className="absolute top-1/2 right-2.5 z-10 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          )}

          {isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-11 w-full rounded-xl" />
              ))}
            </div>
          ) : items.length === 0 && !(data?.summary?.anonymous ?? 0) ? (
            <EmptyState
              icon={Inbox}
              title="Sin unidades identificadas"
              description="No hay unidades activas que coincidan con la búsqueda."
            />
          ) : (
            <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
              {items.map((item) => {
                const meta = STATUS_META[item.status] ?? {
                  label: item.status,
                  tone: "slate" as const,
                };
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground tabular-nums wrap-anywhere">
                        {item.identifier || "Sin identificador"}
                      </p>
                    </div>
                    <TagBadge tone={meta.tone}>{meta.label}</TagBadge>
                  </div>
                );
              })}

              {(data?.summary?.anonymous ?? 0) > 0 && (
                <div className="flex items-center justify-between gap-2 bg-amber-500/8 px-4 py-3 text-sm dark:bg-amber-400/10">
                  <span className="font-medium text-amber-700 dark:text-amber-300">
                    Unidades sin identificar en stock
                  </span>
                  <TagBadge tone="amber" className="tabular-nums">
                    {formatQuantity(data?.summary?.anonymous ?? 0)}
                  </TagBadge>
                </div>
              )}
            </div>
          )}
        </div>
      </FormDialogContent>
    </Dialog>
  );
}
