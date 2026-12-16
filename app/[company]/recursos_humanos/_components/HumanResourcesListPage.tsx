"use client";

import React from "react";
import { Search } from "lucide-react";

import { ContentLayout } from "@/components/layout/ContentLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import type { ContentLoaderProps } from "@/components/misc/ContentLoader";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface HumanResourcesListPageProps {
  /** Título de la pestaña/ContentLayout. */
  title: string;
  heading: string;
  description: React.ReactNode;
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
  };
  /** Filtros extra junto al buscador. */
  filters?: React.ReactNode;
  /** Barra propia cuando `search`/`filters` no alcanzan. */
  toolbar?: React.ReactNode;
  /** `value` indefinido mientras carga o si falló: no se muestra un "0" falso. */
  count?: { value?: number; singular: string; plural: string };
  /** Pestañas de la pantalla entre el título y la barra de herramientas. */
  tabs?: React.ReactNode;
  /** Prefijo del `data-tour` del encabezado (`-title`). */
  tourPrefix?: string;
  /** `data-tour` de la barra de búsqueda y filtros. */
  toolbarTourId?: string;
  /** Botones de acción (solo icono) a la derecha de la barra, junto al contador. */
  toolbarActions?: React.ReactNode;
  fill?: boolean;
  loading?: boolean;
  loadingProgress?: ContentLoaderProps["progress"];
  children: React.ReactNode;
}

/**
 * Armazón propio de los listados del módulo Recursos Humanos, desacoplado de
 * `SettingsListPage` para evolucionar de forma independiente.
 */
export function HumanResourcesListPage({
  title,
  heading,
  description,
  search,
  filters,
  toolbar,
  count,
  tabs,
  tourPrefix,
  toolbarTourId,
  toolbarActions,
  fill = false,
  loading = false,
  loadingProgress,
  children,
}: HumanResourcesListPageProps) {
  const hasToolbar =
    !!search || !!filters || !!toolbar || !!count || !!toolbarActions;

  return (
    <ContentLayout
      title={title}
      loading={loading}
      loadingProgress={loadingProgress}
    >
      <div
        className={cn(
          "flex flex-col gap-6",
          fill && "md:h-[calc(100dvh-8rem)]",
        )}
      >
        <PageHeader />

        <div
          className="flex shrink-0 flex-col gap-2 border-b pb-4"
          data-tour={tourPrefix ? `${tourPrefix}-title` : undefined}
        >
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {heading}
          </h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>

        {tabs && <div className="shrink-0">{tabs}</div>}

        {hasToolbar && (
          <div
            data-tour={toolbarTourId}
            className="flex shrink-0 items-center justify-between gap-4 rounded-xl border border-slate-200/40 bg-slate-200/40 px-3 py-2 backdrop-blur-md max-sm:flex-col max-sm:items-stretch max-sm:gap-2 max-sm:p-2 dark:border-slate-700/60 dark:bg-slate-800/70 dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)]"
          >
            <div className="flex flex-wrap items-center gap-2 max-sm:flex-col max-sm:items-stretch max-sm:*:w-full!">
              {toolbar}
              {search && (
                <div className="relative w-64 sm:w-72 max-sm:w-full">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={search.value}
                    onChange={(e) => search.onChange(e.target.value)}
                    placeholder={search.placeholder}
                    className="h-8 border-slate-200/60 bg-white/80 pl-8 text-xs focus-visible:ring-1 focus-visible:ring-primary/40 max-sm:h-10 max-sm:text-base dark:border-slate-700/60 dark:bg-slate-900/60"
                  />
                </div>
              )}
              {filters}
            </div>

            {(count || toolbarActions) && (
              <div className="flex shrink-0 items-center gap-3 max-sm:justify-between">
                {toolbarActions && (
                  <div className="flex items-center gap-1.5">
                    {toolbarActions}
                  </div>
                )}

                {count && (
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {count.value === undefined
                      ? "—"
                      : `${count.value} ${count.value === 1 ? count.singular : count.plural}`}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {children}
      </div>
    </ContentLayout>
  );
}
