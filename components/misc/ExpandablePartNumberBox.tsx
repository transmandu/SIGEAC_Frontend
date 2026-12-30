"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface ExpandablePartNumberBoxProps {
  items: string[];
  emptyLabel?: string;
  tone?: "slate" | "blue";
  className?: string;
}

/**
 * Caja de ancho fijo para listas de P/N (alternos o PMA) en tarjetas de
 * detalle. Arranca siempre plegada en una línea; si el contenido desborda
 * horizontalmente, muestra un botón discreto para expandirla hacia abajo sin
 * alterar el ancho de la tarjeta.
 */
export function ExpandablePartNumberBox({
  items,
  emptyLabel = "N/A",
  tone = "slate",
  className,
}: ExpandablePartNumberBoxProps) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const textRef = useRef<HTMLSpanElement | null>(null);

  const display = items.join(" / ");

  useEffect(() => {
    if (items.length === 0 && expanded) {
      setExpanded(false);
    }
  }, [items.length, expanded]);

  useEffect(() => {
    const el = textRef.current;
    if (!el || expanded) return;

    const check = () => {
      setOverflows(el.scrollWidth > el.clientWidth + 1);
    };

    check();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [display, expanded]);

  const showToggle = items.length > 0 && (overflows || expanded);

  return (
    <div
      className={cn(
        "flex min-w-0 items-start gap-1 rounded border border-dashed px-2 py-1 text-xs transition-colors",
        tone === "blue"
          ? "border-blue-300/60 text-blue-700 dark:border-blue-700/50 dark:text-blue-300"
          : "border-border/40 text-muted-foreground",
        className,
      )}
    >
      {expanded && items.length > 0 ? (
        <div className="flex min-w-0 flex-1 flex-wrap gap-1 py-0.5">
          {items.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className={cn(
                "inline-flex max-w-full items-center rounded-md border px-1.5 py-0.5 text-xs font-medium tabular-nums break-all",
                tone === "blue"
                  ? "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:border-blue-400/35 dark:bg-blue-400/12 dark:text-blue-300"
                  : "border-border/60 bg-muted/50 text-foreground/85 dark:border-slate-700 dark:bg-slate-800/70",
              )}
            >
              {item}
            </span>
          ))}
        </div>
      ) : (
        <span
          ref={textRef}
          className="min-w-0 flex-1 truncate leading-5"
        >
          {display || emptyLabel}
        </span>
      )}

      {showToggle && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              aria-label={expanded ? "Contraer lista" : "Ver todos"}
              className={cn(
                "mt-0.5 flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors hover:bg-muted/80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40",
                tone === "blue"
                  ? "text-blue-600 dark:text-blue-300"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <ChevronDown
                className={cn(
                  "size-3.5 transition-transform duration-150",
                  expanded && "rotate-180",
                )}
              />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" className="px-2 py-1 text-xs">
            {expanded ? "Contraer" : `Ver todos (${items.length})`}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
