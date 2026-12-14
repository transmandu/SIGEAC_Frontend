"use client";

import { useId, useState } from "react";
import { ClipboardList, Plus, Trash2 } from "lucide-react";

import { UnitCombobox } from "@/components/forms/general/compras/_components/UnitCombobox";
import {
  fieldClass,
  numericFieldClass,
  selectTriggerClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { PanelStaticLabel, SwitchRow } from "@/components/forms/PanelSection";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { IntervalListEditor } from "@/components/misc/IntervalListEditor";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  TaskFormData,
  TaskRequirementFormData,
} from "@/actions/mantenimiento/catalogo/tareas/actions";
import { useGetUnits } from "@/hooks/general/unidades/useGetPrimaryUnits";
import { parseDecimalInput } from "@/lib/formatNumber";
import {
  MSG3_TYPE_LABELS,
  REQUIREMENT_TYPE_LABELS,
} from "@/lib/maintenanceCatalogLabels";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  CatalogRequirementType,
  Msg3TaskType,
} from "@/types/maintenanceCatalog";

export const emptyRequirement: TaskRequirementFormData = {
  requirement_type: "PART",
  part_number: "",
  description: "",
  quantity: null,
  unit_id: null,
  is_mandatory: true,
  notes: "",
};

export const emptyTask: TaskFormData = {
  task_number: "",
  ata: "",
  msg3_type: "GENERAL_VISUAL_INSPECTION",
  description: "",
  reference: "",
  estimated_man_hours: null,
  required_skill: "",
  intervals: [],
  requirements: [],
};

function sanitizeDecimalDraft(raw: string): string {
  const cleaned = raw.replace(/[^0-9.,]/g, "");
  let seenSeparator = false;
  let result = "";
  for (const ch of cleaned) {
    if (ch === "." || ch === ",") {
      if (seenSeparator) continue;
      seenSeparator = true;
    }
    result += ch;
  }
  return result;
}

function OptionalDecimalInput({
  value,
  onChange,
  placeholder,
}: {
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? (value != null ? String(value) : "");

  return (
    <Input
      type="text"
      inputMode="decimal"
      className={numericFieldClass}
      value={display}
      onChange={(e) => {
        const sanitized = sanitizeDecimalDraft(e.target.value);
        setDraft(sanitized);
        if (!sanitized) {
          onChange(null);
          return;
        }
        const parsed = parseDecimalInput(sanitized);
        if (parsed !== null && parsed >= 0) {
          onChange(parsed);
        }
      }}
      onBlur={() => setDraft(null)}
      placeholder={placeholder}
    />
  );
}

interface TaskFieldsEditorProps {
  value: TaskFormData;
  onChange: (task: TaskFormData) => void;
}

/**
 * Los campos de una tarea del catálogo (sin su propio <form> ni botón de
 * guardado): el mismo bloque lo usan el diálogo de tarea suelta, el alta
 * encadenada de un servicio y el arrastre de contenido a una nueva revisión,
 * que guardan de maneras distintas.
 */
export function TaskFieldsEditor({ value, onChange }: TaskFieldsEditorProps) {
  const idPrefix = useId();
  const { selectedCompany } = useCompanyStore();
  const { data: units = [] } = useGetUnits(selectedCompany?.slug);

  const patch = (changes: Partial<TaskFormData>) =>
    onChange({ ...value, ...changes });

  const updateRequirement = (
    index: number,
    changes: Partial<TaskRequirementFormData>,
  ) => {
    patch({
      requirements: value.requirements.map((r, i) =>
        i === index ? { ...r, ...changes } : r,
      ),
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-2">
        <div>
          <PanelStaticLabel>Tipo MSG-3</PanelStaticLabel>
          <Select
            value={value.msg3_type}
            onValueChange={(v) => patch({ msg3_type: v as Msg3TaskType })}
          >
            <SelectTrigger className={selectTriggerClass}>
              <span className="min-w-0 truncate">
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(MSG3_TYPE_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <PanelStaticLabel>ATA</PanelStaticLabel>
          <Input
            className={fieldClass}
            value={value.ata}
            onChange={(e) => patch({ ata: e.target.value })}
            placeholder="Ej: 25-10-00"
          />
        </div>

        <div>
          <PanelStaticLabel>N° de tarea (opcional)</PanelStaticLabel>
          <Input
            className={fieldClass}
            value={value.task_number}
            onChange={(e) => patch({ task_number: e.target.value })}
          />
        </div>

        <div>
          <PanelStaticLabel>
            Referencia (sección/página del manual)
          </PanelStaticLabel>
          <Input
            className={fieldClass}
            value={value.reference}
            onChange={(e) => patch({ reference: e.target.value })}
          />
        </div>

        <div>
          <PanelStaticLabel>Horas-hombre estimadas</PanelStaticLabel>
          <OptionalDecimalInput
            value={value.estimated_man_hours}
            onChange={(val) => patch({ estimated_man_hours: val })}
            placeholder="Ej: 2.5"
          />
        </div>

        <div>
          <PanelStaticLabel>Especialidad requerida</PanelStaticLabel>
          <Input
            className={fieldClass}
            value={value.required_skill}
            onChange={(e) => patch({ required_skill: e.target.value })}
            placeholder="Ej: Mecánico A&P, Aviónico, Inspector NDT"
          />
        </div>

        <div className="md:col-span-2">
          <PanelStaticLabel>
            Descripción
            <RequiredIndicator />
          </PanelStaticLabel>
          <Textarea
            required
            rows={3}
            className={textareaClass}
            value={value.description}
            onChange={(e) => patch({ description: e.target.value })}
          />
        </div>
      </div>

      <div className="border-t border-border/60 pt-4">
        <IntervalListEditor
          intervals={value.intervals}
          onChange={(intervals) => patch({ intervals })}
          fieldClass={fieldClass}
          selectTriggerClass={selectTriggerClass}
        />
        <p className="mt-1.5 text-xs text-muted-foreground">
          Si lo deja vacío, la tarea hereda la periodicidad del servicio que la
          agrupa.
        </p>
      </div>

      <div className="space-y-3 border-t border-border/60 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <PanelStaticLabel className="pb-0.5">Requisitos</PanelStaticLabel>
            <p className="text-xs text-muted-foreground">
              Partes, herramientas, consumibles o mínimo general que exige el
              manual para esta tarea.
            </p>
          </div>
          <ActionTriggerButton
            type="button"
            size="sm"
            className="h-8 shrink-0 px-2.5 text-xs max-sm:h-10 max-sm:text-sm"
            onClick={() =>
              patch({
                requirements: [...value.requirements, { ...emptyRequirement }],
              })
            }
          >
            <Plus className="mr-1.5 size-3.5" />
            Agregar requisito
          </ActionTriggerButton>
        </div>

        {value.requirements.length === 0 ? (
          <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-border/70 bg-muted/20 py-7 text-center">
            <ClipboardList className="size-5 text-muted-foreground/60" />
            <p className="text-sm font-medium text-muted-foreground">
              Sin requisitos agregados
            </p>
            <p className="text-xs text-muted-foreground">
              Use «Agregar requisito» para registrar partes, herramientas o
              consumibles.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {value.requirements.map((req, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-900/60"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                    Requisito {index + 1}
                  </span>
                  <TooltipProvider delayDuration={120}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Quitar requisito"
                          className="size-8 text-muted-foreground hover:text-destructive max-sm:size-10"
                          onClick={() =>
                            patch({
                              requirements: value.requirements.filter(
                                (_, i) => i !== index,
                              ),
                            })
                          }
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Quitar requisito</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-6">
                  <div className="sm:col-span-2">
                    <PanelStaticLabel>Tipo</PanelStaticLabel>
                    <Select
                      value={req.requirement_type}
                      onValueChange={(v) =>
                        updateRequirement(index, {
                          requirement_type: v as CatalogRequirementType,
                        })
                      }
                    >
                      <SelectTrigger className={selectTriggerClass}>
                        <span className="min-w-0 truncate">
                          <SelectValue />
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(REQUIREMENT_TYPE_LABELS).map(
                          ([key, label]) => (
                            <SelectItem key={key} value={key}>
                              {label}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-4">
                    <PanelStaticLabel>
                      Descripción
                      <RequiredIndicator />
                    </PanelStaticLabel>
                    <Input
                      required
                      className={fieldClass}
                      placeholder="Ej: Filtro de aceite"
                      value={req.description}
                      onChange={(e) =>
                        updateRequirement(index, {
                          description: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <PanelStaticLabel>
                      N° de parte (referencial)
                    </PanelStaticLabel>
                    <Input
                      className={fieldClass}
                      placeholder="Ej: P/N 1234-56"
                      value={req.part_number}
                      onChange={(e) =>
                        updateRequirement(index, {
                          part_number: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <PanelStaticLabel>Cantidad</PanelStaticLabel>
                    <OptionalDecimalInput
                      value={req.quantity}
                      onChange={(val) =>
                        updateRequirement(index, { quantity: val })
                      }
                      placeholder="Ej: 2"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <PanelStaticLabel>Unidad</PanelStaticLabel>
                    <UnitCombobox
                      clearable
                      value={req.unit_id ? String(req.unit_id) : ""}
                      onChange={(v) =>
                        updateRequirement(index, {
                          unit_id: v ? Number(v) : null,
                        })
                      }
                      units={units}
                      placeholder="Sin unidad"
                    />
                  </div>

                  <div className="sm:col-span-6">
                    <PanelStaticLabel>Notas (opcional)</PanelStaticLabel>
                    <Input
                      className={fieldClass}
                      placeholder="Ej: Sustituir solo con sello nuevo"
                      value={req.notes}
                      onChange={(e) =>
                        updateRequirement(index, { notes: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="mt-4 border-t border-border/50 pt-3">
                  <SwitchRow
                    id={`${idPrefix}-req-mandatory-${index}`}
                    checked={req.is_mandatory}
                    onCheckedChange={(checked) =>
                      updateRequirement(index, { is_mandatory: checked })
                    }
                    label="Obligatorio para cerrar la tarea"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
