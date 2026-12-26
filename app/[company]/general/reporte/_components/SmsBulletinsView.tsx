"use client";

import { useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  Inbox,
  Loader2,
} from "lucide-react";

import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { YearPicker } from "@/components/selects/YearPicker";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useGetSafetyBulletinsByYear } from "@/hooks/sms/boletin/useGetSafetyBulletinsByYear";
import { companyNow, formatCalendarDate } from "@/lib/date";
import { cn } from "@/lib/utils";

interface SmsBulletinsViewProps {
  company: string;
  mode: "authenticated" | "public";
}

export function SmsBulletinsView({ company, mode }: SmsBulletinsViewProps) {
  const [selectedYear, setSelectedYear] = useState<number>(() =>
    companyNow().getFullYear(),
  );

  const handleYearChange = (year: number | undefined) => {
    if (year !== undefined) {
      setSelectedYear(year);
    }
  };

  const getFullUrl = (documentUrl: string) =>
    documentUrl.startsWith("http")
      ? documentUrl
      : `${process.env.NEXT_PUBLIC_STORAGE_BASE_URL || ""}${documentUrl}`;

  const handleDocumentClick = (documentUrl: string) => {
    window.open(getFullUrl(documentUrl), "_blank", "noopener,noreferrer");
  };

  const handleDownload = (
    documentUrl: string,
    title: string,
    e: React.MouseEvent,
  ) => {
    e.stopPropagation();

    const fullUrl = getFullUrl(documentUrl);
    const link = document.createElement("a");
    link.href = fullUrl;

    const fileName =
      fullUrl.split("/").pop() || `${title.replace(/\s+/g, "_")}.pdf`;
    link.download = fileName;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const {
    data: bulletinsByYear,
    isLoading: bulletinsLoading,
    error: bulletinsError,
    refetch,
  } = useGetSafetyBulletinsByYear({
    company,
    year: selectedYear?.toString() || "",
  });

  return (
    <TooltipProvider delayDuration={200}>
      <div
        className={cn(
          "flex flex-col gap-6",
          mode === "public" && "py-4 sm:py-6 lg:py-8",
        )}
      >
        {mode === "public" && (
          <header className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl lg:text-4xl">
              Boletines de SMS
            </h1>
            <p className="mx-auto mt-2.5 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Consulte los últimos boletines, directrices y mejores prácticas
              del Sistema de Gestión de Seguridad Operacional.
            </p>
          </header>
        )}

        {/* Barra de filtro por año */}
        <div
          className={cn(
            "flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/40 bg-slate-200/40 px-4 py-3 backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/70",
            mode === "public" ? "justify-center" : "justify-between",
          )}
        >
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
            <span className="text-xs font-medium text-muted-foreground">
              Año de publicación
            </span>
            <div className="w-full sm:w-40">
              <YearPicker
                value={selectedYear}
                onValueChange={handleYearChange}
                placeholder="Seleccione un año"
                className="h-8 border-slate-200/60 bg-white/80 text-xs max-sm:h-10 max-sm:text-base dark:border-slate-700/60 dark:bg-slate-900/60"
              />
            </div>
          </div>

          {mode === "authenticated" && !bulletinsLoading && !bulletinsError && (
            <span className="text-xs text-muted-foreground tabular-nums">
              {bulletinsByYear?.length ?? 0}{" "}
              {bulletinsByYear?.length === 1 ? "boletín" : "boletines"} en{" "}
              {selectedYear}
            </span>
          )}
        </div>

        {/* Contenido */}
        {bulletinsLoading ? (
          <div className="flex min-h-64 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : bulletinsError ? (
          <div className="rounded-xl border border-slate-200 bg-white py-12 dark:border-slate-700/60 dark:bg-slate-900/60">
            <EmptyState
              icon={AlertCircle}
              tone="error"
              title="No se pudieron cargar los boletines"
              description="Ocurrió un error al consultar los comunicados del año seleccionado."
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => refetch()}
                >
                  Reintentar
                </Button>
              }
            />
          </div>
        ) : !bulletinsByYear?.length ? (
          <div className="rounded-xl border border-slate-200 bg-white py-12 dark:border-slate-700/60 dark:bg-slate-900/60">
            <EmptyState
              icon={Inbox}
              title={`Sin boletines disponibles en ${selectedYear}`}
              description="Seleccione otro año para consultar los comunicados publicados anteriormente."
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {bulletinsByYear.map((bulletin) => {
              const monthLabel = formatCalendarDate(bulletin.date, "MMMM", "—");
              const formattedDate = formatCalendarDate(
                bulletin.date,
                "short",
                "—",
              );

              return (
                <article
                  key={bulletin.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-primary/40 dark:border-slate-700/60 dark:bg-slate-900/60"
                >
                  <div className="relative aspect-16/10 w-full overflow-hidden border-b border-border/60 bg-muted/40">
                    {bulletin.image ? (
                      <Image
                        src={`${process.env.NEXT_PUBLIC_STORAGE_BASE_URL}${bulletin.image}`}
                        alt={bulletin.title}
                        fill
                        sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <FileText className="size-8 text-muted-foreground/40" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-2.5 p-4">
                    <TagBadge tone="sky" className="capitalize">
                      {monthLabel}
                    </TagBadge>

                    <h2 className="text-sm font-semibold leading-snug text-foreground">
                      {bulletin.title}
                    </h2>

                    <p className="line-clamp-3 text-xs text-muted-foreground sm:text-sm">
                      {bulletin.description}
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {formattedDate}
                      </span>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {bulletin.document && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="size-8 rounded-md"
                                aria-label="Descargar boletín"
                                onClick={(e) =>
                                  handleDownload(
                                    bulletin.document!,
                                    bulletin.title,
                                    e,
                                  )
                                }
                              >
                                <Download className="size-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Descargar boletín</TooltipContent>
                          </Tooltip>
                        )}

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!bulletin.document}
                          className="h-8 gap-1.5 rounded-md px-3 text-xs"
                          onClick={() => {
                            if (bulletin.document) {
                              handleDocumentClick(bulletin.document);
                            }
                          }}
                        >
                          <ExternalLink className="size-3.5" />
                          Ver
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
