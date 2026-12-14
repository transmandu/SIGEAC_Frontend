"use client";

import {
  fieldClass,
  selectTriggerClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { PanelStaticLabel } from "@/components/forms/PanelSection";
import { ApplicableAircraftsPicker } from "@/components/forms/mantenimiento/catalogo/ApplicableAircraftsPicker";
import {
  InvalidTaskSignal,
  ServiceTasksEditor,
} from "@/components/forms/mantenimiento/catalogo/ServiceTasksEditor";
import { IntervalListEditor } from "@/components/misc/IntervalListEditor";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RevisionServiceFormData } from "@/actions/mantenimiento/catalogo/manuales/actions";
import { useGetMaintenanceAircrafts } from "@/hooks/mantenimiento/planificacion/useGetMaintenanceAircrafts";
import { CATEGORY_LABELS } from "@/lib/maintenanceCatalogLabels";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CatalogCategory } from "@/types/maintenanceCatalog";

interface RevisionServiceEditorProps {
  value: RevisionServiceFormData;
  onChange: (patch: Partial<RevisionServiceFormData>) => void;
  invalidTask?: InvalidTaskSignal | null;
}

/**
 * Un servicio arrastrado a la revisión nueva, abierto para corregirlo antes
 * de copiarlo. No lleva estado propio: lo que cambia el manual entre una
 * revisión y otra son estos campos, no la vigencia (la copia nace ACTIVE).
 */
export function RevisionServiceEditor({
  value,
  onChange,
  invalidTask,
}: RevisionServiceEditorProps) {
  const { selectedCompany } = useCompanyStore();
  const { data: aircrafts = [] } = useGetMaintenanceAircrafts(
    selectedCompany?.slug,
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <PanelStaticLabel>Categoría</PanelStaticLabel>
          <Select
            value={value.category}
            onValueChange={(v) => onChange({ category: v as CatalogCategory })}
          >
            <SelectTrigger className={selectTriggerClass}>
              <span className="min-w-0 truncate">
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <PanelStaticLabel>Código (opcional)</PanelStaticLabel>
          <Input
            className={fieldClass}
            value={value.code}
            onChange={(e) => onChange({ code: e.target.value })}
            placeholder="Ej: N° de AD/SB"
          />
        </div>

        <div className="md:col-span-2">
          <PanelStaticLabel>
            Nombre
            <RequiredIndicator />
          </PanelStaticLabel>
          <Input
            required
            className={fieldClass}
            value={value.name}
            onChange={(e) => onChange({ name: e.target.value })}
          />
        </div>

        <div className="md:col-span-2">
          <IntervalListEditor
            intervals={value.intervals}
            onChange={(intervals) => onChange({ intervals })}
            fieldClass={fieldClass}
            selectTriggerClass={selectTriggerClass}
          />
        </div>

        <div className="md:col-span-2">
          <PanelStaticLabel>Descripción</PanelStaticLabel>
          <Textarea
            rows={2}
            className={textareaClass}
            value={value.description}
            onChange={(e) => onChange({ description: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2 border-t border-border/60 pt-4">
        <PanelStaticLabel>Aeronaves aplicables</PanelStaticLabel>
        <ApplicableAircraftsPicker
          aircrafts={aircrafts}
          selectedIds={value.aircraft_ids}
          onChange={(aircraft_ids) => onChange({ aircraft_ids })}
          maxHeightClass="max-h-44"
        />
      </div>

      <div className="border-t border-border/60 pt-4">
        <ServiceTasksEditor
          tasks={value.tasks}
          onChange={(tasks) => onChange({ tasks })}
          invalidTask={invalidTask}
        />
      </div>
    </div>
  );
}
