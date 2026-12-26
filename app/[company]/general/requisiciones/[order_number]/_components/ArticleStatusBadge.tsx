"use client";

import { useEffect, useRef, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { ArticleLifecycleStage } from "@/types/purchase";
import {
  ARTICLE_STATUS_META,
  HOVER_CLOSE_DELAY_MS,
  HOVER_OPEN_DELAY_MS,
  LIFECYCLE_META,
} from "./requisition-detail.meta";

export const ArticleStatusBadge = ({
  status,
  lifecycleStage,
  hasReceptionAccess,
}: {
  status?: string | null;
  lifecycleStage?: ArticleLifecycleStage | null;
  hasReceptionAccess: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => clearTimers, []);

  const statusUI = ARTICLE_STATUS_META[status?.toUpperCase() ?? ""] ?? {
    label: status || "Pendiente",
    cls: ARTICLE_STATUS_META.PENDING.cls,
  };

  const lifecycle = lifecycleStage ? LIFECYCLE_META[lifecycleStage] : null;
  const baseCls =
    "relative inline-grid h-7 w-28 shrink-0 place-items-center rounded-md border px-2 text-xs font-semibold select-none";

  if (!lifecycle) {
    return (
      <span className={cn(baseCls, "cursor-default", statusUI.cls)}>
        <span className="whitespace-nowrap">{statusUI.label}</span>
      </span>
    );
  }

  const scheduleOpen = () => {
    clearTimers();
    openTimerRef.current = setTimeout(() => setOpen(true), HOVER_OPEN_DELAY_MS);
  };

  const scheduleClose = () => {
    clearTimers();
    closeTimerRef.current = setTimeout(
      () => setOpen(false),
      HOVER_CLOSE_DELAY_MS,
    );
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        clearTimers();
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Estado ${statusUI.label}. ${lifecycle.title}. Pulse para ver el detalle.`}
          onClick={() => clearTimers()}
          onPointerEnter={(e) => {
            if (e.pointerType !== "mouse") return;
            if (open) {
              clearTimers();
              return;
            }
            scheduleOpen();
          }}
          onPointerLeave={(e) => {
            if (e.pointerType !== "mouse") return;
            scheduleClose();
          }}
          className={cn(
            baseCls,
            "group cursor-pointer pr-6 transition-all hover:ring-2 hover:ring-current/20 active:scale-[0.98]",
            statusUI.cls,
          )}
        >
          <span className="whitespace-nowrap">{statusUI.label}</span>

          <span
            aria-hidden
            className={cn(
              "absolute top-1/2 right-1.5 grid size-4 -translate-y-1/2 place-items-center rounded-full transition-transform duration-150 group-hover:scale-110",
              lifecycle.sealCls,
            )}
          >
            <lifecycle.Icon className="size-2.5" />
          </span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="center"
        sideOffset={8}
        collisionPadding={12}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") clearTimers();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") scheduleClose();
        }}
        className="w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 p-3 text-left shadow-lg dark:border-slate-700/60"
      >
        <div className="flex items-start gap-2.5">
          <span
            className={cn(
              "mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg",
              lifecycle.headerIconCls,
            )}
          >
            <lifecycle.Icon className="size-4" />
          </span>

          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-semibold text-foreground">
              {lifecycle.title}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {lifecycle.text(hasReceptionAccess)}
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};
