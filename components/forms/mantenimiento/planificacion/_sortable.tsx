"use client";

import {
  DndContext,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { ReactNode } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Reordenar filas arrastrando su asa. Solo usa @dnd-kit/core: cada fila es a
 * la vez arrastrable y destino, y al soltar la fila ocupa el lugar de la que
 * tenía debajo (`onMove(origen, destino)`, mismos ids que `fields[].id`).
 */
export function SortableRows({
  onMove,
  children,
}: {
  onMove: (activeId: string, overId: string) => void;
  children: ReactNode;
}) {
  // La distancia mínima deja pasar los clics sueltos sobre el asa.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) {
      onMove(String(active.id), String(over.id));
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      {children}
    </DndContext>
  );
}

/**
 * Lista reordenable sobre un `useFieldArray`. `rows` son las filas visibles
 * (con su id estable y su posición real en el arreglo, que puede ser un
 * subconjunto: las de una parte) y `onMove` recibe posiciones reales — el
 * `move` del propio useFieldArray. Con `enabled` en falso pinta las filas
 * tal cual, sin asas.
 */
export function SortableList({
  rows,
  enabled,
  onMove,
  renderRow,
}: {
  rows: { id: string; index: number }[];
  enabled: boolean;
  onMove: (from: number, to: number) => void;
  renderRow: (
    row: { id: string; index: number },
    position: number,
  ) => ReactNode;
}) {
  if (!enabled) {
    return <>{rows.map((row, position) => renderRow(row, position))}</>;
  }

  const moveById = (activeId: string, overId: string) => {
    const from = rows.find((row) => row.id === activeId);
    const to = rows.find((row) => row.id === overId);
    if (from && to) onMove(from.index, to.index);
  };

  return (
    <SortableRows onMove={moveById}>
      {rows.map((row, position) => (
        <SortableRow
          key={row.id}
          id={row.id}
          label={`fila ${position + 1}`}
          onMoveBy={(offset) => {
            const target = rows[position + offset];
            if (target) onMove(row.index, target.index);
          }}
        >
          {renderRow(row, position)}
        </SortableRow>
      ))}
    </SortableRows>
  );
}

/**
 * Fila con asa de arrastre a la izquierda. Con el asa enfocada, ↑ y ↓ la
 * suben o bajan una posición (teclado y lectores de pantalla).
 */
export function SortableRow({
  id,
  label,
  onMoveBy,
  children,
}: {
  id: string;
  label: string;
  onMoveBy: (offset: -1 | 1) => void;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    setActivatorNodeRef,
    transform,
    isDragging,
  } = useDraggable({ id });
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={(node) => {
        setDragRef(node);
        setDropRef(node);
      }}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        "relative flex items-stretch gap-1 rounded-lg",
        isDragging && "z-20 opacity-80 shadow-lg",
        isOver && !isDragging && "ring-2 ring-primary/50",
      )}
    >
      <TooltipProvider disableHoverableContent>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              ref={setActivatorNodeRef}
              {...attributes}
              {...listeners}
              aria-label={`Mover ${label}`}
              onKeyDown={(event) => {
                if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                  event.preventDefault();
                  onMoveBy(event.key === "ArrowUp" ? -1 : 1);
                }
              }}
              className={cn(
                "flex w-5 shrink-0 touch-none items-center justify-center rounded-md text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                isDragging ? "cursor-grabbing" : "cursor-grab",
              )}
            >
              <GripVertical className="size-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent>
            Arrastre para ordenar (o use ↑ ↓ con el asa enfocada)
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
