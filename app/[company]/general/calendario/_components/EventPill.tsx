"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { format } from "date-fns";
import { es } from "date-fns/locale";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { LocalCalendarEvent } from "./types";

/** Gris slate neutro para eventos sin categoría/color asignado. */
const DEFAULT_NEUTRAL_COLOR = "#64748b";

function hexToRgba(hex: string, alpha: number): string | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;

  const value = parseInt(match[1], 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface EventPillProps {
  event: LocalCalendarEvent;
  label: string;
  dayKey?: string;
  isOverlayPreview?: boolean;
  onClick: () => void;
}

export function EventPill({
  event,
  label,
  dayKey,
  isOverlayPreview,
  onClick,
}: EventPillProps) {
  const isMarker = event.display === "marker";
  const canDrag = Boolean(event.editable || event.draggable);
  const moveId = dayKey ? `${event.id}:${dayKey}` : event.id;
  const resizeId = dayKey
    ? `resize:${event.id}:${dayKey}`
    : `resize:${event.id}`;

  const {
    setNodeRef: setMoveNode,
    listeners: moveListeners,
    attributes: moveAttributes,
    transform,
    isDragging,
  } = useDraggable({
    id: moveId,
    disabled: !canDrag || isOverlayPreview,
    data: { kind: "move", event },
  });

  const {
    setNodeRef: setResizeNode,
    listeners: resizeListeners,
    attributes: resizeAttributes,
  } = useDraggable({
    id: resizeId,
    disabled: !canDrag || isMarker || isOverlayPreview,
    data: { kind: "resize", event },
  });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  const timePrefix =
    !event.allDay && !isMarker
      ? format(event.start, "HH:mm", { locale: es })
      : null;

  const tooltipText = event.allDay
    ? event.title
    : `${format(event.start, "HH:mm", { locale: es })} · ${event.title}`;

  const color = event.color?.trim() || DEFAULT_NEUTRAL_COLOR;
  const bg = hexToRgba(color, isMarker ? 0.1 : 0.14) ?? "hsl(var(--muted))";
  const borderTint = hexToRgba(color, isMarker ? 0.24 : 0.28) ?? "transparent";

  const pillEl = (
    <div
      ref={setMoveNode}
      style={{
        ...style,
        backgroundColor: bg,
        borderColor: borderTint,
        borderLeftColor: color,
        borderLeftStyle: "solid",
        color,
      }}
      {...moveListeners}
      {...moveAttributes}
      onClick={onClick}
      className={cn(
        "group/pill relative flex w-full cursor-pointer items-center gap-1.5 overflow-hidden rounded-md border border-l-[3px] px-1.5 py-0.5 text-left text-xs leading-snug transition-all duration-150 hover:shadow-xs hover:brightness-95 dark:brightness-115 dark:hover:brightness-125",
        isMarker && "border-dashed",
        isDragging && "opacity-40",
      )}
    >
      {timePrefix && (
        <span className="shrink-0 font-semibold tabular-nums opacity-85">
          {timePrefix}
        </span>
      )}

      <span className="min-w-0 truncate font-semibold">{label}</span>

      {canDrag && !isOverlayPreview && (
        <div
          ref={setResizeNode}
          {...resizeListeners}
          {...resizeAttributes}
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-x-0 bottom-0 h-1 cursor-ns-resize opacity-0 transition-opacity group-hover/pill:opacity-80"
          style={{ backgroundColor: color }}
        />
      )}
    </div>
  );

  if (isOverlayPreview) return pillEl;

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>{pillEl}</TooltipTrigger>
        <TooltipContent side="top" className="max-w-64 text-xs">
          {tooltipText}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
