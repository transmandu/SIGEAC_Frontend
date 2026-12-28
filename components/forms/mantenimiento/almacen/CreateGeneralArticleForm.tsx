"use client";

import { useState, useMemo, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@/lib/zod-resolver";
import * as z from "zod";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Image as ImageIcon,
  Package,
  Ruler,
  ScanBarcode,
  Scale,
  Tag,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useCompanyStore } from "@/stores/CompanyStore";
import {
  useAddQuantityGeneralArticle,
  useCreateGeneralArticle,
  useUpdateGeneralArticle,
} from "@/actions/mantenimiento/almacen/inventario/articulos_generales/actions";
import { useGetUnits } from "@/hooks/general/unidades/useGetPrimaryUnits";
import { useGetWarehousesByLocation } from "@/hooks/administracion/useGetWarehousesByUser";
import { useGetGeneralArticles } from "@/hooks/mantenimiento/almacen/almacen_general/useGetGeneralArticles";
import { GeneralArticle } from "@/types";
import { parseIdentifiers } from "@/types/general-article-individual";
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
import { useGetGeneralArticleIndividuals } from "@/hooks/mantenimiento/almacen/almacen_general/useGeneralArticleIndividuals";
import { useGetConversionByGeneralArticle } from "@/hooks/mantenimiento/almacen/articulos/useGetConvertionsByGeneralArticleId";
import {
  DimensionFields,
  EMPTY_DIMENSION,
  dimensionPayload,
  type DimensionDraft,
} from "./_components/DimensionFields";
import { FormIndividualsSection } from "./_components/FormIndividualsSection";
import {
  EMPTY_INDIVIDUALS_DRAFT,
  individualsDraftError,
  individualsPayload,
  type IndividualIdentifiersDraft,
} from "./_components/IndividualIdentifiersField";
import { NumericInput } from "./_components/NumericInput";
import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
  type FieldLabels,
} from "./_components/form-feedback";
import { invalidFieldClass } from "./_components/form-theme";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import { useResettingState } from "@/hooks/useResettingState";
import { useObjectUrl } from "@/hooks/useObjectUrl";

// Mismo lenguaje visual que el LoginForm: cristal suave con borde slate y
// realce azul al pasar el cursor.
const fieldClass = cn(
  "h-10 rounded-lg text-sm",
  "bg-linear-to-br from-background/70 to-background/40",
  "backdrop-blur-md",
  "border border-slate-400/60 dark:border-slate-600/60",
  "shadow-xs",
  "hover:border-blue-400/30",
  "hover:shadow-md hover:shadow-blue-500/10",
  "transition-all duration-200",
  // Un campo bloqueado tiene que verse bloqueado antes de que el usuario
  // intente usarlo. La regla de `readOnly` se acota a input/textarea: en CSS
  // `:read-only` acierta en todo lo que no sea editable, y un `<button>` —lo
  // que hay detrás de cada combobox— nunca lo es, así que los selectores
  // utilizables salían apagados y con cursor de bloqueo.
  "disabled:cursor-not-allowed disabled:opacity-60",
  "disabled:hover:border-slate-400/60 disabled:hover:shadow-xs dark:disabled:hover:border-slate-600/60",
  "[&:is(input,textarea):read-only]:cursor-not-allowed",
  "[&:is(input,textarea):read-only]:opacity-60",
  "[&:is(input,textarea):read-only]:bg-muted/40",
  "[&:is(input,textarea):read-only]:hover:border-slate-400/60",
  "[&:is(input,textarea):read-only]:hover:shadow-xs",
  invalidFieldClass,
);

/** Cómo se nombra cada campo en el aviso de "datos por corregir". */
const FIELD_LABELS: FieldLabels = {
  description: "Descripción",
  primary_unit_id: "Unidad base",
  quantity: "Cantidad",
  minimum_quantity: "Cantidad mínima",
  maximum_quantity: "Cantidad máxima",
  warehouse_id: "Almacén",
};

const numericFieldClass = cn(fieldClass, "tabular-nums");

const selectTriggerClass = cn(fieldClass, "hover:shadow-none");

const labelClass = "text-[13px] font-medium text-foreground/80";

/**
 * Deja solo dígitos y un punto decimal.
 *
 * Se usa con inputs de texto y no con `type="number"`: ese incrementa el valor
 * con la rueda del ratón cuando tiene el foco, y el usuario cambia cantidades
 * sin darse cuenta al desplazar el formulario.
 */
const onlyNumeric = (raw: string) => {
  const cleaned = raw.replace(/[^\d.]/g, "");
  const parts = cleaned.split(".");

  return parts.length <= 1 ? cleaned : `${parts[0]}.${parts.slice(1).join("")}`;
};

/** Tarjeta de sección: el mismo cristal de los campos, un escalón más tenue. */
const sectionClass = cn(
  "rounded-xl p-4",
  "bg-linear-to-br from-background/70 to-background/40",
  "backdrop-blur-md",
  "border border-slate-400/50 dark:border-slate-600/50",
  "shadow-xs",
);

const SectionTitle = ({
  icon: Icon,
  title,
  hint,
}: {
  icon: typeof Package;
  title: string;
  hint?: string;
}) => (
  <div className="mb-4 flex items-start gap-2.5">
    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
      <Icon className="h-3.5 w-3.5" />
    </span>
    <div className="min-w-0 space-y-0.5">
      <h3 className="text-sm font-semibold leading-none">{title}</h3>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  </div>
);

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB, el mismo tope que valida el backend.
const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

/**
 * Nivel de stock opcional.
 *
 * El vacío se normaliza a `undefined` antes de validar: `z.coerce` lo
 * convertiría en 0, y "sin nivel" no es lo mismo que "nivel cero" — un mínimo
 * en 0 nunca alerta, así que borrarlo y dejarlo en cero no significan igual.
 */
const optionalStockLevel = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.coerce.number().min(0, "Mínimo 0").optional(),
);

const formSchema = z
  .discriminatedUnion("mode", [
    z.object({
      mode: z.literal("create"),
      description: z.string().min(2, "Debe ingresar una descripción."),
      brand_model: z.string().optional(),
      variant_type: z.string().optional(),
      primary_unit_id: z.string().min(1, "Seleccione unidad"),
      warehouse_id: z.string().min(1, "Seleccione un almacén"),
      quantity: z.coerce.number().min(0, "Mínimo 0"),
      minimum_quantity: optionalStockLevel,
      maximum_quantity: optionalStockLevel,
    }),
    z.object({
      mode: z.literal("edit"),
      description: z.string().min(2, "Debe ingresar una descripción."),
      brand_model: z.string().optional(),
      variant_type: z.string().optional(),
      primary_unit_id: z.string().min(1, "Seleccione unidad"),
      warehouse_id: z.string().optional(),
      quantity: z.coerce.number().optional(),
      minimum_quantity: optionalStockLevel,
      maximum_quantity: optionalStockLevel,
    }),
    z.object({
      mode: z.literal("add"),
      quantity: z.coerce.number().gt(0, "Debe ser mayor a 0"),
      description: z.string().optional(),
      brand_model: z.string().optional(),
      variant_type: z.string().optional(),
      primary_unit_id: z.string().optional(),
      warehouse_id: z.string().optional(),
    }),
  ])
  // Un máximo por debajo del mínimo haría que la requisición pida ≤ 0.
  .refine(
    (values) =>
      values.mode === "add" ||
      values.maximum_quantity === undefined ||
      values.minimum_quantity === undefined ||
      values.maximum_quantity >= values.minimum_quantity,
    {
      message: "La cantidad máxima no puede ser menor que la mínima.",
      path: ["maximum_quantity"],
    },
  );

type FormValues = z.infer<typeof formSchema>;

const CreateGeneralArticleForm = ({
  initialData,
  isEditing,
  onlyDescription,
  onClose,
  inDialog,
}: {
  initialData?: Partial<GeneralArticle>;
  isEditing?: boolean;
  onlyDescription?: boolean;
  onClose?: () => void;
  /**
   * El formulario vive en un diálogo de altura acotada: el cuerpo scrollea y
   * las acciones quedan fijas al pie. Suelto en una página no aplica, porque
   * sin altura que repartir el cuerpo colapsaría.
   */
  inDialog?: boolean;
}) => {
  const router = useRouter();
  const [useExisting, setUseExisting] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<GeneralArticle | null>(
    null,
  );
  const [query, setQuery] = useState("");
  // La imagen vive fuera de react-hook-form: el form usa 'values', que se
  // reevalúa en cada render y descartaría el File recién seleccionado.
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const { selectedCompany, selectedStation } = useCompanyStore();
  const { data: locationWarehouses, isLoading: isWarehousesLoading } =
    useGetWarehousesByLocation({
      company: selectedCompany?.slug,
      location_id: selectedStation,
    });
  const generalWarehouses = useMemo(() => {
    const list = locationWarehouses ?? [];
    const onlyGeneral = list.filter(
      (w) => w.type?.toUpperCase() === "GENERAL",
    );
    return onlyGeneral.length > 0 ? onlyGeneral : list;
  }, [locationWarehouses]);
  const defaultWarehouseId =
    (initialData?.warehouse_id ?? initialData?.warehouse?.id)?.toString() ??
    (generalWarehouses.length === 1 ? String(generalWarehouses[0].id) : "");

  const { data: generalArticles } = useGetGeneralArticles();
  const { data: units, isLoading: isUnitsLoading } = useGetUnits(
    selectedCompany?.slug,
  );

  const { createGeneralArticle } = useCreateGeneralArticle();
  const { updateGeneralArticle } = useUpdateGeneralArticle();
  const { addQuantityGeneralArticle } = useAddQuantityGeneralArticle();

  // 1. FORMULARIO CON VALORES POR DEFECTO DINÁMICOS
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    // keepDirtyValues: evita que un re-render (p. ej. al adjuntar imagen o
    // cargar almacenes) borre el almacén o campos ya editados por el usuario.
    resetOptions: { keepDirtyValues: true },
    values: {
      // Usar 'values' en lugar de 'defaultValues' para que reaccione a props
      mode: isEditing ? "edit" : useExisting ? "add" : "create",
      description: isEditing
        ? (initialData?.description ?? "")
        : (selectedArticle?.description ?? ""),
      brand_model: isEditing
        ? (initialData?.brand_model ?? "")
        : (selectedArticle?.brand_model ?? ""),
      variant_type: isEditing
        ? (initialData?.variant_type ?? "")
        : (selectedArticle?.variant_type ?? ""),
      primary_unit_id: isEditing
        ? (initialData?.general_primary_unit?.id?.toString() ?? "")
        : (selectedArticle?.general_primary_unit?.id?.toString() ?? ""),
      quantity: isEditing ? (initialData?.quantity ?? 0) : 0,
      // `undefined` y no 0: son opcionales, y un mínimo en 0 nunca alerta.
      // Con `?? 0` el campo nacía en "0" y no había forma de dejarlo vacío
      // — al borrarlo volvía a aparecer el valor anterior.
      minimum_quantity: isEditing
        ? (initialData?.minimum_quantity ?? undefined)
        : undefined,
      maximum_quantity: isEditing
        ? (initialData?.maximum_quantity ?? undefined)
        : undefined,
      warehouse_id: defaultWarehouseId,
    },
  });

  const currentMode = useWatch({ control: form.control, name: "mode" });
  const watchedUnitId = useWatch({
    control: form.control,
    name: "primary_unit_id",
  });
  const watchedQuantity = useWatch({
    control: form.control,
    name: "quantity",
  });

  // Equivalencias del artículo. Viven fuera de RHF porque son una lista y no
  // un campo: se envían junto al resto del payload al guardar.

  // Equivalencia que se pide al cambiar la unidad base de un artículo ya
  // registrado; tampoco es un campo del formulario.
  const [unitChange, setUnitChange] = useState<BaseUnitChangeValue>(
    EMPTY_BASE_UNIT_CHANGE,
  );
  const originalUnit = initialData?.general_primary_unit;
  const unitChanged =
    !!isEditing &&
    !!watchedUnitId &&
    !!originalUnit &&
    String(watchedUnitId) !== String(originalUnit.id);
  const unitChangeBlocked = unitChanged && !isBaseUnitChangeReady(unitChange);

  // Igual que las conversiones: no es un campo del formulario sino una
  // decisión que acompaña al payload.
  const [dimension, setDimension] = useState<DimensionDraft>(EMPTY_DIMENSION);

  // Artículos de la existencia que se identifican al guardar. Tampoco es un
  // campo del formulario; el error del servidor se borra al tocar el borrador.
  const [individuals, setIndividuals] = useState<IndividualIdentifiersDraft>(
    EMPTY_INDIVIDUALS_DRAFT,
  );
  const [individualsError, setIndividualsError] = useState<string | null>(null);

  const targetArticleId = isEditing
    ? (initialData?.id ?? null)
    : useExisting
      ? (selectedArticle?.id ?? null)
      : null;

  const { data: individualsData, isLoading: individualsLoading } =
    useGetGeneralArticleIndividuals(targetArticleId);
  const individualsSummary = individualsData?.summary;

  // Dimensiones e identificación no se combinan: un artículo medido por
  // dimensiones no se individualiza y uno con artículos individuales no pasa a
  // dimensiones. Cada tarjeta dice por qué no está disponible cuando la otra
  // ya está en uso.
  const hasProfile = !!initialData?.dimension;
  const hasIndividuals = !!individualsSummary?.type;
  const selectedUnit = units?.find(
    (u) => String(u.id) === String(watchedUnitId),
  );

  // Se están escribiendo identificadores: es lo que impide medir por dimensiones.
  const identifying = parseIdentifiers(individuals.text).length > 0;

  // Lo que hace falta para dimensionar: una unidad base habilitada para
  // medidas y piezas enteras que hoy no se identifican una por una. Un
  // artículo ya dimensionado no vuelve a pasar por aquí. Al editar cuenta la
  // existencia guardada: la cantidad del formulario no se envía.
  const quantityNow =
    Number(isEditing ? initialData?.quantity : watchedQuantity) || 0;
  const dimensionBlocked = hasProfile
    ? null
    : hasIndividuals
      ? "Tiene artículos individuales: deles de baja o devuélvalos antes."
      : identifying
        ? "Se están identificando artículos uno por uno: no se mide por dimensiones."
        : !selectedUnit
          ? "Seleccione primero la unidad base."
          : !selectedUnit.is_dimensional
            ? `${selectedUnit.label} no está habilitada para medidas: elija una unidad que sí lo esté o márquela en Ajustes › Unidades.`
            : quantityNow < 1 || !Number.isInteger(quantityNow)
              ? "Indique primero la cantidad de piezas: un número entero, mínimo 1."
              : null;

  const dimensionActive =
    (hasProfile || dimension.enabled) && !dimensionBlocked;

  // Se mide por dimensiones solo si de verdad está activo: con la casilla
  // marcada pero bloqueada (sin cantidad, por ejemplo) no puede impedir
  // identificar, o ninguna de las dos tarjetas se podría usar.
  const individualsBlocked = onlyDescription
    ? "No disponible en esta edición."
    : currentMode === "add" && !selectedArticle
      ? "Seleccione primero el artículo al que va a sumar."
      : currentMode === "add" && selectedArticle?.dimension
        ? "Se mide por dimensiones: no se individualiza."
        : dimensionActive
          ? "Se mide por dimensiones: no se individualiza."
          : (isEditing || currentMode === "add") &&
              individualsSummary &&
              !individualsSummary.individualizable
            ? individualsSummary.blocker
            : null;
  const individualsActive = !individualsBlocked;

  const individualsInvalid =
    individualsActive &&
    individualsDraftError(
      individuals,
      // Al editar el tope lo fija el servidor (lo que queda sin identificar).
      isEditing ? Infinity : Math.floor(watchedQuantity || 0),
    ) !== null;

  const { data: existingConversions } = useGetConversionByGeneralArticle(
    isEditing ? (initialData?.id ?? null) : null,
    selectedCompany?.slug,
  );

  // Al editar se parte de las equivalencias ya guardadas.
  const [conversions, setConversions] = useResettingState<
    ConsumableConversionInput[]
  >(
    () =>
      existingConversions?.map((row) => ({
        unit_id: Number(row.unit.id),
        direction: "base_per_unit" as const,
        value: row.base_per_unit,
      })) ?? [],
    [existingConversions],
  );

  const busy =
    createGeneralArticle?.isPending ||
    addQuantityGeneralArticle?.isPending ||
    updateGeneralArticle?.isPending;

  // Preview del archivo nuevo. El URL se crea y se revoca dentro del mismo
  // efecto: con useMemo, el doble montaje de StrictMode revocaba el blob de
  // la primera pasada y la miniatura quedaba rota.
  const imagePreview = useObjectUrl(imageFile);

  // El archivo recién elegido tiene prioridad sobre la imagen ya guardada.
  const currentImage = imagePreview ?? initialData?.image ?? null;

  const handleImageChange = (file?: File) => {
    if (!file) {
      setImageFile(null);
      setImageError(null);
      if (imageInputRef.current) imageInputRef.current.value = "";
      return;
    }

    // Se limpia el input al rechazar: si no, reelegir el mismo archivo
    // corregido no dispararía onChange.
    const reject = (message: string) => {
      setImageFile(null);
      setImageError(message);
      if (imageInputRef.current) imageInputRef.current.value = "";
    };

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      reject("Formato no válido. Use JPG, PNG o WEBP.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      reject("La imagen no debe superar los 5MB.");
      return;
    }

    setImageError(null);
    setImageFile(file);
  };

  const filteredArticles = useMemo(() => {
    if (!generalArticles) return [];
    return generalArticles.filter((a) =>
      a.description.toLowerCase().includes(query.toLowerCase()),
    );
  }, [generalArticles, query]);

  const onSubmit = async (values: FormValues) => {
    if (!selectedCompany?.slug) return;

    // Solo viaja lo del modo elegido: lo escrito en otro quedó sin efecto.
    const dimensionDraft = { ...dimension, enabled: dimensionActive };
    const identified = individualsActive
      ? individualsPayload(individuals)
      : null;

    try {
      if (values.mode === "add") {
        if (!selectedArticle) return;
        await addQuantityGeneralArticle.mutateAsync({
          id: selectedArticle.id,
          quantity: parseFloat(values.quantity.toFixed(2)),
          individuals: identified ?? undefined,
        });
      } else if (values.mode === "edit") {
        await updateGeneralArticle.mutateAsync({
          id: initialData?.id!,
          image: imageFile,
          articleData: {
            description: values.description?.trim() || "",
            brand_model: values.brand_model?.trim() || "N/A",
            variant_type: values.variant_type?.trim() || "N/A",
            primary_unit_id: values.primary_unit_id || "",
            minimum_quantity:
              values.minimum_quantity !== undefined
                ? parseFloat(values.minimum_quantity.toFixed(2))
                : undefined,
            maximum_quantity:
              values.maximum_quantity !== undefined
                ? parseFloat(values.maximum_quantity.toFixed(2))
                : undefined,
          },
          ...(unitChanged ? baseUnitChangePayload(unitChange) : {}),
          // Con cambio de base el backend reorienta las equivalencias; las
          // que viajan aquí siguen escritas contra la unidad anterior.
          conversions:
            (unitChanged && !unitChange.relabel) || dimensionActive
              ? undefined
              : conversions,
          // Con perfil ya creado solo viajan las escalas de medida:
          // las medidas de la pieza no se pueden cambiar.
          dimension: dimensionPayload(dimensionDraft, hasProfile) ?? undefined,
          individuals: identified ?? undefined,
        });
      } else {
        await createGeneralArticle.mutateAsync({
          company: selectedCompany.slug,
          data: {
            description: values.description?.trim() || "",
            brand_model: values.brand_model?.trim() || "N/A",
            variant_type: values.variant_type?.trim() || "N/A",
            primary_unit_id: values.primary_unit_id!,
            warehouse_id: values.warehouse_id!,
            quantity: parseFloat(values.quantity!.toFixed(2)),
            minimum_quantity:
              values.minimum_quantity !== undefined
                ? parseFloat(values.minimum_quantity.toFixed(2))
                : undefined,
            maximum_quantity:
              values.maximum_quantity !== undefined
                ? parseFloat(values.maximum_quantity.toFixed(2))
                : undefined,
            image: imageFile,
            conversions: dimensionActive ? undefined : conversions,
            dimension: dimensionPayload(dimensionDraft) ?? undefined,
            individuals: identified ?? undefined,
          },
        });
      }
      if (onClose) onClose();
      else {
        form.reset();
        setIndividuals(EMPTY_INDIVIDUALS_DRAFT);
        setDimension(EMPTY_DIMENSION);
        setConversions([]);
        setImageFile(null);
        setImageError(null);
        // El input nativo conserva el archivo aunque se limpie el estado.
        if (imageInputRef.current) imageInputRef.current.value = "";
      }
    } catch (error) {
      console.error("Error:", error);

      const fieldErrors = serverFieldErrors(error);
      if (fieldErrors) {
        applyServerFieldErrors(form.setError, fieldErrors, FIELD_LABELS);

        // Laravel nombra el error `individuals.identifiers`, `individuals.type`…
        const individualsMessage = Object.entries(fieldErrors).find(
          ([field]) => field.split(".")[0] === "individuals",
        )?.[1]?.[0];
        if (individualsMessage) setIndividualsError(individualsMessage);
      }
    }
  };

  return (
    <Form {...form}>
      {/* LA CLAVE: El key hace que el formulario se RESETEE por completo al cambiar de artículo */}
      <form
        key={
          isEditing
            ? `edit-${initialData?.id}`
            : selectedArticle
              ? `add-${selectedArticle.id}`
              : "create"
        }
        className={cn(
          "flex min-h-0 flex-col",
          // En diálogo: tres franjas con el cuerpo desplazable, para
          // que el pie no se vaya con el contenido ni deje pasar los
          // campos por detrás. Suelto en una página, el formulario
          // fluye con el scroll del documento.
          inDialog && "flex-1",
        )}
        onSubmit={(event) =>
          form.handleSubmit(onSubmit, invalidFormHandler(FIELD_LABELS))(event)
        }
      >
        <div
          className={cn("shrink-0 space-y-1", inDialog && "border-b px-6 py-4")}
        >
          <h2 className="text-xl font-semibold tracking-tight">
            {isEditing
              ? "Editar Artículo General"
              : "Registrar Artículo General"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isEditing
              ? "Actualice los datos del artículo. La cantidad se ajusta desde las entradas y salidas."
              : "Registre un artículo de ferretería o consumo general para el inventario."}
          </p>
        </div>

        <div
          className={cn(
            "flex min-h-0 flex-col gap-5",
            inDialog ? "flex-1 overflow-y-auto px-6 py-5" : "py-4",
          )}
        >
          {!isEditing && (
            <div className="rounded-lg border bg-muted/40 p-4 space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useExisting}
                  onChange={(e) => {
                    setUseExisting(e.target.checked);
                    if (!e.target.checked) setSelectedArticle(null);
                    setIndividuals(EMPTY_INDIVIDUALS_DRAFT);
                    setIndividualsError(null);
                  }}
                  className="mt-0.5 h-4 w-4 accent-primary"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium">
                    Sumar stock a un artículo existente
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    En vez de crear uno nuevo, incrementa la cantidad de uno ya
                    registrado.
                  </span>
                </span>
              </label>

              {useExisting && (
                <Select
                  onValueChange={(val) => {
                    const art = generalArticles?.find(
                      (a) => a.id.toString() === val,
                    );
                    if (art) {
                      setSelectedArticle(art);
                      setIndividuals(EMPTY_INDIVIDUALS_DRAFT);
                      setIndividualsError(null);
                    }
                  }}
                >
                  <SelectTrigger className={cn(selectTriggerClass, "w-full")}>
                    <SelectValue placeholder="Seleccione artículo..." />
                  </SelectTrigger>
                  <SelectContent>
                    <div className="p-2">
                      <Input
                        placeholder="Buscar..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                      {filteredArticles.map((a) => (
                        <SelectItem key={a.id} value={a.id.toString()}>
                          {a.description}
                        </SelectItem>
                      ))}
                    </div>
                  </SelectContent>
                </Select>
              )}
            </div>
          )}

          {/* 3/5 y 2/5: con dos tercios, identificación sobraba ancho y
                    existencia apretaba sus dos columnas de campos. Sin
                    items-start: las dos tarjetas se alinean a la misma altura. */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            <section className={cn(sectionClass, "lg:col-span-3")}>
              <SectionTitle
                icon={Tag}
                title="Identificación"
                hint="Cómo se reconoce el artículo en el inventario."
              />
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel className={labelClass}>
                        Descripción
                        <RequiredIndicator
                          show={currentMode !== "add"}
                          invalid={!!fieldState.error}
                        />
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          disabled={currentMode === "add"}
                          placeholder="Ej: Lámina de aluminio, Tornillo hexagonal 1/4..."
                          rows={2}
                          className={cn(fieldClass, "h-auto resize-none py-2")}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="brand_model"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={labelClass}>
                          Marca / Modelo
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="Ej: ROYAL"
                            className={fieldClass}
                            disabled={currentMode === "add"}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="variant_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={labelClass}>
                          Presentación
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="Ej: Caja de 50, 3/4 pulgada"
                            className={fieldClass}
                            disabled={currentMode === "add"}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                {currentMode !== "add" && (
                  <FormItem className="sm:col-span-2">
                    <FormLabel className={labelClass}>Imagen</FormLabel>
                    {/* Input nativo oculto: en una celda estrecha el control
                                por defecto desborda con el nombre del archivo. */}
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/jpeg, image/png, image/webp"
                      onChange={(e) => handleImageChange(e.target.files?.[0])}
                      className="hidden"
                    />
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => imageInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          imageInputRef.current?.click();
                        }
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingImage(true);
                      }}
                      onDragLeave={() => setIsDraggingImage(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingImage(false);
                        handleImageChange(e.dataTransfer.files?.[0]);
                      }}
                      className={cn(
                        fieldClass,
                        "flex w-full cursor-pointer items-center gap-2 px-3",
                        "focus-visible:outline-hidden focus-visible:border-blue-400/60",
                        isDraggingImage && "border-primary bg-primary/5",
                        imageError && "border-destructive",
                      )}
                    >
                      {currentImage ? (
                        // Miniatura de 24px que suele ser un blob: local
                        // del archivo recién elegido; next/image no puede
                        // optimizar blobs, así que aquí <img> es lo correcto.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={currentImage}
                          alt="Imagen del artículo"
                          className="h-6 w-6 shrink-0 rounded-sm object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                      <span
                        className={cn(
                          "truncate",
                          imageFile
                            ? "text-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {imageFile
                          ? imageFile.name
                          : currentImage
                            ? "Cambiar imagen"
                            : "Subir imagen"}
                      </span>

                      {/* Quitar solo aplica al archivo nuevo: la imagen ya
                                    guardada se reemplaza, no se borra desde aquí. */}
                      {imageFile && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleImageChange(undefined);
                          }}
                          className="ml-auto shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                          aria-label="Quitar imagen"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <FormDescription className="text-xs">
                      Opcional. Máx. 5MB.
                    </FormDescription>
                    {/* Mismo estilo que FormMessage, que aquí no aplica:
                                el archivo no es un campo de react-hook-form. */}
                    {imageError && (
                      <p className="text-sm font-medium text-destructive">
                        {imageError}
                      </p>
                    )}
                  </FormItem>
                )}
              </div>
            </section>

            <section className={cn(sectionClass, "lg:col-span-2")}>
              <SectionTitle
                icon={Package}
                title="Existencia"
                hint="Cuánto hay y en qué se cuenta."
              />
              {!isEditing &&
                currentMode === "create" &&
                generalWarehouses.length > 1 && (
                  <FormField
                    control={form.control}
                    name="warehouse_id"
                    render={({ field, fieldState }) => (
                      <FormItem>
                        <FormLabel className={labelClass}>
                          Almacén <RequiredIndicator />
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger
                              className={cn(
                                fieldClass,
                                fieldState.error && invalidFieldClass,
                              )}
                            >
                              <SelectValue placeholder="Seleccione almacén..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {generalWarehouses.map((w) => (
                              <SelectItem key={w.id} value={String(w.id)}>
                                {w.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              {!isEditing &&
                currentMode === "create" &&
                !isWarehousesLoading &&
                generalWarehouses.length === 0 && (
                  <p className="text-xs text-destructive">
                    Esta sede no tiene almacenes registrados para guardar el
                    artículo.
                  </p>
                )}
              {/* 2fr para la unidad y 1fr para la cantidad: el select muestra
                    nombres largos (CUARTOS DE GALON) y el número no. */}
              <div className="grid grid-cols-[1fr_1.6fr] gap-3 items-start">
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel className={labelClass}>
                        {currentMode === "add" ? "Sumar cantidad" : "Cantidad"}
                        <RequiredIndicator
                          show={currentMode !== "edit"}
                          invalid={!!fieldState.error}
                        />
                      </FormLabel>
                      <FormControl>
                        <NumericInput
                          {...field}
                          value={field.value}
                          onValueChange={field.onChange}
                          className={numericFieldClass}
                          disabled={isEditing && onlyDescription}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="primary_unit_id"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel className={labelClass}>
                        Unidad base
                        <RequiredIndicator
                          show={currentMode !== "add"}
                          invalid={!!fieldState.error}
                        />
                      </FormLabel>
                      {currentMode === "add" ? (
                        /* Al sumar stock la unidad no se elige: es la
                                       del artículo. Se muestra como texto porque
                                       un Select sólo sabe pintar la etiqueta si
                                       encuentra su opción cargada, y aquí quedaba
                                       en "Seleccione" sobre un artículo que sí
                                       tiene unidad. */
                        <div
                          className={cn(
                            selectTriggerClass,
                            "flex items-center px-3 text-muted-foreground",
                          )}
                        >
                          {selectedArticle?.general_primary_unit?.label ?? "—"}
                        </div>
                      ) : (
                        <Select
                          onValueChange={field.onChange}
                          value={field.value || undefined}
                          disabled={!!isEditing && !!initialData?.dimension}
                        >
                          <FormControl>
                            <SelectTrigger className={selectTriggerClass}>
                              <SelectValue
                                placeholder={
                                  isUnitsLoading ? "Cargando..." : "Seleccione"
                                }
                              />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {units?.map((u) => (
                              <SelectItem key={u.id} value={u.id.toString()}>
                                {u.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      {/* La confusión que costó rehacer un artículo: la base
                                    cuenta unidades, no las mide. */}
                      <FormDescription className="text-xs">
                        {currentMode === "add"
                          ? "Unidad en la que se cuenta este artículo."
                          : isEditing && initialData?.dimension
                            ? "Se mide por dimensiones: su unidad base no se puede cambiar."
                            : "En qué se cuenta: UNIDADES, LÁMINA, CAJA…"}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {unitChanged && originalUnit && (
                <BaseUnitChangeNotice
                  className="mt-4"
                  oldLabel={originalUnit.label}
                  newLabel={
                    units?.find((u) => String(u.id) === String(watchedUnitId))
                      ?.label ?? "la unidad nueva"
                  }
                  registeredOldPerNew={
                    existingConversions?.find(
                      (row) => String(row.unit.id) === String(watchedUnitId),
                    )?.base_per_unit
                  }
                  value={unitChange}
                  onChange={setUnitChange}
                  disabled={busy}
                />
              )}

              {currentMode !== "add" && (
                <div className="mt-4 grid grid-cols-2 gap-3 items-start border-t border-slate-400/30 pt-4 dark:border-slate-600/30">
                  <FormField
                    control={form.control}
                    name="minimum_quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={labelClass}>
                          Cantidad mínima
                        </FormLabel>
                        <FormControl>
                          <NumericInput
                            {...field}
                            value={field.value}
                            onValueChange={field.onChange}
                            className={numericFieldClass}
                          />
                        </FormControl>
                        <FormDescription className="text-xs">
                          Opcional. Al bajar de este nivel se alerta el stock.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="maximum_quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={labelClass}>
                          Cantidad máxima
                        </FormLabel>
                        <FormControl>
                          <NumericInput
                            {...field}
                            value={field.value}
                            onValueChange={field.onChange}
                            className={numericFieldClass}
                          />
                        </FormControl>
                        <FormDescription className="text-xs">
                          Opcional. Nivel de stock a reponer, no un tope de
                          existencia.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
            </section>
          </div>

          {/* 40/60: los artículos individuales a la izquierda; a la derecha,
                apiladas, equivalencias y medición. Con medidas no hay
                equivalencias (la cantidad son piezas y se despacha en trazos),
                así que esa tarjeta desaparece al activarlas. Al sumar stock a
                un artículo existente solo se muestran los individuales. */}
          <div
            className={cn(
              "grid grid-cols-1 gap-4",
              currentMode !== "add" && "lg:grid-cols-10",
            )}
          >
            {/* Sin items-start: la tarjeta toma la altura de la columna de
                  al lado y su contenido se centra en lo que sobra. */}
            <section
              className={cn(
                sectionClass,
                "flex flex-col",
                currentMode !== "add" && "lg:col-span-4",
              )}
            >
              <SectionTitle
                icon={ScanBarcode}
                title="Identificar artículos"
                hint={
                  isEditing
                    ? "Identifique, uno por uno, los que aún no lo están."
                    : "Identifique, uno por uno, los que entran."
                }
              />
              <div className="flex flex-1 flex-col justify-center">
                {individualsBlocked ? (
                  <p className="text-center text-xs text-muted-foreground">
                    {individualsBlocked}
                  </p>
                ) : (
                  <FormIndividualsSection
                    editing={!!isEditing}
                    loading={individualsLoading}
                    summary={individualsSummary}
                    types={individualsData?.types}
                    quantity={watchedQuantity || 0}
                    draft={individuals}
                    onChange={(next) => {
                      setIndividuals(next);
                      setIndividualsError(null);
                    }}
                    serverError={individualsError}
                    disabled={busy}
                    fieldClassName={fieldClass}
                  />
                )}
              </div>
            </section>

            {currentMode !== "add" && (
              <div className="flex min-w-0 flex-col gap-4 lg:col-span-6">
                {!dimensionActive && (
                  <section className={sectionClass}>
                    <SectionTitle
                      icon={Scale}
                      title="Equivalencias de unidad"
                      hint="Opcional. Cuántas unidades base hay en otra presentación: 1 CAJA = 50 UNIDADES."
                    />
                    <ConsumableConversionsField
                      units={units ?? []}
                      baseUnitId={
                        watchedUnitId ? Number(watchedUnitId) : undefined
                      }
                      value={conversions}
                      onChange={setConversions}
                      disabled={busy || (unitChanged && !unitChange.relabel)}
                    />
                  </section>
                )}

                <section className={sectionClass}>
                  <SectionTitle
                    icon={Ruler}
                    title="Medición por dimensiones"
                    hint="Opcional. Para material que se corta a la medida y se despacha en trazos."
                  />
                  {dimensionBlocked ? (
                    <p className="text-xs text-muted-foreground">
                      {dimensionBlocked}
                    </p>
                  ) : (
                    <DimensionFields
                      value={dimension}
                      onChange={setDimension}
                      quantity={watchedQuantity}
                      existingProfile={initialData?.dimension}
                      disabled={busy}
                    />
                  )}
                </section>
              </div>
            )}
          </div>
        </div>

        {/* Fuera del contenedor con scroll: opaco y siempre visible. */}
        <div
          className={cn(
            "shrink-0 flex justify-end gap-3 border-t bg-background",
            inDialog ? "px-6 py-4" : "pt-4",
          )}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={() => (onClose ? onClose() : router.back())}
            disabled={busy}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={
              busy ||
              unitChangeBlocked ||
              individualsInvalid ||
              (currentMode === "add" && !selectedArticle)
            }
            className="min-w-35"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isEditing ? (
              "Guardar cambios"
            ) : useExisting ? (
              "Sumar stock"
            ) : (
              "Crear artículo"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default CreateGeneralArticleForm;
