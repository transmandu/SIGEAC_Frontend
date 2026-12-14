"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, ClipboardList, Plane, Save, Wrench } from "lucide-react";
import { toast } from "sonner";

import {
  fieldClass,
  selectTriggerClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelSection,
  PanelStaticLabel,
} from "@/components/forms/PanelSection";
import { ApplicableAircraftsPicker } from "@/components/forms/mantenimiento/catalogo/ApplicableAircraftsPicker";
import {
  InvalidTaskSignal,
  ServiceTasksEditor,
} from "@/components/forms/mantenimiento/catalogo/ServiceTasksEditor";
import { DialogButton } from "@/components/misc/DialogButton";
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
import { ServiceFormData } from "@/actions/mantenimiento/catalogo/servicios/actions";
import { useGetCatalogManuals } from "@/hooks/mantenimiento/catalogo/useGetCatalogManuals";
import { useGetMaintenanceAircrafts } from "@/hooks/mantenimiento/planificacion/useGetMaintenanceAircrafts";
import { useResettingState } from "@/hooks/useResettingState";
import { validateServicePayload } from "@/lib/maintenanceCatalogForm";
import { CATEGORY_LABELS, STATUS_LABELS } from "@/lib/maintenanceCatalogLabels";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  CatalogCategory,
  CatalogManual,
  CatalogService,
  CatalogStatus,
} from "@/types/maintenanceCatalog";

interface ServiceFormProps {
  formId?: string;
  service?: CatalogService;
  isPending: boolean;
  onSubmit: (data: ServiceFormData) => void | Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
  submitLabel?: string;
  /** Cuando el diálogo renderiza el pie con `FormDialogContent`, se oculta el botón interno. */
  hideSubmit?: boolean;
  /**
   * Alta desde el detalle de un manual: el manual queda fijo (se muestra, no
   * se elige) y el formulario suma las tareas para crear todo de una vez.
   */
  lockedManual?: CatalogManual;
}

const emptyState: ServiceFormData = {
  maintenance_catalog_manual_id: null,
  category: "SERVICE",
  name: "",
  code: "",
  description: "",
  intervals: [],
  status: "ACTIVE",
  aircraft_ids: [],
  tasks: [],
};

export function ServiceForm({
  formId,
  service,
  isPending,
  onSubmit,
  onDirtyChange,
  submitLabel = "Guardar cambios",
  hideSubmit = false,
  lockedManual,
}: ServiceFormProps) {
  const { selectedCompany } = useCompanyStore();
  const { data: activeManuals = [] } = useGetCatalogManuals(
    selectedCompany?.slug,
    { status: "ACTIVE" },
  );
  const { data: aircrafts = [] } = useGetMaintenanceAircrafts(
    selectedCompany?.slug,
  );
  const [invalidTask, setInvalidTask] = useState<InvalidTaskSignal | null>(
    null,
  );

  const initialForm = useMemo<ServiceFormData>(
    () =>
      service
        ? {
            maintenance_catalog_manual_id:
              service.maintenance_catalog_manual_id,
            category: service.category,
            name: service.name,
            code: service.code ?? "",
            description: service.description ?? "",
            intervals: service.intervals.map((i) => ({
              counting_method: i.counting_method,
              interval_value: i.interval_value,
            })),
            status: service.status,
            aircraft_ids: service.aircrafts?.map((a) => a.id) ?? [],
          }
        : {
            ...emptyState,
            maintenance_catalog_manual_id: lockedManual?.id ?? null,
          },
    [service, lockedManual],
  );

  const [form, setForm] = useResettingState<ServiceFormData>(
    () => initialForm,
    [service, lockedManual],
  );

  const isDirty = useMemo(() => {
    if (!service) return true;
    return JSON.stringify(form) !== JSON.stringify(initialForm);
  }, [service, form, initialForm]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  // El select siempre ofrece los manuales vigentes; si el servicio ya
  // apuntaba a uno superado, se agrega aparte para no perder la referencia
  // ni que el select se vea "vacío" al editar.
  const manuals =
    service?.manual && !activeManuals.some((m) => m.id === service.manual!.id)
      ? [...activeManuals, service.manual]
      : activeManuals;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed: ServiceFormData = {
      ...form,
      name: form.name.trim(),
      code: form.code?.trim() ?? "",
      description: form.description?.trim() ?? "",
    };

    const validation = validateServicePayload({
      name: trimmed.name,
      intervals: trimmed.intervals,
      tasks: lockedManual && !service ? trimmed.tasks : undefined,
    });

    if (validation) {
      setInvalidTask(
        validation.invalidTaskIndex !== undefined
          ? { index: validation.invalidTaskIndex, nonce: Date.now() }
          : null,
      );
      toast.error(validation.message);
      return;
    }

    setInvalidTask(null);
    onSubmit(trimmed);
  };

  return (
    <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-4">
      <PanelSection icon={Wrench} title="Datos del servicio o certificado">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <PanelStaticLabel>Categoría</PanelStaticLabel>
            <Select
              value={form.category}
              onValueChange={(v) =>
                setForm((f) => ({ ...f, category: v as CatalogCategory }))
              }
            >
              <SelectTrigger className={selectTriggerClass}>
                <span className="min-w-0 truncate">
                  <SelectValue />
                </span>
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <PanelStaticLabel>Manual de referencia</PanelStaticLabel>
            {lockedManual ? (
              <div className="flex h-10 cursor-not-allowed items-center gap-2 rounded-lg border border-slate-400/60 bg-muted/40 px-3 text-sm opacity-60 max-sm:text-base dark:border-slate-600/60">
                <BookOpen className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 truncate">
                  {lockedManual.name}
                  {lockedManual.revision ? ` (${lockedManual.revision})` : ""}
                </span>
              </div>
            ) : (
              <Select
                value={
                  form.maintenance_catalog_manual_id
                    ? String(form.maintenance_catalog_manual_id)
                    : "none"
                }
                onValueChange={(v) =>
                  setForm((f) => ({
                    ...f,
                    maintenance_catalog_manual_id:
                      v === "none" ? null : Number(v),
                  }))
                }
              >
                <SelectTrigger className={selectTriggerClass}>
                  <span className="min-w-0 truncate">
                    <SelectValue placeholder="Sin manual" />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sin manual</SelectItem>
                  {manuals.map((manual) => (
                    <SelectItem key={manual.id} value={String(manual.id)}>
                      {manual.name}
                      {manual.revision ? ` (${manual.revision})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div>
            <PanelStaticLabel>
              Nombre
              <RequiredIndicator />
            </PanelStaticLabel>
            <Input
              required
              className={fieldClass}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ej: Inspección 100 horas"
            />
          </div>

          <div>
            <PanelStaticLabel>Código (opcional)</PanelStaticLabel>
            <Input
              className={fieldClass}
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="Ej: N° de AD/SB"
            />
          </div>

          <div className="md:col-span-2">
            <IntervalListEditor
              intervals={form.intervals}
              onChange={(intervals) => setForm((f) => ({ ...f, intervals }))}
              fieldClass={fieldClass}
              selectTriggerClass={selectTriggerClass}
            />
          </div>

          {/* Un servicio nuevo siempre nace vigente; el estado solo se ajusta
              después, cuando se cumple/reemplaza. */}
          {service && (
            <div>
              <PanelStaticLabel>Estado</PanelStaticLabel>
              <Select
                value={form.status}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, status: v as CatalogStatus }))
                }
              >
                <SelectTrigger className={selectTriggerClass}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="md:col-span-2">
            <PanelStaticLabel>Descripción</PanelStaticLabel>
            <Textarea
              rows={2}
              className={textareaClass}
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
            />
          </div>
        </div>
      </PanelSection>

      <PanelSection
        icon={Plane}
        title="Aeronaves aplicables"
        hint="Solo las aeronaves marcadas verán este servicio o certificado en su control de mantenimiento."
      >
        <ApplicableAircraftsPicker
          aircrafts={aircrafts}
          selectedIds={form.aircraft_ids}
          onChange={(aircraft_ids) => setForm((f) => ({ ...f, aircraft_ids }))}
        />
      </PanelSection>

      {/* Solo en el alta encadenada: al editar, las tareas se administran
          individualmente desde el panel del servicio. */}
      {lockedManual && !service && (
        <PanelSection
          icon={ClipboardList}
          title="Tareas del servicio"
          hint="Las tareas que se ejecutan cuando este servicio genera una orden de trabajo."
        >
          <ServiceTasksEditor
            hideHeader
            tasks={form.tasks ?? []}
            onChange={(tasks) => {
              setForm((f) => ({ ...f, tasks }));
              setInvalidTask(null);
            }}
            invalidTask={invalidTask}
          />
        </PanelSection>
      )}

      {!hideSubmit && (
        <div className="flex justify-end max-sm:flex-col-reverse max-sm:[&>button]:w-full">
          <DialogButton
            type="submit"
            tone="primary"
            icon={
              service ? (
                <Save className="size-4" />
              ) : (
                <Wrench className="size-4" />
              )
            }
            disabled={isPending || (!!service && !isDirty)}
            busy={isPending}
            className="min-w-35"
          >
            {submitLabel}
          </DialogButton>
        </div>
      )}
    </form>
  );
}
