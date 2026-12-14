"use client";

import { useState } from "react";
import { ChevronDown, ClipboardList, Plus, Trash2 } from "lucide-react";

import { PanelStaticLabel } from "@/components/forms/PanelSection";
import {
  TaskFieldsEditor,
  emptyTask,
} from "@/components/forms/mantenimiento/catalogo/TaskFieldsEditor";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TaskFormData } from "@/actions/mantenimiento/catalogo/tareas/actions";
import { useOnChange } from "@/hooks/useOnChange";
import { validateTaskFormData } from "@/lib/maintenanceCatalogForm";
import { MSG3_TYPE_LABELS } from "@/lib/maintenanceCatalogLabels";
import { cn } from "@/lib/utils";

export interface InvalidTaskSignal {
  index: number;
  nonce: number;
}

interface ServiceTasksEditorProps {
  tasks: TaskFormData[];
  onChange: (tasks: TaskFormData[]) => void;
  /** Si la validación al guardar detecta una tarea plegada incompleta, se abre y resalta. */
  invalidTask?: InvalidTaskSignal | null;
  /** Cuando va dentro de un `PanelSection` titulado, oculta el subtítulo duplicado. */
  hideHeader?: boolean;
}

/**
 * Lista de tareas editables dentro del formulario de un servicio. Cada tarea
 * se pliega a una línea de resumen y solo la que se está editando queda
 * abierta: son siete campos más intervalos y N requisitos cada una, y con dos
 * o tres desplegadas a la vez el diálogo deja de ser legible.
 */
export function ServiceTasksEditor({
  tasks,
  onChange,
  invalidTask,
  hideHeader = false,
}: ServiceTasksEditorProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useOnChange([invalidTask?.index, invalidTask?.nonce], () => {
    if (invalidTask) {
      setOpenIndex(invalidTask.index);
    }
  });

  const addTask = () => {
    onChange([...tasks, { ...emptyTask }]);
    setOpenIndex(tasks.length);
  };

  const removeTask = (index: number) => {
    onChange(tasks.filter((_, i) => i !== index));
    setOpenIndex((current) => {
      if (current === index) return null;
      // Los índices por encima del borrado se corren una posición.
      return current !== null && current > index ? current - 1 : current;
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        {hideHeader ? (
          <span className="text-xs text-muted-foreground tabular-nums">
            {tasks.length === 0
              ? "Ninguna tarea agregada"
              : `${tasks.length} ${tasks.length === 1 ? "tarea" : "tareas"}`}
          </span>
        ) : (
          <div className="min-w-0 flex-1">
            <PanelStaticLabel className="pb-0.5">Tareas</PanelStaticLabel>
            <p className="text-xs text-muted-foreground">
              Las tareas que se ejecutan cuando este servicio genera una orden
              de trabajo.
            </p>
          </div>
        )}
        <ActionTriggerButton
          type="button"
          size="sm"
          className="h-8 shrink-0 px-2.5 text-xs max-sm:h-10 max-sm:text-sm"
          onClick={addTask}
        >
          <Plus className="mr-1.5 size-3.5" />
          Agregar tarea
        </ActionTriggerButton>
      </div>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-border/70 bg-muted/20 py-7 text-center">
          <ClipboardList className="size-5 text-muted-foreground/60" />
          <p className="text-sm font-medium text-muted-foreground">
            Sin tareas todavía
          </p>
          <p className="text-xs text-muted-foreground">
            Un certificado puede no tener ninguna; un servicio de inspección
            normalmente sí.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {tasks.map((task, index) => {
            const isOpen = openIndex === index;
            const taskError = validateTaskFormData(task);
            const isHighlighted = invalidTask?.index === index && !!taskError;

            return (
              <div
                key={index}
                className={cn(
                  "rounded-xl border bg-white transition-colors dark:bg-slate-900/60",
                  isHighlighted
                    ? "border-destructive/60 ring-1 ring-destructive/20"
                    : "border-slate-200 dark:border-slate-700/60",
                )}
              >
                <div className="flex items-center gap-2 p-3">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <ChevronDown
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground transition-transform",
                        isOpen && "rotate-180",
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium">
                          {task.description || (
                            <span className="text-muted-foreground">
                              Tarea sin descripción
                            </span>
                          )}
                        </p>
                        {isHighlighted && (
                          <TagBadge tone="rose">Incompleta</TagBadge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {MSG3_TYPE_LABELS[task.msg3_type]}
                        {task.ata ? ` · ATA ${task.ata}` : ""}
                        {task.estimated_man_hours != null
                          ? ` · ${task.estimated_man_hours} H-H`
                          : ""}
                        {task.requirements.length > 0
                          ? ` · ${task.requirements.length} ${task.requirements.length === 1 ? "requisito" : "requisitos"}`
                          : ""}
                      </p>
                    </div>
                  </button>

                  <TooltipProvider delayDuration={120}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Quitar tarea"
                          className="size-8 shrink-0 text-muted-foreground hover:text-destructive max-sm:size-10"
                          onClick={() => removeTask(index)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Quitar tarea</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {isOpen && (
                  <div className="border-t border-border/60 p-3.5">
                    <TaskFieldsEditor
                      value={task}
                      onChange={(next) =>
                        onChange(tasks.map((t, i) => (i === index ? next : t)))
                      }
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
