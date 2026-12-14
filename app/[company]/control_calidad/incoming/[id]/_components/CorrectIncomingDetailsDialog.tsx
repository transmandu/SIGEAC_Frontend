"use client";

import {
  useCorrectIncomingData,
  useCorrectIncomingQuantity,
  type QuantityDifference,
} from "@/actions/mantenimiento/almacen/inventario/articulos/actions";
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
  numericFieldClass,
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
import { cn } from "@/lib/utils";
import { zodResolver } from "@/lib/zod-resolver";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  FilePenLine,
  Layers,
  MessageSquare,
  PackageMinus,
  PackageSearch,
  Scale,
  Split,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const schema = z.object({
  description: z.string().trim().max(255),
  quantity: z.string().trim().min(1, "Indique la cantidad contada."),
  difference: z.string(),
  lot_number: z.string().trim().max(255),
  manufacturer_id: z.string(),
  condition_id: z.string(),
  expiration_date: z.string(),
  reason: z
    .string()
    .trim()
    .min(5, "Explique el motivo (mínimo 5 caracteres).")
    .max(1000),
});

type Values = z.infer<typeof schema>;

const FIELD_LABELS = {
  description: "Descripción",
  quantity: "Cantidad",
  difference: "Lo que sobra",
  split: "Lo que sobra",
  lot_number: "Lote",
  manufacturer_id: "Fabricante",
  condition_id: "Condición",
  expiration_date: "Vencimiento",
  reason: "Motivo",
};

// Igual que el servidor: sin espacios de más y en mayúsculas.
const sameName = (a: string, b: string) =>
  a.replace(/\s+/g, " ").trim().toUpperCase() ===
  b.replace(/\s+/g, " ").trim().toUpperCase();

/** Acepta coma o punto decimal y nada más. */
const cleanQuantity = (raw: string) => {
  const cleaned = raw.replace(",", ".").replace(/[^\d.]/g, "");
  const parts = cleaned.split(".");

  return parts.length <= 1 ? cleaned : `${parts[0]}.${parts.slice(1).join("")}`;
};

const round = (value: number) => Number(value.toFixed(6));

/**
 * Descripción y cantidad del artículo desde la inspección.
 *
 * La descripción es del jefe de calidad y la cantidad también del inspector, así
 * que cada parte aparece solo para quien puede cambiarla. En una compra del
 * sistema la cantidad es lo pagado: no puede subir y, si baja, hay que decir qué
 * pasó con lo que sobra. Sin compra es una corrección más.
 */
export function CorrectIncomingDetailsDialog({
  article,
  open,
  onOpenChange,
  canEditDescription,
  canEditQuantity,
}: {
  article: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEditDescription: boolean;
  canEditQuantity: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={FilePenLine}
        tone="amber"
        title="Corregir detalles"
        description="Quedará registrado en el historial junto con el motivo."
        className="sm:max-w-xl"
      >
        {open && (
          <CorrectIncomingDetailsForm
            article={article}
            canEditDescription={canEditDescription}
            canEditQuantity={canEditQuantity}
            onClose={() => onOpenChange(false)}
          />
        )}
      </FormDialogContent>
    </Dialog>
  );
}

function ChoiceCard({
  icon: Icon,
  title,
  description,
  checked,
  disabled,
  onSelect,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors",
        "focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-hidden",
        checked
          ? "border-primary bg-primary/5"
          : "border-border hover:border-primary/40",
      )}
    >
      <span
        className={cn(
          "mt-0.5 rounded-lg p-1.5",
          checked
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-foreground">
          {title}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {description}
        </span>
      </span>
    </button>
  );
}

function CorrectIncomingDetailsForm({
  article,
  canEditDescription,
  canEditQuantity,
  onClose,
}: {
  article: any;
  canEditDescription: boolean;
  canEditQuantity: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { selectedCompany } = useCompanyStore();
  const { data: manufacturers = [], isLoading: loadingManufacturers } =
    useGetManufacturers(selectedCompany?.slug);
  const { data: conditions = [], isLoading: loadingConditions } =
    useGetConditions(selectedCompany?.slug);
  const { correctIncomingQuantity } = useCorrectIncomingQuantity();
  const { correctIncomingData } = useCorrectIncomingData();

  // Se fijan al abrir: si la ficha se refresca mientras se escribe, lo que se
  // compara sigue siendo lo que el usuario tenía delante.
  const [current] = useState(() => Number(article?.consumable?.quantity ?? 0));
  const [initialDescription] = useState<string>(
    () => article?.batch?.name ?? "",
  );
  // Si la descripción ya quedó guardada y la cantidad falla, un segundo intento
  // no la vuelve a enviar: el servidor la rechazaría por no ser un cambio.
  const descriptionSaved = useRef(false);
  const [fromPurchase] = useState(
    () => !!(article?.purchase_order_id || article?.article_purchase_order_id),
  );

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      description: initialDescription,
      quantity: String(current),
      // Una compra obliga a elegir; un registro manual solo baja por defecto.
      difference: fromPurchase ? "" : "NONE",
      lot_number: "",
      manufacturer_id: "",
      condition_id: "",
      expiration_date: "",
      reason: "",
    },
  });

  const busy =
    correctIncomingQuantity.isPending || correctIncomingData.isPending;

  const quantityValue = useWatch({ control: form.control, name: "quantity" });
  const difference = useWatch({ control: form.control, name: "difference" });

  const next = Number(cleanQuantity(quantityValue ?? ""));
  const valid = Number.isFinite(next) && next > 0;
  const decreasing = canEditQuantity && valid && next < current;
  const increasing = canEditQuantity && valid && next > current;
  const remaining = decreasing ? round(current - next) : 0;
  const blockedIncrease = increasing && fromPurchase;

  const onSubmit = async (values: Values) => {
    if (
      canEditDescription &&
      initialDescription.trim() &&
      !values.description.trim()
    ) {
      form.setError("description", { message: "Indique la descripción." });
      return;
    }

    const descriptionChanged =
      canEditDescription && !sameName(values.description, initialDescription);
    const quantityChanged = canEditQuantity && valid && next !== current;

    if (canEditQuantity && !valid) {
      form.setError("quantity", { message: "La cantidad debe ser mayor a 0." });
      return;
    }

    if (!descriptionChanged && !quantityChanged) {
      toast.info("No hay cambios que guardar.", {
        description: "Modifique al menos un dato para registrar la corrección.",
      });
      return;
    }

    if (quantityChanged && blockedIncrease) {
      form.setError("quantity", {
        message: "No puede superar lo registrado en una compra del sistema.",
      });
      return;
    }

    let kind: QuantityDifference | null = null;
    const split: Record<string, string | number> = {};

    if (quantityChanged && decreasing) {
      if (
        values.difference === "MISSING" ||
        values.difference === "DIFFERENT"
      ) {
        kind = values.difference;
      } else if (fromPurchase) {
        form.setError("difference", {
          message: "Indique qué pasó con lo que sobra.",
        });
        return;
      }

      if (kind === "DIFFERENT") {
        const lot = values.lot_number.trim().toUpperCase();
        const currentLot = String(article?.consumable?.lot_number ?? "")
          .trim()
          .toUpperCase();
        const currentExpiration = String(
          article?.consumable?.expiration_date ?? "",
        ).slice(0, 10);

        if (lot) split.lot_number = lot;
        if (values.manufacturer_id) {
          split.manufacturer_id = Number(values.manufacturer_id);
        }
        if (values.condition_id) {
          split.condition_id = Number(values.condition_id);
        }
        if (values.expiration_date) {
          split.expiration_date = values.expiration_date;
        }

        const differs =
          (lot && lot !== currentLot) ||
          (values.manufacturer_id &&
            values.manufacturer_id !==
              String(article?.manufacturer?.id ?? "")) ||
          (values.condition_id &&
            values.condition_id !== String(article?.condition?.id ?? "")) ||
          (values.expiration_date &&
            values.expiration_date !== currentExpiration);

        if (!differs) {
          form.setError("difference", {
            message:
              "Indique en qué se diferencia: lote, fabricante, condición o vencimiento.",
          });
          return;
        }
      }
    }

    const reason = values.reason.trim();

    try {
      // La descripción va primero: si lo que sobra se separa en otro artículo,
      // este nace ya con la descripción corregida.
      if (descriptionChanged && !descriptionSaved.current) {
        const result = await correctIncomingData.mutateAsync({
          id: article.id,
          reason,
          description: values.description,
        });
        descriptionSaved.current = true;

        // Con la descripción corregida quedó unido a otra llegada de su compra:
        // esta ficha ya no es la que se inspecciona.
        if (result.merged_into && selectedCompany?.slug) {
          onClose();
          if (quantityChanged) {
            toast.info("La cantidad no se aplicó", {
              description:
                "El artículo se unió a otro: corrija la cantidad en el que quedó.",
            });
          }
          router.replace(
            `/${selectedCompany.slug}/control_calidad/incoming/${result.merged_into}`,
          );
          return;
        }
      }

      if (quantityChanged) {
        await correctIncomingQuantity.mutateAsync({
          id: article.id,
          quantity: next,
          reason,
          difference: kind,
          ...(kind === "DIFFERENT" ? { split } : {}),
        });
      }

      onClose();
    } catch (error) {
      const errors = serverFieldErrors(error);
      if (errors) {
        applyServerFieldErrors(form.setError, errors, FIELD_LABELS);
      }
    }
  };

  const options: {
    value: string;
    icon: LucideIcon;
    title: string;
    description: string;
  }[] = fromPurchase
    ? [
        {
          value: "MISSING",
          icon: PackageMinus,
          title: "No llegó",
          description:
            "Lo que falta sigue pendiente con el proveedor: vuelve a tránsito y se avisa a compras.",
        },
        {
          value: "DIFFERENT",
          icon: Split,
          title: "Llegó, pero es distinto",
          description:
            "Es otro lote, fabricante, condición o vencimiento. Se separa en un artículo aparte que sigue pendiente de inspección.",
        },
      ]
    : [
        {
          value: "NONE",
          icon: PackageMinus,
          title: "Solo corregir la cantidad",
          description:
            "Este artículo no viene de una compra del sistema: la cantidad baja y queda registrada.",
        },
        {
          value: "DIFFERENT",
          icon: Split,
          title: "El resto es distinto",
          description:
            "Es otro lote, fabricante, condición o vencimiento. Se separa en un artículo aparte que sigue pendiente de inspección.",
        },
      ];

  return (
    <Form {...form}>
      <ArticleFormShell
        busy={busy}
        canSave={!blockedIncrease}
        isEditing
        submitLabel="Guardar cambios"
        submitIcon={<FilePenLine />}
        onCancel={onClose}
        onSubmit={(e) => {
          e.stopPropagation();
          form.handleSubmit(onSubmit, invalidFormHandler(FIELD_LABELS))(e);
        }}
      >
        {canEditDescription && (
          <PanelSection icon={Layers} title="Descripción">
            <FormField
              control={form.control}
              name="description"
              render={({ field, fieldState }) => (
                <FormItem>
                  <PanelFieldLabel>
                    Descripción del artículo
                    {initialDescription && (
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
                    Se aplica a este artículo y a las llegadas de la misma
                    compra que ya se unieron a él. Los demás artículos conservan
                    su descripción.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
          </PanelSection>
        )}

        {canEditQuantity && (
          <PanelSection
            icon={Scale}
            title="Cantidad"
            hint={`Registrada: ${current}.`}
          >
            <FormField
              control={form.control}
              name="quantity"
              render={({ field, fieldState }) => (
                <FormItem>
                  <PanelFieldLabel>
                    Cantidad contada
                    <RequiredIndicator invalid={!!fieldState.error} />
                  </PanelFieldLabel>
                  <FormControl>
                    <Input
                      inputMode="decimal"
                      autoComplete="off"
                      disabled={busy}
                      className={numericFieldClass}
                      {...field}
                      onChange={(e) =>
                        field.onChange(cleanQuantity(e.target.value))
                      }
                    />
                  </FormControl>
                  {blockedIncrease ? (
                    <p className="text-[13px] text-destructive">
                      Este artículo viene de una compra del sistema y lo pagado
                      no se modifica desde aquí. Si llegó más, avise a compras
                      para que lo regularicen.
                    </p>
                  ) : increasing ? (
                    <p className={hintClass}>
                      Sube de {current} a {next}.
                    </p>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
          </PanelSection>
        )}

        {decreasing && (
          <PanelSection
            icon={PackageSearch}
            title={`¿Qué pasó con las ${remaining} restantes?`}
            hint={`Este artículo queda con ${next}.`}
          >
            <FormField
              control={form.control}
              name="difference"
              render={({ field }) => (
                <FormItem>
                  <div
                    role="radiogroup"
                    aria-label="Qué pasó con lo que sobra"
                    className="grid gap-2"
                  >
                    {options.map((option) => (
                      <ChoiceCard
                        key={option.value}
                        icon={option.icon}
                        title={option.title}
                        description={option.description}
                        checked={field.value === option.value}
                        disabled={busy}
                        onSelect={() => field.onChange(option.value)}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {difference === "DIFFERENT" && (
              <div className="mt-4 space-y-3 rounded-xl border border-dashed p-3">
                <p className={hintClass}>
                  Indique solo lo que cambia en las {remaining} restantes: el
                  resto lo toma de este artículo. Al menos un dato debe ser
                  distinto.
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                            placeholder={
                              article?.consumable?.lot_number
                                ? `Ahora: ${article.consumable.lot_number}`
                                : undefined
                            }
                            className={`${fieldClass} font-mono uppercase`}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="expiration_date"
                    render={({ field }) => (
                      <FormItem>
                        <PanelFieldLabel>Vencimiento</PanelFieldLabel>
                        <FormControl>
                          <Input
                            type="date"
                            disabled={busy}
                            className={fieldClass}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="manufacturer_id"
                    render={({ field }) => (
                      <FormItem>
                        <PanelFieldLabel>Fabricante</PanelFieldLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={busy}
                        >
                          <FormControl>
                            <SelectTrigger className={selectTriggerClass}>
                              <SelectValue
                                placeholder={
                                  article?.manufacturer?.name
                                    ? `Ahora: ${article.manufacturer.name}`
                                    : "Seleccione el fabricante"
                                }
                              />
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
                    render={({ field }) => (
                      <FormItem>
                        <PanelFieldLabel>Condición</PanelFieldLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={busy}
                        >
                          <FormControl>
                            <SelectTrigger className={selectTriggerClass}>
                              <SelectValue
                                placeholder={
                                  article?.condition?.name
                                    ? `Ahora: ${article.condition.name}`
                                    : "Seleccione la condición"
                                }
                              />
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
                <p className={hintClass}>
                  Los documentos de este artículo no pasan al nuevo: se declaran
                  aparte, porque amparan otro lote y otro fabricante.
                </p>
              </div>
            )}
          </PanelSection>
        )}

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
                    placeholder="Ej.: se contó la caja y hay 1 unidad, no 2."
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
