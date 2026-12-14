"use client";

import { useId, useMemo, useState } from "react";
import { BookOpen, FileText, Save } from "lucide-react";

import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import {
  fieldClass,
  selectTriggerClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import {
  PanelSection,
  PanelStaticLabel,
  SwitchRow,
} from "@/components/forms/PanelSection";
import { DateField } from "@/components/misc/DateField";
import { DialogButton } from "@/components/misc/DialogButton";
import { FilePickerField } from "@/components/misc/FilePickerField";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import { Dialog } from "@/components/ui/dialog";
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
  useCreateCatalogManual,
  useUpdateCatalogManual,
} from "@/actions/mantenimiento/catalogo/manuales/actions";
import { useOnChange } from "@/hooks/useOnChange";
import { parseCalendarDate, toCalendarPayload } from "@/lib/date";
import { STATUS_LABELS } from "@/lib/maintenanceCatalogLabels";
import { useCompanyStore } from "@/stores/CompanyStore";
import { CatalogManual, CatalogStatus } from "@/types/maintenanceCatalog";

const MANUAL_ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const MANUAL_ACCEPTED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];
const MANUAL_MAX_BYTES = 10 * 1024 * 1024;

interface ManualDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  manual?: CatalogManual;
}

const emptyState = {
  name: "",
  manual_code: "",
  revision: "",
  effective_date: "",
  description: "",
  is_physical: false,
  status: "ACTIVE" as CatalogStatus,
};

export function ManualDialog({
  open,
  onOpenChange,
  manual,
}: ManualDialogProps) {
  const formId = useId();
  const physicalSwitchId = useId();
  const { selectedCompany } = useCompanyStore();
  const { createCatalogManual } = useCreateCatalogManual();
  const { updateCatalogManual } = useUpdateCatalogManual();
  const [form, setForm] = useState(emptyState);
  const [initialForm, setInitialForm] = useState(emptyState);
  const [file, setFile] = useState<File | null>(null);

  useOnChange([open, manual], () => {
    if (!open) return;
    const next = manual
      ? {
          name: manual.name,
          manual_code: manual.manual_code ?? "",
          revision: manual.revision ?? "",
          effective_date:
            toCalendarPayload(parseCalendarDate(manual.effective_date)) ?? "",
          description: manual.description ?? "",
          is_physical: manual.is_physical,
          status: manual.status,
        }
      : emptyState;
    setForm(next);
    setInitialForm(next);
    setFile(null);
  });

  const isDirty = useMemo(() => {
    if (!manual) return true;
    if (file !== null) return true;
    return (
      form.name.trim() !== initialForm.name.trim() ||
      form.manual_code.trim() !== initialForm.manual_code.trim() ||
      form.revision.trim() !== initialForm.revision.trim() ||
      form.effective_date !== initialForm.effective_date ||
      form.description.trim() !== initialForm.description.trim() ||
      form.is_physical !== initialForm.is_physical ||
      form.status !== initialForm.status
    );
  }, [manual, form, initialForm, file]);

  const isPending =
    createCatalogManual.isPending || updateCatalogManual.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompany?.slug) return;
    if (manual && !isDirty) {
      onOpenChange(false);
      return;
    }

    const data = {
      ...form,
      name: form.name.trim(),
      manual_code: form.manual_code.trim(),
      revision: form.revision.trim(),
      description: form.description.trim(),
      file: form.is_physical ? null : file,
    };

    // Solo se cierra si guardó: ante un error el toast ya avisa y lo escrito
    // debe seguir en pantalla para corregirlo.
    try {
      if (manual) {
        await updateCatalogManual.mutateAsync({
          id: manual.id,
          data,
          company: selectedCompany.slug,
        });
      } else {
        await createCatalogManual.mutateAsync({
          data,
          company: selectedCompany.slug,
        });
      }
      onOpenChange(false);
    } catch {
      // El hook de la mutación ya notificó el fallo.
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={BookOpen}
        title={manual ? "Editar manual" : "Nuevo manual"}
        description="AMM, MPD, CMM o la Gaceta de una Directiva de Aeronavegabilidad."
        className="sm:max-w-xl"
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
              icon={
                manual ? (
                  <Save className="size-4" />
                ) : (
                  <BookOpen className="size-4" />
                )
              }
              disabled={isPending || (!!manual && !isDirty)}
              busy={isPending}
              className="min-w-35"
            >
              {manual ? "Guardar cambios" : "Crear manual"}
            </DialogButton>
          </>
        }
      >
        <form
          id={formId}
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <PanelSection icon={BookOpen} title="Identificación del manual">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <PanelStaticLabel>
                  Nombre
                  <RequiredIndicator />
                </PanelStaticLabel>
                <Input
                  required
                  className={fieldClass}
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="Ej: MPD Bell 407"
                />
              </div>

              <div>
                <PanelStaticLabel>Código</PanelStaticLabel>
                <Input
                  className={fieldClass}
                  value={form.manual_code}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, manual_code: e.target.value }))
                  }
                  placeholder="Ej: MPD"
                />
              </div>

              <div>
                <PanelStaticLabel>Revisión</PanelStaticLabel>
                <Input
                  className={fieldClass}
                  value={form.revision}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, revision: e.target.value }))
                  }
                  placeholder="Ej: Rev. 12"
                />
              </div>

              <div className="sm:col-span-2">
                <PanelStaticLabel>Vigente desde</PanelStaticLabel>
                <DateField
                  value={form.effective_date}
                  onChange={(effective_date) =>
                    setForm((f) => ({ ...f, effective_date }))
                  }
                />
              </div>

              {/* Un manual nuevo siempre nace vigente; el estado solo se ajusta
                  después, cuando una revisión posterior lo deja atrás. */}
              {manual && (
                <div className="sm:col-span-2">
                  <PanelStaticLabel>Estado</PanelStaticLabel>
                  <Select
                    value={form.status}
                    onValueChange={(v) =>
                      setForm((f) => ({ ...f, status: v as CatalogStatus }))
                    }
                  >
                    <SelectTrigger className={selectTriggerClass}>
                      <span className="min-w-0 truncate">
                        <SelectValue />
                      </span>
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
                description="Active esta opción si no existe un archivo digital para adjuntar."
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
                    emptyLabel={
                      manual?.file_url
                        ? "Reemplazar archivo adjunto"
                        : "Seleccionar archivo"
                    }
                  />
                  {manual?.file_url && !file && (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Ya tiene un archivo adjunto; suba uno nuevo solo para
                      reemplazarlo.
                    </p>
                  )}
                </div>
              )}
            </div>
          </PanelSection>
        </form>
      </FormDialogContent>
    </Dialog>
  );
}
