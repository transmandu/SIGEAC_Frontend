"use client";

import { useCorrectIncomingData } from "@/actions/mantenimiento/almacen/inventario/articulos/actions";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { ArticleFormShell } from "@/components/forms/mantenimiento/almacen/articulos/ArticleFormShell";
import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
} from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import {
  fieldClass,
  hintClass,
  selectTriggerClass,
  textareaClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { PanelFieldLabel, PanelSection } from "@/components/forms/PanelSection";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import { Dialog } from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useGetConditions } from "@/hooks/general/condiciones/useGetConditions";
import { useGetManufacturers } from "@/hooks/general/fabricantes/useGetManufacturers";
import { zodResolver } from "@/lib/zod-resolver";
import { useCompanyStore } from "@/stores/CompanyStore";
import { FilePenLine, Hash, Layers, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const schema = z.object({
  part_number: z.string().trim().max(255),
  serial: z.string().trim().max(255),
  lot_number: z.string().trim().max(255),
  manufacturer_id: z.string(),
  condition_id: z.string(),
  description: z.string().trim().max(255),
  reason: z
    .string()
    .trim()
    .min(5, "Explique el motivo (mínimo 5 caracteres).")
    .max(1000),
});

type Values = z.infer<typeof schema>;

const FIELD_LABELS = {
  part_number: "Número de parte",
  serial: "Serial",
  lot_number: "Lote",
  manufacturer_id: "Fabricante",
  condition_id: "Condición",
  description: "Descripción",
  reason: "Motivo",
};

// Igual que el servidor: sin espacios de más y en mayúsculas.
const sameName = (a: string, b: string) =>
  a.replace(/\s+/g, " ").trim().toUpperCase() ===
  b.replace(/\s+/g, " ").trim().toUpperCase();

const sameCode = (a: string, b: string) =>
  a.trim().toUpperCase() === b.trim().toUpperCase();

const samePartNumber = (a: string, b: string) =>
  a
    .trim()
    .replace(/\s{2,}/g, "/")
    .toUpperCase() ===
  b
    .trim()
    .replace(/\s{2,}/g, "/")
    .toUpperCase();

/**
 * Corrección de los datos con que Control de Calidad confronta la mercancía.
 * No es el formulario completo de edición: solo lo que el inspector ve en la
 * ficha, con un motivo que queda en el historial del artículo.
 */
export function CorrectIncomingDataDialog({
  article,
  open,
  onOpenChange,
}: {
  article: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={FilePenLine}
        tone="amber"
        title="Corregir datos del artículo"
        description="Quedará registrado en el historial junto con el motivo."
        className="sm:max-w-xl"
      >
        {open && (
          <CorrectIncomingDataForm
            article={article}
            onClose={() => onOpenChange(false)}
          />
        )}
      </FormDialogContent>
    </Dialog>
  );
}

function CorrectIncomingDataForm({
  article,
  onClose,
}: {
  article: any;
  onClose: () => void;
}) {
  const { selectedCompany } = useCompanyStore();
  const { data: manufacturers = [], isLoading: loadingManufacturers } =
    useGetManufacturers(selectedCompany?.slug);
  const { data: conditions = [], isLoading: loadingConditions } =
    useGetConditions(selectedCompany?.slug);
  const { correctIncomingData } = useCorrectIncomingData();
  const router = useRouter();

  const isConsumable = !!article?.consumable;

  // Se fija al abrir: si la ficha se refresca mientras se escribe, lo que se
  // compara sigue siendo lo que el usuario tenía delante.
  const [initial] = useState<Values>(() => ({
    part_number: article?.part_number ?? "",
    serial:
      (Array.isArray(article?.serial) ? article.serial[0] : article?.serial) ??
      "",
    lot_number: article?.consumable?.lot_number ?? "",
    manufacturer_id: article?.manufacturer?.id
      ? String(article.manufacturer.id)
      : "",
    condition_id: article?.condition?.id ? String(article.condition.id) : "",
    description: article?.batch?.name ?? "",
    reason: "",
  }));

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initial,
  });

  const busy = correctIncomingData.isPending;

  const onSubmit = async (values: Values) => {
    // Un dato que el artículo ya tiene no se puede dejar en blanco; uno que no
    // tiene (fabricante, condición, número de parte) no obliga a llenarlo para
    // corregir otro.
    const cleared = (["part_number", "description"] as const).filter(
      (key) => initial[key].trim() && !values[key].trim(),
    );
    if (cleared.length > 0) {
      cleared.forEach((key) =>
        form.setError(key, {
          message: `Indique ${FIELD_LABELS[key].toLowerCase()}.`,
        }),
      );
      return;
    }

    const changes: Record<string, string | number | null> = {};

    if (!samePartNumber(values.part_number, initial.part_number)) {
      changes.part_number = values.part_number;
    }
    // El servidor guarda serial y lote en mayúsculas: sn-1 sobre SN-1 no cambia nada.
    if (!isConsumable && !sameCode(values.serial, initial.serial)) {
      changes.serial = values.serial.trim() || null;
    }
    if (isConsumable && !sameCode(values.lot_number, initial.lot_number)) {
      changes.lot_number = values.lot_number.trim() || null;
    }
    if (
      values.manufacturer_id &&
      values.manufacturer_id !== initial.manufacturer_id
    ) {
      changes.manufacturer_id = Number(values.manufacturer_id);
    }
    if (values.condition_id && values.condition_id !== initial.condition_id) {
      changes.condition_id = Number(values.condition_id);
    }
    if (!sameName(values.description, initial.description)) {
      changes.description = values.description;
    }

    if (Object.keys(changes).length === 0) {
      toast.info("No hay cambios que guardar.", {
        description: "Modifique al menos un dato para registrar la corrección.",
      });
      return;
    }

    try {
      const result = await correctIncomingData.mutateAsync({
        id: article.id,
        reason: values.reason.trim(),
        ...changes,
      });
      onClose();

      // Quedó unido a otra llegada de su compra: esta ficha ya no es la que se
      // inspecciona, sino la del artículo que las reúne.
      if (result.merged_into && selectedCompany?.slug) {
        router.replace(
          `/${selectedCompany.slug}/control_calidad/incoming/${result.merged_into}`,
        );
      }
    } catch (error) {
      const errors = serverFieldErrors(error);
      if (errors) {
        applyServerFieldErrors(form.setError, errors, FIELD_LABELS);
      }
    }
  };

  return (
    <Form {...form}>
      <ArticleFormShell
        busy={busy}
        canSave
        isEditing
        submitLabel="Guardar corrección"
        submitIcon={<FilePenLine />}
        onCancel={onClose}
        onSubmit={(e) => {
          e.stopPropagation();
          form.handleSubmit(onSubmit, invalidFormHandler(FIELD_LABELS))(e);
        }}
      >
        <PanelSection
          icon={Hash}
          title="Identificación"
          hint="Lo que el inspector confronta con la etiqueta de la pieza."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="part_number"
              render={({ field, fieldState }) => (
                <FormItem>
                  <PanelFieldLabel>
                    Número de parte
                    {initial.part_number && (
                      <RequiredIndicator invalid={!!fieldState.error} />
                    )}
                  </PanelFieldLabel>
                  <FormControl>
                    <Input
                      autoComplete="off"
                      maxLength={255}
                      disabled={busy}
                      className={`${fieldClass} font-mono uppercase`}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {isConsumable ? (
              <FormField
                control={form.control}
                name="lot_number"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Lote</PanelFieldLabel>
                    <FormControl>
                      <Input
                        autoComplete="off"
                        maxLength={255}
                        disabled={busy}
                        className={`${fieldClass} font-mono uppercase`}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <FormField
                control={form.control}
                name="serial"
                render={({ field }) => (
                  <FormItem>
                    <PanelFieldLabel>Serial</PanelFieldLabel>
                    <FormControl>
                      <Input
                        autoComplete="off"
                        maxLength={255}
                        disabled={busy}
                        className={`${fieldClass} font-mono uppercase`}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="manufacturer_id"
              render={({ field, fieldState }) => (
                <FormItem>
                  <PanelFieldLabel>Fabricante</PanelFieldLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={busy}
                  >
                    <FormControl>
                      <SelectTrigger className={selectTriggerClass}>
                        <SelectValue placeholder="Seleccione el fabricante" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {loadingManufacturers && (
                        <SelectItem value="loading" disabled>
                          Cargando fabricantes...
                        </SelectItem>
                      )}
                      {manufacturers.map((m) => (
                        <SelectItem key={m.id} value={String(m.id)}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="condition_id"
              render={({ field, fieldState }) => (
                <FormItem>
                  <PanelFieldLabel>Condición</PanelFieldLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={busy}
                  >
                    <FormControl>
                      <SelectTrigger className={selectTriggerClass}>
                        <SelectValue placeholder="Seleccione la condición" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {loadingConditions && (
                        <SelectItem value="loading" disabled>
                          Cargando condiciones...
                        </SelectItem>
                      )}
                      {conditions.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </PanelSection>

        <PanelSection icon={Layers} title="Descripción">
          <FormField
            control={form.control}
            name="description"
            render={({ field, fieldState }) => (
              <FormItem>
                <PanelFieldLabel>
                  Descripción del artículo
                  {initial.description && (
                    <RequiredIndicator invalid={!!fieldState.error} />
                  )}
                </PanelFieldLabel>
                <FormControl>
                  <Input
                    autoComplete="off"
                    maxLength={255}
                    disabled={busy}
                    className={`${fieldClass} uppercase`}
                    {...field}
                  />
                </FormControl>
                <p className={hintClass}>
                  Se aplica a este artículo y a las llegadas de la misma compra
                  que ya se unieron a él. Los demás artículos conservan su
                  descripción.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
        </PanelSection>

        <PanelSection icon={MessageSquare} title="Motivo de la corrección">
          <FormField
            control={form.control}
            name="reason"
            render={({ field, fieldState }) => (
              <FormItem>
                <PanelFieldLabel>
                  ¿Qué se corrige y por qué?
                  <RequiredIndicator invalid={!!fieldState.error} />
                </PanelFieldLabel>
                <FormControl>
                  <Textarea
                    rows={3}
                    maxLength={1000}
                    disabled={busy}
                    placeholder="Ej.: el número de parte de la etiqueta no coincide con el registrado."
                    className={textareaClass}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </PanelSection>
      </ArticleFormShell>
    </Form>
  );
}
