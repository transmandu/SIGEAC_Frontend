"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@/lib/zod-resolver";
import { z } from "zod";
import { format, parseISO } from "date-fns";
import { Gauge, Wrench } from "lucide-react";

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Form,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatePickerField } from "@/components/ui/DatePickerField";
import { cn } from "@/lib/utils";

import {
  ArticleDetailsSection,
  savedImageUrl,
} from "@/components/forms/mantenimiento/almacen/_components/ArticleDetailsSection";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import { CheckboxCard } from "@/components/forms/mantenimiento/almacen/_components/CheckboxCard";
import {
  applyServerFieldErrors,
  invalidFormHandler,
} from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import {
  FieldLabelRow,
  FormSection,
  fieldClass,
  hintClass,
  labelClass,
  selectTriggerClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";

import { ArticleFormShell } from "./ArticleFormShell";
import {
  ArticlePreviewDialog,
  previewDate,
  previewList,
  type PreviewGroup,
} from "./ArticlePreviewDialog";
import { IdentificationSection } from "./sections/IdentificationSection";
import { DestinationChecks } from "./sections/DestinationChecks";
import { WarehouseDetailsSection } from "./sections/WarehouseDetailsSection";
import {
  ARTICLE_SOURCES,
  articleFieldLabels,
  requireSourceJustification,
  sourceLabel,
  type ArticleFormProps,
} from "./types";
import { useArticleForm, useReportFormState } from "./useArticleForm";
import { validateSplitSerials } from "./category-change";
import { MultiSerialInput } from "./sections/MultiSerialInput";

const formSchema = z
  .object({
    part_number: z
      .string()
      .min(2, "El número de parte debe tener al menos 2 caracteres."),
    alternative_part_number: z
      .array(
        z
          .string()
          .min(2, "Cada número alterno debe tener al menos 2 caracteres."),
      )
      .optional(),
    is_pma: z.boolean().optional(),
    oem_part_number: z.string().optional(),
    pma_part_numbers: z
      .array(
        z.string().min(2, "Cada número PMA debe tener al menos 2 caracteres."),
      )
      .optional(),
    serial: z.string().optional(),
    model: z.string().optional(),
    description: z.string().optional(),
    zone: z.string().optional(),
    manufacturer_id: z.string().min(1, "Seleccione un fabricante"),
    batch_id: z.string().min(1, "Seleccione una descripción"),

    needs_calibration: z.boolean().optional(),
    calibration_date: z.date().optional(),
    next_calibration: z.coerce.number().int().positive().optional(),

    image: z.instanceof(File).optional(),
    has_documentation: z.boolean().optional(),
    destination_unknown: z.boolean().optional(),
    goes_to_inventory: z.boolean().optional(),
    purchase_order_number: z.string().optional(),

    source: z.enum(ARTICLE_SOURCES).optional(),
    sender: z.string().optional(),
    origin: z.string().optional(),
    destination: z.string().optional(),
    justification: z.string().optional(),
  })
  .superRefine(requireSourceJustification)
  .superRefine((values, ctx) => {
    if (!values.needs_calibration) return;

    if (!values.calibration_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ingrese la última fecha de calibración.",
        path: ["calibration_date"],
      });
    }
    if (!values.next_calibration || values.next_calibration <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Indique el periodo de calibración.",
        path: ["next_calibration"],
      });
    }
  });

type FormValues = z.infer<typeof formSchema>;

const FIELD_LABELS = articleFieldLabels("Descripción de herramienta", {
  calibration_date: "Última calibración",
  next_calibration: "Periodo de calibración",
});

/** El almacén marca "no aplica" con esta fecha centinela. */
const NOT_APPLICABLE = "1900-01-01";

const isNotApplicable = (value?: Date | null) =>
  !!value &&
  value.getFullYear() === 1900 &&
  value.getMonth() === 0 &&
  value.getDate() === 1;

const apiDate = (value?: Date | null) => {
  if (!(value instanceof Date) || Number.isNaN(value.getTime()))
    return undefined;

  return isNotApplicable(value) ? NOT_APPLICABLE : format(value, "yyyy-MM-dd");
};

/**
 * La fecha de recepción distingue "No aplica" de "sin indicar", cosa que la
 * fecha de calibración no necesita.
 *
 * El picker manda `null` al marcar la casilla y `undefined` al no tocarla.
 * "No aplica" viaja como cadena vacía —multipart no transporta null— y el
 * backend la guarda como NULL; omitir el campo, en cambio, lo rellena con hoy.
 * Vive aparte porque `apiDate` lo comparten fabricación, caducidad y shelf
 * life, donde `null` y `undefined` sí significan lo mismo.
 */
const receptionApiDate = (value?: Date | null) =>
  value === null ? "" : apiDate(value);

/**
 * Registro de herramientas, para cualquier destino.
 *
 * Reemplaza a DirectRegisterToolForm, ReceptionRegisterToolForm y
 * CreateToolForm, que eran el mismo formulario con distinto `status`.
 */
export default function ToolArticleForm({
  initialData,
  isEditing,
  onEditSuccess,
  onCancel,
  submitLabel,
  onStateChange,
  showPreview,
  targetCategory,
  requiredSerialCount,
  categoryChangeBlocked,
}: ArticleFormProps) {
  // Al crear se precarga hoy: es la fecha correcta en la práctica —una
  // herramienta se registra cuando llega— y deja a la vista lo que se va a
  // guardar, en vez de un campo vacío que el backend rellena por detrás. Sigue
  // siendo editable, y "No aplica" (null) o borrarlo son decisiones explícitas.
  const [receptionDate, setReceptionDate] = useState<Date | null | undefined>(
    initialData?.reception_date
      ? parseISO(initialData.reception_date)
      : isEditing
        ? // Guardado como null = "No aplica"; si el campo ni llegó, no se sabe
          // qué hay y el guardado no debe tocarlo.
          initialData?.reception_date === null
          ? null
          : undefined
        : new Date(),
  );
  const [preview, setPreview] = useState<FormValues | null>(null);

  // El artículo llega como `batch` (endpoint show) o `batches` según el origen.
  const currentBatch = useMemo(
    () => initialData?.batch ?? initialData?.batches,
    [initialData],
  );

  const defaults = useMemo<FormValues>(
    () => ({
      part_number: initialData?.part_number ?? "",
      alternative_part_number: initialData?.alternative_part_number ?? [],
      is_pma: Boolean((initialData as any)?.is_pma),
      oem_part_number: (initialData as any)?.oem_part_number ?? "",
      pma_part_numbers: (initialData as any)?.pma_part_numbers ?? [],
      serial: initialData?.serial ?? "",
      model: initialData?.tool?.model ?? "",
      description: initialData?.description ?? "",
      zone: initialData?.zone ?? "",
      manufacturer_id: initialData?.manufacturer?.id?.toString() ?? "",
      batch_id: currentBatch?.id?.toString() ?? "",
      needs_calibration: initialData?.tool?.needs_calibration ?? false,
      calibration_date: initialData?.tool?.calibration_date
        ? parseISO(initialData.tool.calibration_date)
        : undefined,
      next_calibration: initialData?.tool?.next_calibration
        ? Number(initialData.tool.next_calibration)
        : undefined,
      has_documentation:
        (initialData?.has_documentation ?? false) ||
        (initialData?.document_requirements?.length ?? 0) > 0,
      destination_unknown: false,
      goes_to_inventory: false,
      purchase_order_number: initialData?.purchase_order_number ?? "",
      source: initialData?.source || undefined,
      sender: initialData?.sender ?? "",
      origin: initialData?.origin ?? "",
      destination: initialData?.destination ?? "",
      justification: initialData?.justification ?? "",
    }),
    [currentBatch, initialData],
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: defaults,
    mode: "onBlur",
  });

  const initialReceptionRef = useMemo(
    () =>
      initialData?.reception_date
        ? parseISO(initialData.reception_date).getTime()
        : null,
    [initialData],
  );
  const datesDirty = (receptionDate?.getTime() ?? null) !== initialReceptionRef;

  const {
    batches,
    batchesLoading,
    refetchBatches,
    manufacturers,
    manufacturersLoading,
    documents,
    setDocuments,
    reloadDocuments,
    busy,
    submit,
    canSaveWith,
    reportState,
    router,
  } = useArticleForm({
    category: "TOOL",
    articleType: "tool",
    initialData,
    isEditing,
    onEditSuccess,
    onStateChange,
    extraDirty: datesDirty,
    targetCategory,
  });

  // Atado al id y no al objeto: `initialData` llega de una query, así que un
  // refetch devuelve otro objeto con los mismos datos y volvía a resetear el
  // formulario encima de lo que el usuario estaba escribiendo.
  const articleId = initialData?.id;

  useEffect(() => {
    if (!initialData) return;
    form.reset(defaults);
    reloadDocuments(initialData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [articleId]);

  const needsCalibration = useWatch({
    control: form.control,
    name: "needs_calibration",
  });
  const hasDocumentation = useWatch({
    control: form.control,
    name: "has_documentation",
  });
  const partNumber = useWatch({ control: form.control, name: "part_number" });
  const batchId = useWatch({ control: form.control, name: "batch_id" });
  const manufacturerId = useWatch({
    control: form.control,
    name: "manufacturer_id",
  });
  const imageFile = useWatch({ control: form.control, name: "image" });
  const source = useWatch({ control: form.control, name: "source" });

  const isSplitting = (requiredSerialCount ?? 1) > 1;
  const [splitSerials, setSplitSerials] = useState<string[]>(() => {
    const first = initialData?.serial;
    return typeof first === "string" && first.trim() ? [first.trim()] : [];
  });

  const canSave =
    !categoryChangeBlocked &&
    canSaveWith(
      form.formState.isDirty || (isSplitting && splitSerials.length > 0),
      !!partNumber && !!batchId && !!manufacturerId,
    );
  useReportFormState(reportState, canSave);

  const handleValidatedSubmit = (values: FormValues) => {
    if (isSplitting && requiredSerialCount) {
      const error = validateSplitSerials(splitSerials, requiredSerialCount);
      if (error) {
        form.setError("serial", { type: "manual", message: error });
        return;
      }
      form.clearErrors("serial");
    }

    if (showPreview) {
      setPreview(values);
    } else {
      void save(values);
    }
  };

  const save = async (values: FormValues) => {
    const {
      destination_unknown,
      goes_to_inventory,
      purchase_order_number,
      ...rest
    } = values;

    // El número lo define la orden del sistema: no se reenvía para que no
    // pueda pisar el de la orden por otra vía que no sea el formulario.
    const manualOrderNumber = initialData?.purchase_order_id
      ? {}
      : { purchase_order_number: purchase_order_number?.trim() || undefined };

    await submit({
      hasDocumentation: values.has_documentation,
      destination: { destination_unknown, goes_to_inventory },
      payload: {
        ...rest,
        ...manualOrderNumber,
        ...(isSplitting
          ? {
              serial: undefined,
              serials: splitSerials.map((s) => s.trim()).filter(Boolean),
            }
          : {}),
        calibration_date: apiDate(values.calibration_date),
        reception_date: receptionApiDate(receptionDate),
      },
      onFieldErrors: (errors) =>
        applyServerFieldErrors(form.setError, errors, FIELD_LABELS),
      afterCreate: () => {
        form.reset();
        setReceptionDate(new Date());
      },
    });

    setPreview(null);
  };

  const previewGroups: PreviewGroup[] = useMemo(() => {
    const values = preview;
    if (!values) return [];

    const batchName = batches?.find((b) => `${b.id}` === values.batch_id)?.name;
    const manufacturerName = manufacturers?.find(
      (m) => `${m.id}` === values.manufacturer_id,
    )?.name;

    return [
      {
        title: "Identificación",
        fields: [
          { label: "Nro. de parte", value: values.part_number },
          {
            label: "Nros. alternos",
            value: previewList(values.alternative_part_number),
          },
          ...(values.is_pma
            ? [
                { label: "Aprobación", value: "PMA" },
                {
                  label: "P/N OEM al que reemplaza",
                  value: values.oem_part_number,
                },
              ]
            : [
                {
                  label: "P/N PMA equivalentes",
                  value: previewList(values.pma_part_numbers),
                },
              ]),
          { label: "Descripción", value: batchName },
          {
            label: isSplitting ? "Seriales" : "Serial",
            value: isSplitting ? previewList(splitSerials) : values.serial,
          },
          { label: "Modelo", value: values.model },
          { label: "Fabricante", value: manufacturerName },
          { label: "Ubicación interna", value: values.zone },
          {
            label: "Nro. de orden de compra",
            value: values.purchase_order_number,
          },
        ],
      },
      {
        title: "Calibración",
        fields: values.needs_calibration
          ? [
              {
                label: "Última calibración",
                value: previewDate(values.calibration_date),
              },
              {
                label: "Periodo",
                value: values.next_calibration
                  ? `${values.next_calibration} días`
                  : undefined,
              },
            ]
          : [{ label: "¿Requiere calibración?", value: "No" }],
      },
      {
        title: "Detalles de almacén",
        fields: [
          { label: "Procedencia", value: sourceLabel(values.source) },
          { label: "Remitente", value: values.sender },
          { label: "Origen", value: values.origin },
          { label: "Destino", value: values.destination },
          { label: "Fecha de recepción", value: previewDate(receptionDate) },
          { label: "Justificación", value: values.justification, full: true },
        ],
      },
      {
        title: "Detalles y documentos",
        fields: [
          {
            label: "¿Requiere o llegó con documentación?",
            value: values.has_documentation ? "Sí" : "No",
          },
          {
            label: "Documentos seleccionados",
            value: values.has_documentation ? documents.length : undefined,
          },
          { label: "Imagen", value: values.image?.name ?? "Ninguna" },
          {
            label: "Destino indeterminado",
            value: values.destination_unknown ? "Sí" : "No",
          },
          { label: "Observaciones", value: values.description, full: true },
        ],
      },
    ];
  }, [
    batches,
    documents.length,
    isSplitting,
    manufacturers,
    preview,
    receptionDate,
    splitSerials,
  ]);

  return (
    <Form {...form}>
      <ArticleFormShell
        isEditing={isEditing}
        busy={busy}
        canSave={canSave}
        submitLabel={submitLabel}
        hideActions={!!onStateChange}
        opensPreview={showPreview}
        onCancel={onCancel ?? (() => router.back())}
        // La vista previa la pide quien monta el formulario: solo el
        // alta y la edición formales del artículo la usan. Al crear se
        // confirma lo que va a nacer; al editar, cómo queda.
        onSubmit={form.handleSubmit(
          handleValidatedSubmit,
          invalidFormHandler(FIELD_LABELS),
        )}
      >
        <IdentificationSection
          form={form}
          batches={batches}
          batchesLoading={batchesLoading}
          manufacturers={manufacturers}
          manufacturersLoading={manufacturersLoading}
          batchLabel="Descripción de herramienta"
          batchCategory="TOOL"
          purchaseOrderLocked={!!initialData?.purchase_order_id}
          manufacturerRequired
          disabled={busy}
          onBatchCreated={async (batchName) => {
            const { data: updated } = await refetchBatches();
            const created = updated?.find((batch) => batch.name === batchName);
            if (created) {
              form.setValue("batch_id", created.id.toString(), {
                shouldValidate: true,
                shouldDirty: true,
              });
            }
          }}
          identifiers={
            <FormField
              control={form.control}
              name="serial"
              render={({ field }) => (
                <FormItem className="w-full">
                  <FieldLabelRow>
                    <FormLabel className={labelClass}>
                      {isSplitting
                        ? `Seriales requeridos (${requiredSerialCount})`
                        : "Serial"}
                    </FormLabel>
                  </FieldLabelRow>
                  <FormControl>
                    {isSplitting ? (
                      <MultiSerialInput
                        values={splitSerials}
                        onChange={(next) => {
                          setSplitSerials(next);
                          form.clearErrors("serial");
                        }}
                        disabled={busy}
                      />
                    ) : (
                      <Input
                        placeholder="Ej: S-000123"
                        {...field}
                        value={field.value ?? ""}
                        disabled={busy}
                        className={fieldClass}
                      />
                    )}
                  </FormControl>
                  {isSplitting && (
                    <FormDescription className={hintClass}>
                      Ingrese exactamente {requiredSerialCount} seriales
                      distintos (uno por cada unidad).
                    </FormDescription>
                  )}
                  <FormDescription className={hintClass}>
                    Serial de la herramienta.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          }
        >
          <FormField
            control={form.control}
            name="model"
            render={({ field }) => (
              <FormItem className="w-full">
                <FieldLabelRow>
                  <FormLabel className={labelClass}>Modelo</FormLabel>
                </FieldLabelRow>
                <FormControl>
                  <Input
                    placeholder="Ej: TW-500-A"
                    {...field}
                    value={field.value ?? ""}
                    disabled={busy}
                    className={fieldClass}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </IdentificationSection>

        <FormSection
          icon={Gauge}
          title="Calibración"
          hint="Solo si la herramienta requiere un ciclo de calibración."
        >
          <div className="space-y-4">
            <CheckboxCard
              id="needs-calibration"
              checked={needsCalibration}
              onCheckedChange={(checked) =>
                form.setValue("needs_calibration", checked, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              label="¿Requiere calibración?"
              description="Activa los campos del ciclo de calibración."
              disabled={busy}
            />

            {/* Sub-grid propio: si estos campos fueran hijos directos
                            del grid de la sección, aparecer y desaparecer
                            reordenaría el resto de las celdas. */}
            {needsCalibration && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="calibration_date"
                  render={({ field, fieldState }) => (
                    // `space-y-0`: el campo ya trae su propia
                    // separación entre rótulo e input.
                    <FormItem className="w-full space-y-0">
                      <DatePickerField
                        label="Última calibración"
                        markRequired
                        error={fieldState.error?.message}
                        value={field.value}
                        setValue={(date) =>
                          form.setValue("calibration_date", date ?? undefined, {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                        description="Fecha de la última calibración realizada."
                        busy={busy}
                        shortcuts="back"
                        maxYear={new Date().getFullYear()}
                      />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="next_calibration"
                  render={({ field, fieldState }) => (
                    <FormItem className="w-full">
                      {/* `h-4`: iguala la altura del rótulo
                                                del campo de fecha, que reserva
                                                sitio para su casilla. */}
                      <FormLabel
                        className={cn(labelClass, "flex h-4 items-center")}
                      >
                        Periodo de calibración
                        <RequiredIndicator invalid={!!fieldState.error} />
                      </FormLabel>
                      <Select
                        onValueChange={(value) => field.onChange(Number(value))}
                        value={field.value ? String(field.value) : undefined}
                        disabled={busy}
                      >
                        <FormControl>
                          <SelectTrigger className={selectTriggerClass}>
                            <SelectValue placeholder="Seleccione un periodo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="365">Anual (365 días)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription className={hintClass}>
                        Periodo para programar la próxima calibración.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}
          </div>
        </FormSection>

        <WarehouseDetailsSection
          control={form.control}
          receptionDate={receptionDate}
          onReceptionDateChange={setReceptionDate}
          isEditing={isEditing}
          disabled={busy}
          source={source}
          hasSystemOrder={!!initialData?.purchase_order_id}
        />

        <ArticleDetailsSection
          control={form.control}
          descriptionPlaceholder="Ej: Torquímetro 1/2'' rango 20–200 Nm..."
          descriptionHint="Observaciones sobre la herramienta."
          imageLabel="Imagen de la herramienta"
          imageFile={imageFile}
          onImageChange={(file) =>
            form.setValue("image", file, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
          currentImageUrl={savedImageUrl(initialData?.image)}
          hasDocumentation={hasDocumentation}
          onHasDocumentationChange={(checked) =>
            form.setValue("has_documentation", checked, { shouldDirty: true })
          }
          documents={documents}
          onDocumentsChange={setDocuments}
          consignedRequirements={initialData?.document_requirements}
          disabled={busy}
        />

        {!isEditing && <DestinationChecks form={form} disabled={busy} />}
      </ArticleFormShell>

      <ArticlePreviewDialog
        open={!!preview}
        onClose={() => setPreview(null)}
        onConfirm={() => preview && save(preview)}
        title={
          isEditing
            ? "Confirmar cambios de la herramienta"
            : "Vista previa de la herramienta"
        }
        description={
          isEditing
            ? "Así quedará la herramienta con los cambios aplicados."
            : undefined
        }
        confirmLabel={isEditing ? "Guardar cambios" : "Registrar"}
        groups={previewGroups}
        busy={busy}
      />
    </Form>
  );
}
