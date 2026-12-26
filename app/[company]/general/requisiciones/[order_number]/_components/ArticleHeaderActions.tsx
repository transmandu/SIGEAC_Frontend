"use client";

import { useState } from "react";
import { FileBadge, NotebookPen } from "lucide-react";
import { TransitUpdatesReadOnlyDialog } from "@/components/dialogs/mantenimiento/almacen/TransitUpdatesReadOnlyDialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { ArticleLifecycleStage } from "@/types/purchase";

export const ArticleTransitButton = ({
  articleId,
  stage,
  count = 0,
  description,
}: {
  articleId?: number | null;
  stage?: ArticleLifecycleStage | null;
  count?: number;
  description?: string | null;
}) => {
  const [open, setOpen] = useState(false);

  if (!articleId || (stage !== "TRANSIT" && count === 0)) return null;

  const label =
    count > 0
      ? `Seguimiento del envío (${count} ${count === 1 ? "novedad" : "novedades"})`
      : "Ver seguimiento del envío";

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={label}
            onClick={() => setOpen(true)}
            className="relative grid size-7 place-items-center rounded-md border border-slate-200/80 bg-background/80 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-95 dark:border-slate-700/60 dark:bg-slate-900/60"
          >
            <NotebookPen className="size-3.5" aria-hidden />
            {count > 0 && (
              <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground tabular-nums">
                {count}
              </span>
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          {label}
        </TooltipContent>
      </Tooltip>

      {open && (
        <TransitUpdatesReadOnlyDialog
          articleId={articleId}
          open={open}
          onOpenChange={setOpen}
          description={description}
        />
      )}
    </>
  );
};

export const ArticleDocumentsPopover = ({
  partNumber,
  documentTypes,
}: {
  partNumber?: string | null;
  documentTypes?: {
    id: number;
    name: string;
    regulation?: string | null;
  }[];
}) => {
  const count = documentTypes?.length ?? 0;
  const hasDocs = count > 0;
  const label = hasDocs
    ? `Documentos requeridos (${count})`
    : "Sin documentos requeridos";

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={!hasDocs}
              aria-label={label}
              className={cn(
                "relative grid size-7 place-items-center rounded-md border transition-colors",
                hasDocs
                  ? "border-slate-200/80 bg-background/80 text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-95 data-[state=open]:border-primary/40 data-[state=open]:bg-primary/10 data-[state=open]:text-primary dark:border-slate-700/60 dark:bg-slate-900/60"
                  : "cursor-not-allowed border-border/40 bg-muted/20 text-muted-foreground/35",
              )}
            >
              <FileBadge className="size-3.5" aria-hidden />
              {hasDocs && (
                <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-muted text-[10px] font-semibold text-foreground ring-1 ring-border tabular-nums">
                  {count}
                </span>
              )}
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          {label}
        </TooltipContent>
      </Tooltip>

      {hasDocs && (
        <PopoverContent
          align="end"
          sideOffset={8}
          collisionPadding={12}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 p-0 shadow-lg dark:border-slate-700/60"
        >
          <div className="flex items-center justify-between gap-2 border-b bg-linear-to-b from-slate-50 to-background px-3.5 py-2.5 dark:from-slate-900/60">
            <div className="min-w-0 leading-tight">
              <p className="text-xs font-semibold text-foreground">
                Documentos requeridos
              </p>
              {partNumber && (
                <p className="truncate text-xs text-muted-foreground">
                  P/N: {partNumber}
                </p>
              )}
            </div>
            <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
              {count}
            </span>
          </div>

          <ul className="max-h-60 divide-y divide-border/60 overflow-y-auto p-2.5">
            {documentTypes!.map((doc) => (
              <li key={doc.id} className="py-1.5 first:pt-0 last:pb-0">
                <p className="text-xs font-medium text-foreground wrap-anywhere">
                  {doc.name}
                </p>
                {doc.regulation && (
                  <p className="mt-0.5 text-xs text-muted-foreground wrap-anywhere">
                    {doc.regulation}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </PopoverContent>
      )}
    </Popover>
  );
};
