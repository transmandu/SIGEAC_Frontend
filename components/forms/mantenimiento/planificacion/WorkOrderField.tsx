"use client";

import {
  CreateControlWorkOrderDialog,
  type CreatedWorkOrder,
} from "@/components/dialogs/mantenimiento/planificacion/CreateControlWorkOrderDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FormDescription,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useGetWorkOrdersByAircraft } from "@/hooks/mantenimiento/planificacion/useGetWorkOrdersByAircraft";
import { useCompanyStore } from "@/stores/CompanyStore";
import { FilePlus2 } from "lucide-react";
import { useMemo, useState } from "react";
import { SearchableSelect, hintClass, labelClass } from "./_theme";

interface WorkOrderFieldProps {
  value?: string;
  onChange: (workOrderId: string) => void;
  aircraftId: number | string;
  /** Qué atiende la orden; alimenta la cabecera del diálogo de creación. */
  subject: string;
  /** Lo mismo en limpio, para la descripción de la tarea de la orden. */
  taskDescription: string;
  /** OT ya atada al ítem: se avisa que viene precargada. */
  pendingWorkOrder?: { id: number | string; order_number: string } | null;
  /** Aclaración propia del control, bajo el campo. */
  hint?: string;
  /** false cuando la orden es obligatoria (cerrar un cumplimiento). */
  optional?: boolean;
  /** true al cerrar un cumplimiento: permite asociar también órdenes ya cerradas. */
  allowClosed?: boolean;
}

/**
 * Selector de Orden de Trabajo del formulario de cumplimiento.
 *
 * Lista solo las órdenes ABIERTAS de la aeronave: una cerrada ya no puede
 * recibir el trabajo de un cumplimiento que se está registrando ahora, y
 * ofrecerlas llenaba el desplegable de historia inservible. La excepción es la
 * que ya está seleccionada, que se muestra siempre para no "perder" en
 * silencio un valor que el usuario ve en el campo.
 *
 * Si la orden no existe todavía se crea desde acá, sin cerrar el formulario de
 * cumplimiento ni perder lo escrito: es el caso de un cumplimiento que se
 * registra sin que nadie haya abierto antes su orden.
 */
export function WorkOrderField({
  value,
  onChange,
  aircraftId,
  subject,
  taskDescription,
  pendingWorkOrder,
  hint,
  optional = true,
  allowClosed = false,
}: WorkOrderFieldProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { selectedCompany } = useCompanyStore();
  const { data: workOrders, isLoading } = useGetWorkOrdersByAircraft(
    selectedCompany?.slug,
    aircraftId,
  );

  const options = useMemo(
    () =>
      (workOrders ?? [])
        .filter(
          (wo) =>
            allowClosed || wo.status !== "CLOSED" || String(wo.id) === value,
        )
        .map((wo) => ({ ...wo, name: wo.order_number })),
    [workOrders, value, allowClosed],
  );

  const selectedWorkOrder = useMemo(
    () => options.find((wo) => String(wo.id) === value),
    [options, value],
  );

  return (
    <>
      <FormItem className="w-full">
        <FormLabel className={labelClass}>
          Orden de Trabajo
          {optional && (
            <span className="text-xs text-muted-foreground"> (Opcional)</span>
          )}
        </FormLabel>

        {pendingWorkOrder && (
          <p className="text-xs text-muted-foreground">
            Precargada la OT {pendingWorkOrder.order_number}, abierta para
            resolver este ítem.
          </p>
        )}

        <div className="flex items-center gap-1">
          <SearchableSelect
            options={options}
            value={value}
            loading={isLoading}
            placeholder={
              options.length
                ? "Seleccione..."
                : allowClosed
                  ? "Sin Órdenes de Trabajo"
                  : "Sin Órdenes de Trabajo abiertas"
            }
            searchPlaceholder="Buscar por número o descripción..."
            emptyLabel={
              allowClosed
                ? "No se encontró ninguna orden de trabajo."
                : "No se encontró ninguna orden de trabajo abierta."
            }
            onSelect={(wo) => onChange(String(wo.id))}
            searchText={(wo) =>
              `${wo.order_number} ${wo.description ?? ""} ${wo.status} ${wo.id}`
            }
            renderLabel={(wo) => (
              <span className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 font-medium">{wo.order_number}</span>
                <Badge
                  variant={wo.status === "CLOSED" ? "secondary" : "outline"}
                  className="shrink-0 text-[10px]"
                >
                  {wo.status === "CLOSED" ? "CERRADA" : "ABIERTA"}
                </Badge>
                {wo.description && (
                  <span className="truncate text-xs text-muted-foreground">
                    {wo.description}
                  </span>
                )}
              </span>
            )}
          />

          <TooltipProvider disableHoverableContent>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8 shrink-0 text-muted-foreground hover:text-primary"
                  onClick={() => setDialogOpen(true)}
                >
                  <FilePlus2 className="size-3.5" />
                  <span className="sr-only">Crear Orden de Trabajo</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Crear una Orden de Trabajo nueva para este cumplimiento
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {selectedWorkOrder?.status === "CLOSED" && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Esta orden de trabajo ya está cerrada; verifique que corresponda al
            cumplimiento que está registrando.
          </p>
        )}

        {hint && (
          <FormDescription className={hintClass}>{hint}</FormDescription>
        )}

        <FormMessage />
      </FormItem>

      {/* Fuera del FormItem: es un formulario propio, y anidarlo en el campo
          de otro formulario mezcla los dos contextos de react-hook-form. */}
      <CreateControlWorkOrderDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        aircraftId={aircraftId}
        subject={subject}
        taskDescription={taskDescription}
        // Queda seleccionada al instante: el usuario pidió crearla justamente
        // para usarla en este cumplimiento.
        onCreated={(created: CreatedWorkOrder) => onChange(String(created.id))}
      />
    </>
  );
}
