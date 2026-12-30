"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@/lib/zod-resolver";
import { z } from "zod";
import { format, parseISO } from "date-fns";
import { CalendarDays, Package, Ruler, Scale } from "lucide-react";

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { DatePickerField } from "@/components/ui/DatePickerField";
import { useGetUnits } from "@/hooks/general/unidades/useGetPrimaryUnits";
import { useGetConditions } from "@/hooks/general/condiciones/useGetConditions";
import { useGetArticleUnitConversions } from "@/hooks/mantenimiento/almacen/articulos/useArticleUnitConversions";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { Unit } from "@/types";

import {
  ArticleDetailsSection,
  savedImageUrl,
} from "@/components/forms/mantenimiento/almacen/_components/ArticleDetailsSection";
import {
  BaseUnitChangeNotice,
  EMPTY_BASE_UNIT_CHANGE,
  baseUnitChangePayload,
  isBaseUnitChangeReady,
  type BaseUnitChangeValue,
} from "@/components/forms/mantenimiento/almacen/BaseUnitChangeNotice";
import {
  ConsumableConversionsField,
  type ConsumableConversionInput,
} from "@/components/forms/mantenimiento/almacen/ConsumableConversionsField";
import {
  DimensionFields,
  EMPTY_DIMENSION,
  dimensionPayload,
  type DimensionDraft,
} from "@/components/forms/mantenimiento/almacen/_components/DimensionFields";
import {
  FieldLabelRow,
  FormSection,
  hintClass,
  labelClass,
  fieldClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { NumericInput } from "@/components/forms/mantenimiento/almacen/_components/NumericInput";
import {
  applyServerFieldErrors,
  invalidFormHandler,
} from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";

import { ArticleFormShell } from "./ArticleFormShell";
import {
  ArticlePreviewDialog,
  previewDate,
  previewList,
  type PreviewGroup,
} from "./ArticlePreviewDialog";
import {
  IdentificationSection,
  SearchableSelect,
} from "./sections/IdentificationSection";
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
import { useResettingState } from "@/hooks/useResettingState";

const formSchema = z
  .object({
    part_number: z
      .string({ message: "Debe ingresar un número de parte." })
      .min(2, "El número de parte debe contener al menos 2 caracteres."),
    lot_number: z.string().optional(),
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
    description: z.string().optional(),
    zone: z.string().optional(),
    manufacturer_id: z.string().optional(),
    condition_id: z.string().optional(),
    batch_id: z.string().min(1, "Seleccione una descripción"),
    quantity: z.coerce
      .number({ message: "Debe ingresar una cantidad." })
      .min(0, "No puede ser negativo."),
    // Sin `min_quantity`: el nivel que alerta pertenece al renglón, no al lote.
    primary_unit_id: z.number().optional(),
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
  .superRefine(requireSourceJustification);

type FormValues = z.infer<typeof formSchema>;

const FIELD_LABELS = articleFieldLabels("Descripción de consumible", {
  quantity: "Cantidad",
});

/** El almacén marca "no aplica" con esta fecha centinela. */
const NOT_APPLICABLE = "1900-01-01";

const isNotApplicable = (date?: Date | null) =>
  !!date &&
  date.getFullYear() === 1900 &&
  date.getMonth() === 0 &&
  date.getDate() === 1;

const apiDate = (date?: Date | null) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return undefined;

  return isNotApplicable(date) ? NOT_APPLICABLE : format(date, "yyyy-MM-dd");
};

/**
 * La fecha de recepción distingue "No aplica" de "sin indicar", cosa que el
 * resto de las fechas no necesita.
 *
 * El picker manda `null` al marcar la casilla y `undefined` al no tocarla.
 * "No aplica" viaja como cadena vacía —multipart no transporta null— y el
 * backend la guarda como NULL; omitir el campo, en cambio, lo rellena con hoy.
 * Vive aparte porque `apiDate` lo comparten fabricación, caducidad y shelf
 * life, donde `null` y `undefined` sí significan lo mismo.
 */
const receptionApiDate = (date?: Date | null) =>
  date === null ? "" : apiDate(date);

/**
 * Registro de consumibles, para cualquier destino.
 *
 * Reemplaza a DirectRegisterConsumableForm, ReceptionRegisterConsumableForm y
 * CreateConsumableForm.
 */
export default function ConsumableArticleForm({
  initialData,
  isEditing,
  onEditSuccess,
  onCancel,
  submitLabel,
  onStateChange,
  showPreview,
  targetCategory,
}: ArticleFormProps) {
  const { selectedCompany } = useCompanyStore();
  const { data: units, isLoading: unitsLoading } = useGetUnits(
    selectedCompany?.slug,
  );
  const { data: conditions, isLoading: conditionsLoading } = useGetConditions();

  const [fabricationDate, setFabricationDate] = useState<
    Date | null | undefined
  >(
    initialData?.consumable?.fabrication_date
      ? parseISO(initialData.consumable.fabrication_date)
      : null,
  );
  const [expirationDate, setExpirationDate] = useState<Date | null | undefined>(
    initialData?.consumable?.expiration_date
      ? parseISO(initialData.consumable.expiration_date)
      : null,
  );
  const [shelfLifeDate, setShelfLifeDate] = useState<Date | null | undefined>(
    initialData?.consumable?.shelf_life
      ? parseISO(initialData.consumable.shelf_life)
      : null,
  );
  // Al crear se precarga hoy: es la fecha correcta en la práctica —un artículo
  // se registra cuando llega— y deja a la vista lo que se va a guardar, en vez
  // de un campo vacío que el backend rellena por detrás. Sigue siendo editable,
  // y "No aplica" (null) o borrarlo son decisiones explícitas del usuario.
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

  // Conversiones y dimensiones son listas, no campos: viajan junto al payload.
  const [dimension, setDimension] = useState<DimensionDraft>(EMPTY_DIMENSION);

  // Al editar hay que partir de las equivalencias ya guardadas: el backend
  // trata la lista enviada como el conjunto completo y borra las que falten,
  // así que arrancar vacío y agregar una sola eliminaría el resto.
  const { data: existingConversions } = useGetArticleUnitConversions(
    "consumables",
    isEditing && !targetCategory ? (initialData?.id ?? null) : null,
    selectedCompany?.slug,
  );

  const [conversions, setConversions] = useResettingState<
    ConsumableConversionInput[]
  >(
    () =>
      existingConversions?.conversions.map((row) => ({
        unit_id: Number(row.unit.id),
        direction: "base_per_unit" as const,
        value: row.base_per_unit,
      })) ?? [],
    [existingConversions],
  );

  // Al editar, la unidad base ya está fijada por el consumible existente.
  const [baseUnit, setBaseUnit] = useResettingState<Unit | null>(() => {
    const unitId = initialData?.consumable?.primary_unit_id;
    if (!unitId || !units) return null;

    return units.find((unit) => `${unit.id}` === `${unitId}`) ?? null;
  }, [initialData, units]);
  const [unitChange, setUnitChange] = useState<BaseUnitChangeValue>(
    EMPTY_BASE_UNIT_CHANGE,
  );

  const [preview, setPreview] = useState<FormValues | null>(null);

  const currentBatch = useMemo(
    () => initialData?.batch ?? initialData?.batches,
    [initialData],
  );

  const defaults = useMemo<FormValues>(
    () => ({
      part_number: initialData?.part_number ?? "",
      lot_number: initialData?.consumable?.lot_number ?? "",
      alternative_part_number: initialData?.alternative_part_number ?? [],
      is_pma: Boolean((initialData as any)?.is_pma),
      oem_part_number: (initialData as any)?.oem_part_number ?? "",
      pma_part_numbers: (initialData as any)?.pma_part_numbers ?? [],
      description: initialData?.description ?? "",
      zone: initialData?.zone ?? "",
      manufacturer_id: initialData?.manufacturer?.id?.toString() ?? "",
      condition_id: initialData?.condition?.id?.toString() ?? "",
      batch_id: currentBatch?.id?.toString() ?? "",
      quantity: initialData?.consumable?.quantity ?? 0,
      primary_unit_id: initialData?.consumable?.primary_unit_id
        ? Number(initialData.consumable.primary_unit_id)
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

  const originalUnit = useMemo(
    () =>
      units?.find(
        (unit) =>
          `${unit.id}` === `${initialData?.consumable?.primary_unit_id}`,
      ),
    [initialData, units],
  );
  const unitChanged =
    !!isEditing &&
    !!baseUnit &&
    !!originalUnit &&
    baseUnit.id !== originalUnit.id;
  const hasDimensionProfile =
    !!isEditing && !!initialData?.consumable?.dimension;
  const unitChangeBlocked = unitChanged && !isBaseUnitChangeReady(unitChange);

  const initialDatesRef = useMemo(
    () => ({
      fabrication: initialData?.consumable?.fabrication_date
        ? parseISO(initialData.consumable.fabrication_date).getTime()
        : null,
      expiration: initialData?.consumable?.expiration_date
        ? parseISO(initialData.consumable.expiration_date).getTime()
        : null,
      shelfLife: initialData?.consumable?.shelf_life
        ? parseISO(initialData.consumable.shelf_life).getTime()
        : null,
      reception: initialData?.reception_date
        ? parseISO(initialData.reception_date).getTime()
        : null,
    }),
    [initialData],
  );

  const datesDirty =
    (fabricationDate?.getTime() ?? null) !== initialDatesRef.fabrication ||
    (expirationDate?.getTime() ?? null) !== initialDatesRef.expiration ||
    (shelfLifeDate?.getTime() ?? null) !== initialDatesRef.shelfLife ||
    (receptionDate?.getTime() ?? null) !== initialDatesRef.reception;

  const {
    batches,
    batchesLoading,
    refetchBatches,
    manufacturers,
    manufacturersLoading,
    documents,
    setDocuments,
    reloadDocuments,
    busy: baseBusy,
    submit,
    canSaveWith,
    reportState,
    router,
  } = useArticleForm({
    category: "CONSUMABLE",
    articleType: "consumable",
    initialData,
    isEditing,
    onEditSuccess,
    onStateChange,
    extraDirty: datesDirty,
    targetCategory,
  });

  const busy = baseBusy || unitsLoading || conditionsLoading;

  // Atado al id y no al objeto: `initialData` llega de una query, así que un
  // refetch devuelve otro objeto con los mismos datos y volvía a resetear el
  // formulario encima de lo que el usuario estaba escribiendo. Al vaciar un
  // campo opcional eso reponía el valor anterior, y parecía que el número no
  // se dejaba borrar.
  const articleId = initialData?.id;

  useEffect(() => {
    if (!initialData) return;
    form.reset(defaults);
    reloadDocuments(initialData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [articleId]);

  const hasDocumentation = useWatch({
    control: form.control,
    name: "has_documentation",
  });
  const quantity = useWatch({ control: form.control, name: "quantity" });
  const partNumber = useWatch({ control: form.control, name: "part_number" });
  const batchId = useWatch({ control: form.control, name: "batch_id" });
  const imageFile = useWatch({ control: form.control, name: "image" });
  const source = useWatch({ control: form.control, name: "source" });

  const canSave = canSaveWith(
    form.formState.isDirty,
    !!partNumber && !!batchId && !unitChangeBlocked,
  );
  useReportFormState(reportState, canSave);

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
        fabrication_date: apiDate(fabricationDate),
        expiration_date: apiDate(expirationDate),
        shelf_life: apiDate(shelfLifeDate),
        reception_date: receptionApiDate(receptionDate),
        primary_unit_id: baseUnit?.id,
        ...(unitChanged ? baseUnitChangePayload(unitChange) : {}),
        // Con cambio de base el backend reorienta las equivalencias ya
        // guardadas; las del estado siguen escritas contra la unidad anterior.
        conversions:
          conversions.length > 0 && (!unitChanged || unitChange.relabel)
            ? conversions
            : undefined,
        // Solo activa el modo dimensional; un consumible ya dimensionado
        // conserva sus medidas y el backend ignora el reenvío.
        dimension:
          dimensionPayload(dimension, !!initialData?.consumable?.dimension) ??
          undefined,
      },
      onFieldErrors: (errors) =>
        applyServerFieldErrors(form.setError, errors, FIELD_LABELS),
      afterCreate: () => {
        form.reset();
        setConversions([]);
        setDimension(EMPTY_DIMENSION);
        setFabricationDate(null);
        setExpirationDate(null);
        setShelfLifeDate(null);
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
    const conditionName = conditions?.find(
      (c) => `${c.id}` === values.condition_id,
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
          { label: "Nro. de lote", value: values.lot_number },
          { label: "Condición", value: conditionName },
          { label: "Fabricante", value: manufacturerName },
          { label: "Ubicación interna", value: values.zone },
          {
            label: "Nro. de orden de compra",
            value: values.purchase_order_number,
          },
        ],
      },
      {
        title: "Cantidad y unidades",
        fields: [
          {
            label: "Cantidad",
            value: baseUnit
              ? `${values.quantity} ${baseUnit.label}`
              : values.quantity,
          },
          { label: "Unidad base", value: baseUnit?.label },
          { label: "Equivalencias declaradas", value: conversions.length },
        ],
      },
      {
        title: "Fechas",
        fields: [
          { label: "Fabricación", value: previewDate(fabricationDate) },
          { label: "Caducidad", value: previewDate(expirationDate) },
          { label: "Shelf Life", value: previewDate(shelfLifeDate) },
        ],
      },
      {
        title: "Detalles de almacén",
        fields: [
          { label: "Procedencia", value: sourceLabel(values.source) },
          { label: "Remitente", value: values.sender },
          { label: "Origen", value: values.origin },
          { label: "Destino", value: values.destination },
          {
            label: "Fecha de recepción",
            value: previewDate(receptionDate),
          },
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
    baseUnit,
    batches,
    conditions,
    conversions.length,
    documents.length,
    expirationDate,
    fabricationDate,
    manufacturers,
    shelfLifeDate,
    preview,
    receptionDate,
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
          (values) => (showPreview ? setPreview(values) : save(values)),
          invalidFormHandler(FIELD_LABELS),
        )}
      >
        <IdentificationSection
          form={form}
          batches={batches}
          batchesLoading={batchesLoading}
          manufacturers={manufacturers}
          manufacturersLoading={manufacturersLoading}
          batchLabel="Descripción de consumible"
          batchCategory="CONSUMABLE"
          purchaseOrderLocked={!!initialData?.purchase_order_id}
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
        >
          <FormField
            control={form.control}
            name="lot_number"
            render={({ field }) => (
              <FormItem className="w-full">
                <FieldLabelRow>
                  <FormLabel className={labelClass}>Nro. de lote</FormLabel>
                </FieldLabelRow>
                <FormControl>
                  <Input
                    placeholder="Ej: LOTE123"
                    {...field}
                    value={field.value ?? ""}
                    disabled={busy}
                    className={fieldClass}
                  />
                </FormControl>
                <FormDescription className={hintClass}>
                  Lote del consumible.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="condition_id"
            render={({ field }) => (
              <FormItem className="w-full">
                <FieldLabelRow>
                  <FormLabel className={labelClass}>Condición</FormLabel>
                </FieldLabelRow>
                <SearchableSelect
                  options={conditions}
                  value={field.value}
                  loading={conditionsLoading}
                  disabled={busy}
                  placeholder="Seleccione condición..."
                  searchPlaceholder="Buscar condición..."
                  emptyLabel="No se encontró la condición."
                  onSelect={(condition) =>
                    form.setValue("condition_id", condition.id.toString(), {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                />
                <FormDescription className={hintClass}>
                  Estado del artículo.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </IdentificationSection>

        <FormSection
          icon={Package}
          title="Cantidad y unidad base"
          hint="En qué se cuenta el consumible y cuánto ingresa."
        >
          {/* Dos columnas y no tres: la cantidad mínima salió de aquí
                        —vive en el renglón— y con tres quedaba una celda vacía. */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormItem className="w-full">
              <FormLabel className={labelClass}>Unidad base</FormLabel>
              <SearchableSelect
                options={units?.map((unit) => ({ ...unit, name: unit.label }))}
                value={baseUnit ? `${baseUnit.id}` : undefined}
                loading={unitsLoading}
                disabled={busy || hasDimensionProfile}
                placeholder="Seleccione unidad..."
                searchPlaceholder="Buscar unidad..."
                emptyLabel="No hay unidades disponibles."
                onSelect={(unit) => {
                  setBaseUnit(unit as unknown as Unit);
                  form.setValue("primary_unit_id", Number(unit.id), {
                    shouldDirty: true,
                  });
                }}
              />
              <FormDescription className={hintClass}>
                {hasDimensionProfile
                  ? "Se mide por dimensiones: su unidad base no se puede cambiar."
                  : "En qué se cuenta: LITROS, GALONES, UNIDADES…"}
              </FormDescription>
            </FormItem>

            {unitChanged && originalUnit && baseUnit && (
              <BaseUnitChangeNotice
                className="md:col-span-2"
                oldLabel={originalUnit.label}
                newLabel={baseUnit.label}
                registeredOldPerNew={
                  existingConversions?.conversions.find(
                    (row) => Number(row.unit.id) === Number(baseUnit.id),
                  )?.base_per_unit
                }
                value={unitChange}
                onChange={setUnitChange}
                disabled={busy}
              />
            )}

            <FormField
              control={form.control}
              name="quantity"
              render={({ field, fieldState }) => (
                <FormItem className="w-full">
                  <FormLabel className={labelClass}>
                    Cantidad
                    <RequiredIndicator invalid={!!fieldState.error} />
                  </FormLabel>
                  <FormControl>
                    <NumericInput
                      placeholder="Ej: 15.7"
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                      disabled={busy}
                    />
                  </FormControl>
                  <FormDescription className={hintClass}>
                    Cantidad que ingresa, en la unidad base.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* La cantidad mínima no se captura aquí: pertenece al
                            renglón, que es contra quien se contrasta la suma de
                            sus lotes. Pedirla por artículo daba a entender que
                            el lote tenía un umbral propio, y no dispara nada. */}
          </div>
        </FormSection>

        {/* items-start: sin él las dos celdas comparten altura y, al
                    desplegarse dimensiones, equivalencias queda estirada. */}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <FormSection
            icon={Scale}
            title="Equivalencias de unidad"
            hint="Opcional. Cuántas unidades base hay en otra presentación."
          >
            <ConsumableConversionsField
              units={units ?? []}
              baseUnitId={baseUnit?.id ? Number(baseUnit.id) : undefined}
              value={conversions}
              onChange={setConversions}
              disabled={busy || (unitChanged && !unitChange.relabel)}
            />
          </FormSection>

          <FormSection
            icon={Ruler}
            title="Medición por dimensiones"
            hint="Opcional. Para material que se corta a la medida."
          >
            <DimensionFields
              value={dimension}
              onChange={setDimension}
              quantity={quantity}
              existingProfile={initialData?.consumable?.dimension}
              disabled={busy}
            />
          </FormSection>
        </div>

        <FormSection
          icon={CalendarDays}
          title="Fechas del consumible"
          hint="Fabricación y caducidad, si aplican."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <DatePickerField
              label="Fecha de fabricación"
              value={fabricationDate}
              setValue={setFabricationDate}
              description="Fecha de fabricación del consumible."
              busy={busy}
              shortcuts="back"
              maxYear={new Date().getFullYear()}
              showNotApplicable
              notApplicableInLabel
            />

            <DatePickerField
              label="Fecha de caducidad"
              value={expirationDate}
              setValue={setExpirationDate}
              description="Fecha límite de uso del consumible."
              busy={busy}
              shortcuts="forward"
              showNotApplicable
              notApplicableInLabel
            />

            <DatePickerField
              label="Shelf Life"
              value={shelfLifeDate}
              setValue={setShelfLifeDate}
              description="Hasta cuándo puede permanecer almacenado."
              busy={busy}
              shortcuts="forward"
              showNotApplicable
              notApplicableInLabel
            />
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
          descriptionLabel="Detalles / Observaciones"
          descriptionPlaceholder="Ej: Fluido hidráulico MIL-PRF-83282..."
          descriptionHint="Observaciones sobre el artículo."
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
            ? "Confirmar cambios del consumible"
            : "Vista previa del consumible"
        }
        description={
          isEditing
            ? "Así quedará el consumible con los cambios aplicados."
            : undefined
        }
        confirmLabel={isEditing ? "Guardar cambios" : "Registrar"}
        groups={previewGroups}
        busy={busy}
      />
    </Form>
  );
}
