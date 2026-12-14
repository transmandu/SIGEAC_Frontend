"use client";

import { useId, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  FileText,
  History,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import {
  fieldClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelSection,
  PanelStaticLabel,
  SwitchRow,
} from "@/components/forms/PanelSection";
import { RevisionServiceEditor } from "@/components/forms/mantenimiento/catalogo/RevisionServiceEditor";
import { DateField } from "@/components/misc/DateField";
import { DialogButton } from "@/components/misc/DialogButton";
import { FilePickerField } from "@/components/misc/FilePickerField";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ManualRevisionFormData,
  RevisionServiceFormData,
  useCreateManualRevision,
} from "@/actions/mantenimiento/catalogo/manuales/actions";
import { useOnChange } from "@/hooks/useOnChange";
import {
  toRevisionServiceFormData,
  validateServicePayload,
} from "@/lib/maintenanceCatalogForm";
import { CATEGORY_LABELS } from "@/lib/maintenanceCatalogLabels";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CatalogManual } from "@/types/maintenanceCatalog";

const MANUAL_ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const MANUAL_ACCEPTED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];
const MANUAL_MAX_BYTES = 10 * 1024 * 1024;

interface ManualRevisionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  manual: CatalogManual;
}

const emptyState: Omit<ManualRevisionFormData, "services"> = {
  revision: "",
  effective_date: "",
  description: "",
  is_physical: false,
};

export function ManualRevisionDialog({
  open,
  onOpenChange,
  manual,
}: ManualRevisionDialogProps) {
  const formId = useId();
  const physicalSwitchId = useId();
  const { selectedCompany } = useCompanyStore();
  const { createManualRevision } = useCreateManualRevision();
  const [form, setForm] = useState(emptyState);
  const [file, setFile] = useState<File | null>(null);

  // El contenido arrastrado se lleva aparte de la selección: destildar un
  // servicio no debe perder las correcciones que ya se le hicieron.
  const [services, setServices] = useState<RevisionServiceFormData[]>([]);
  const [selected, setSelected] = useState<Record<number, boolean>>({});
  const [expanded, setExpanded] = useState<number | null>(null);
  const [invalidTarget, setInvalidTarget] = useState<{
    sourceId: number;
    taskIndex?: number;
    nonce: number;
  } | null>(null);

  // Un servicio ya superado en la revisión vigente no se arrastra: se retiró a
  // propósito y reponerlo en la revisión nueva lo revive sin quererlo.
  const sourceServices = useMemo(
    () =>
      (manual.services ?? []).filter((service) => service.status === "ACTIVE"),
    [manual.services],
  );

  useOnChange([open, manual, sourceServices], () => {
    if (!open) return;
    setForm({ ...emptyState, description: manual.description ?? "" });
    setFile(null);
    setServices(sourceServices.map(toRevisionServiceFormData));
    setSelected(
      Object.fromEntries(sourceServices.map((service) => [service.id, true])),
    );
    setExpanded(null);
    setInvalidTarget(null);
  });

  const selectedCount = services.filter(
    (s) => selected[s.source_service_id!],
  ).length;

  const updateService = (
    index: number,
    patch: Partial<RevisionServiceFormData>,
  ) => {
    setServices((current) =>
      current.map((service, i) =>
        i === index ? { ...service, ...patch } : service,
      ),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompany?.slug) return;

    const selectedServices = services.filter(
      (s) => selected[s.source_service_id!],
    );

    for (const service of selectedServices) {
      const validation = validateServicePayload(service);
      if (validation) {
        const sourceId = service.source_service_id!;
        setExpanded(sourceId);
        setInvalidTarget({
          sourceId,
          taskIndex: validation.invalidTaskIndex,
          nonce: Date.now(),
        });
        toast.error(`${service.name || "Servicio"}: ${validation.message}`);
        return;
      }
    }

    setInvalidTarget(null);

    // Solo se cierra si guardó: ante un error el toast ya avisa y lo escrito
    // debe seguir en pantalla para corregirlo.
    try {
      await createManualRevision.mutateAsync({
        id: manual.id,
        data: {
          ...form,
          file: form.is_physical ? null : file,
          services: selectedServices,
        },
        company: selectedCompany.slug,
      });
      onOpenChange(false);
    } catch {
      // El hook de la mutación ya notificó el fallo.
    }
  };

  const isPending = createManualRevision.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={History}
        title="Registrar nueva revisión"
        description={`Crea un nuevo manual (${manual.name}) con la revisión indicada y marca «${manual.revision || "esta"}» como superada.`}
        className="sm:max-w-3xl"
        footer={
          <>
            <DialogButton
              tone="cancel"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </DialogButton>
            <DialogButton
              tone="primary"
              type="submit"
              form={formId}
              icon={<History className="size-4" />}
              busy={isPending}
              className="min-w-35"
            >
              Registrar revisión
            </DialogButton>
          </>
        }
      >
        <form
          id={formId}
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <PanelSection icon={History} title="Datos de la nueva revisión">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <PanelStaticLabel>Nueva revisión</PanelStaticLabel>
                <Input
                  className={fieldClass}
                  value={form.revision}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, revision: e.target.value }))
                  }
                  placeholder="Ej: Rev. 13"
                />
              </div>

              <div>
                <PanelStaticLabel>Vigente desde</PanelStaticLabel>
                <DateField
                  value={form.effective_date ?? ""}
                  onChange={(effective_date) =>
                    setForm((f) => ({ ...f, effective_date }))
                  }
                />
              </div>

              <div className="sm:col-span-2">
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

          <PanelSection icon={FileText} title="Soporte documental">
            <div className="space-y-4">
              <SwitchRow
                id={physicalSwitchId}
                checked={form.is_physical}
                onCheckedChange={(checked) => {
                  setForm((f) => ({ ...f, is_physical: checked }));
                  if (checked) setFile(null);
                }}
                label="Solo se tiene el documento físico"
                description="Active esta opción si esta revisión no cuenta con archivo digital."
              />

              {!form.is_physical && (
                <div className="border-t border-border/60 pt-4">
                  <PanelStaticLabel>Archivo digital</PanelStaticLabel>
                  <FilePickerField
                    file={file}
                    onChange={(next) => setFile(next ?? null)}
                    acceptedTypes={MANUAL_ACCEPTED_TYPES}
                    acceptedExtensions={MANUAL_ACCEPTED_EXTENSIONS}
                    typesLabel="PDF, JPG o PNG"
                    maxBytes={MANUAL_MAX_BYTES}
                  />
                </div>
              )}
            </div>
          </PanelSection>

          <PanelSection
            icon={Wrench}
            title="Contenido que pasa a la revisión nueva"
            hint="Ajuste aquí lo que cambió en esta revisión. Lo que destilde queda superado y deja de ofrecerse para nuevos controles y órdenes de trabajo."
            action={
              services.length > 0 ? (
                <TagBadge tone="slate" className="tabular-nums">
                  {selectedCount} de {services.length}
                </TagBadge>
              ) : undefined
            }
          >
            {services.length === 0 ? (
              <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-border/70 bg-muted/20 py-7 text-center">
                <Wrench className="size-5 text-muted-foreground/60" />
                <p className="text-sm font-medium text-muted-foreground">
                  Este manual no tiene servicios vigentes que arrastrar.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedCount < services.length && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs leading-relaxed">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <p>
                      {services.length - selectedCount}{" "}
                      {services.length - selectedCount === 1
                        ? "servicio no pasa"
                        : "servicios no pasan"}{" "}
                      a {form.revision || "la revisión nueva"}: quedarán
                      superados y no podrán usarse en nuevos controles ni
                      órdenes de trabajo. Los que ya se ejecutaron conservan su
                      historial.
                    </p>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  {services.map((service, index) => {
                    const sourceId = service.source_service_id!;
                    const isSelected = !!selected[sourceId];
                    const isExpanded = expanded === sourceId;
                    const isHighlighted =
                      invalidTarget?.sourceId === sourceId &&
                      isSelected &&
                      validateServicePayload(service) !== null;

                    return (
                      <div
                        key={sourceId}
                        className={cn(
                          "rounded-xl border bg-white transition-colors dark:bg-slate-900/60",
                          isHighlighted
                            ? "border-destructive/60 ring-1 ring-destructive/20"
                            : "border-slate-200 dark:border-slate-700/60",
                        )}
                      >
                        <div className="flex items-center gap-2.5 p-3">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={(checked) =>
                              setSelected((current) => ({
                                ...current,
                                [sourceId]: !!checked,
                              }))
                            }
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-medium">
                                {service.name}
                              </p>
                              {isHighlighted && (
                                <TagBadge tone="rose">Revisar datos</TagBadge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {CATEGORY_LABELS[service.category]}
                              {` · ${service.tasks.length} ${service.tasks.length === 1 ? "tarea" : "tareas"}`}
                              {service.aircraft_ids.length > 0
                                ? ` · ${service.aircraft_ids.length} ${service.aircraft_ids.length === 1 ? "aeronave" : "aeronaves"}`
                                : ""}
                            </p>
                          </div>

                          {isSelected && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-8 shrink-0 gap-1 text-xs max-sm:h-10 max-sm:text-sm"
                              onClick={() =>
                                setExpanded(isExpanded ? null : sourceId)
                              }
                            >
                              {isExpanded ? "Cerrar" : "Revisar"}
                              <ChevronDown
                                className={cn(
                                  "size-3.5 transition-transform",
                                  isExpanded && "rotate-180",
                                )}
                              />
                            </Button>
                          )}
                        </div>

                        {isSelected && isExpanded && (
                          <div className="border-t border-border/60 p-3.5">
                            <RevisionServiceEditor
                              value={service}
                              onChange={(patch) => updateService(index, patch)}
                              invalidTask={
                                isHighlighted &&
                                invalidTarget?.taskIndex !== undefined
                                  ? {
                                      index: invalidTarget.taskIndex,
                                      nonce: invalidTarget.nonce,
                                    }
                                  : null
                              }
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </PanelSection>
        </form>
      </FormDialogContent>
    </Dialog>
  );
}
