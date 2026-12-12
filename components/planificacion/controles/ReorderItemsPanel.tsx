"use client";

import { ArrowUpDown, Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import {
  useReorderControlItems,
  type OrderableControlResource,
} from "@/actions/mantenimiento/planificacion/control_mantenimiento/actions";
import {
  SortableRow,
  SortableRows,
} from "@/components/forms/mantenimiento/planificacion/_sortable";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useCompanyStore } from "@/stores/CompanyStore";

export interface ReorderableItem {
  id: number;
  label: string;
}

/**
 * Reemplaza la tabla de un grupo mientras se reordena: una fila compacta por
 * ítem (solo su nombre) que se arrastra, y se guarda de una vez al terminar.
 */
export function ReorderItemsPanel({
  resource,
  controlId,
  items,
  onClose,
}: {
  resource: OrderableControlResource;
  controlId: string | number;
  items: ReorderableItem[];
  onClose: () => void;
}) {
  const { selectedCompany } = useCompanyStore();
  const { reorderControlItems } = useReorderControlItems();
  const [order, setOrder] = useState(items);

  const moveItem = (from: number, to: number) =>
    setOrder((current) => {
      if (
        from < 0 ||
        to < 0 ||
        from >= current.length ||
        to >= current.length
      ) {
        return current;
      }
      const next = [...current];
      next.splice(to, 0, next.splice(from, 1)[0]);
      return next;
    });

  const moveById = (activeId: string, overId: string) =>
    moveItem(
      order.findIndex((item) => String(item.id) === activeId),
      order.findIndex((item) => String(item.id) === overId),
    );

  const changed = order.some((item, index) => item.id !== items[index]?.id);

  const save = async () => {
    if (changed) {
      try {
        await reorderControlItems.mutateAsync({
          company: selectedCompany!.slug,
          resource,
          controlId,
          itemIds: order.map((item) => item.id),
        });
      } catch {
        // El aviso del error ya lo mostró la mutación; se queda en el panel.
        return;
      }
    }
    onClose();
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Arrastre las filas para ordenarlas. El orden queda guardado para todos
        los usuarios.
      </p>
      <div className="space-y-1.5">
        <SortableRows onMove={moveById}>
          {order.map((item, index) => (
            <SortableRow
              key={item.id}
              id={String(item.id)}
              label={item.label}
              onMoveBy={(offset) => moveItem(index, index + offset)}
            >
              <div className="rounded-lg border border-slate-400/40 bg-muted/20 px-3 py-2.5 text-sm font-medium dark:border-slate-600/40">
                {item.label}
              </div>
            </SortableRow>
          ))}
        </SortableRows>
      </div>
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          disabled={reorderControlItems.isPending}
        >
          Cancelar
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={save}
          disabled={!changed || reorderControlItems.isPending}
        >
          {reorderControlItems.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            "Guardar orden"
          )}
        </Button>
      </div>
    </div>
  );
}

/**
 * Orden manual de un grupo de ítems. El estado vive aquí, pero el botón y la
 * tabla van en sitios distintos de la pantalla (el botón en las acciones del
 * encabezado de la sección, junto a "Formato INAC" y "Añadir"), así que se
 * entregan por separado: `button` para las acciones y `wrap(tabla)` para el
 * cuerpo, que mientras se ordena se reemplaza por el panel. `items` es el
 * grupo completo (sin los filtros de la pantalla) para que las posiciones no
 * se mezclen con las de filas ocultas.
 */
export function ReorderableGroup({
  resource,
  controlId,
  items,
  disabled,
  children,
}: {
  resource: OrderableControlResource;
  controlId: string | number;
  items: ReorderableItem[];
  disabled?: boolean;
  children: (parts: {
    button: ReactNode;
    wrap: (content: ReactNode) => ReactNode;
  }) => ReactNode;
}) {
  const [ordering, setOrdering] = useState(false);

  const button =
    !disabled && !ordering && items.length > 1 ? (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-primary"
            onClick={() => setOrdering(true)}
          >
            <ArrowUpDown className="size-3.5" />
            Ordenar filas
          </Button>
        </TooltipTrigger>
        <TooltipContent>Cambiar el orden de las filas</TooltipContent>
      </Tooltip>
    ) : null;

  const wrap = (content: ReactNode) =>
    ordering ? (
      <ReorderItemsPanel
        resource={resource}
        controlId={controlId}
        items={items}
        onClose={() => setOrdering(false)}
      />
    ) : (
      content
    );

  return <>{children({ button, wrap })}</>;
}
