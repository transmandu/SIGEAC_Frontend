"use client";
import {
  isUnitaryCategory,
  UNITARY_UNIT_LABEL,
} from "@/lib/purchases/requisition-measure";
import { locationName } from "@/lib/locations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useFieldArray, useFormState, useWatch } from "react-hook-form";
import { FormField } from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { AnimatePresence, motion } from "motion/react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { quoteInputClass, quoteTriggerClass } from "./quote-field";
import { QuoteAltPmaPopover } from "./QuoteAltPmaPopover";
import { QuotePartNumberSelector } from "./QuotePartNumberSelector";
import { QuoteProposalPmaControls } from "./QuoteProposalPmaControls";
import { AmountInput } from "@/components/misc/AmountInput";
import {
  Ban,
  ArrowRight,
  Clock,
  Info,
  Plus,
  Repeat,
  Trash2,
} from "lucide-react";
import type { Batch, Condition, Unit, Vendor } from "@/types";
import {
  LEAD_TIME_UNITS,
  articleNeedsJustification,
} from "@/components/forms/mantenimiento/compras/CreateQuoteForm";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import { SearchableSelect } from "@/components/misc/SearchableSelect";
import { VendorCombobox } from "@/components/forms/general/compras/_components/VendorCombobox";
import { UnitCombobox } from "@/components/forms/general/compras/_components/UnitCombobox";
import { ConditionCombobox } from "@/components/forms/general/compras/_components/ConditionCombobox";

interface LocationOption {
  id: number;
  address: string;
  name?: string | null;
  cod_iata?: string | null;
}

interface QuoteBatchArticlesSectionProps {
  form: UseFormReturn<any>;
  units?: Unit[];
  vendors?: Vendor[];
  locations?: LocationOption[];
  conditions?: Condition[];
  batches?: Batch[];
  onRemoveProposal?: (draftLineId: number) => void;
}

// ── Width scale shared across the operation rows ───────────────────────────
// Fractional columns keep the row within its parent's width instead of overflowing it.
const GRID_COLS = "grid-cols-2 sm:grid-cols-[2.2fr_1fr_1.3fr_1.5fr_1.3fr]"; // P/N · Cantidad · Proveedor · Lead time · Precio unitario
const W_COMPACT = "w-full"; // Cantidad / Unidad
const W_WIDE = "w-full"; // Lead time / Referencia / Precio unitario / Ubicación

const LABEL_CLS = "select-none text-xs leading-none text-muted-foreground";

function normalizeQuantity(value: string, fallback: string): string {
  if (value === "") return fallback;
  const num = Number(value);
  if (Number.isNaN(num)) return fallback;
  return num.toFixed(2);
}

/**
 * Unidad de un artículo único (componente, parte, herramienta): solo lectura,
 * para que quien cotiza piense en unidades sin poder elegir una que no existe.
 *
 * Es un botón y no un input: un input, aunque sea `readOnly`, se enfoca con
 * anillo azul y cursor de texto, y parece editable. El tooltip es controlado:
 * en el táctil no hay "apuntar", así que se abre al tocar y se queda hasta que
 * se toca en otro sitio.
 */
function UnitaryUnitField() {
  const [open, setOpen] = useState(false);

  return (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={`Unidad: ${UNITARY_UNIT_LABEL}`}
            onClick={() => setOpen(true)}
            className={cn(
              quoteInputClass,
              "flex cursor-not-allowed items-center justify-between gap-1 bg-muted/40 text-left opacity-60",
              "hover:border-slate-400/60 hover:shadow-xs dark:hover:border-slate-600/60",
              "focus-visible:ring-0 focus-visible:outline-hidden",
            )}
          >
            <span className="truncate">{UNITARY_UNIT_LABEL}</span>
            <Info aria-hidden className="size-3.5 shrink-0" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          Este artículo se cotiza por unidades.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function QuoteBatchArticlesSection({
  form,
  units,
  vendors,
  locations,
  conditions,
  batches = [],
  onRemoveProposal,
}: QuoteBatchArticlesSectionProps) {
  const { control } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: "articles",
  });
  const articles = useWatch({ control, name: "articles" });
  const { isSubmitted } = useFormState({ control });

  const invalidCls = (empty: boolean) =>
    isSubmitted && empty && "border-destructive/60 ring-1 ring-destructive/30";

  const addProposal = (replaces?: {
    reqId: number;
    partNumber?: string | null;
    batchId?: string;
    batch?: { name: string; category: string };
    quantity?: string;
    locationId?: string;
    vendorId?: string;
  }) => {
    append({
      is_proposal: true,
      replaces_article_requisition_id: replaces?.reqId ?? null,
      replaces_label: replaces?.partNumber ?? null,
      proposal_reason: "",
      batch_id: replaces?.batchId ?? "",
      batch:
        replaces?.batchId && replaces?.batch
          ? replaces.batch
          : { name: "", category: "" },
      part_number: "",
      alt_part_number: [],
      original_alt_part_number: [],
      pma_part_number: [],
      original_pma_part_number: [],
      quoted_part_number: "",
      quoted_is_pma: false,
      is_pma: false,
      oem_part_number: replaces?.partNumber ?? "",
      quantity: replaces?.quantity ?? "1",
      unit: undefined,
      unit_price: "",
      vendor_id: replaces?.vendorId ?? form.getValues("vendor_id") ?? undefined,
      location_id:
        replaces?.locationId ?? form.getValues("location_id") ?? undefined,
      condition_id: undefined,
      reference: "",
      lead_time_value: "",
      lead_time_unit: "día",
      not_quoted: false,
      quote_justification: "",
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground select-none">
          Artículos
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => addProposal()}
            className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground max-sm:h-10"
          >
            <Plus className="size-3.5" />
            Agregar adicional
          </Button>
          <span className="text-xs text-muted-foreground tabular-nums select-none">
            {fields.length} {fields.length === 1 ? "ítem" : "ítems"}
          </span>
        </div>
      </div>

      <ScrollArea
        className={cn("w-full", fields.length > 1 && "h-80 max-sm:h-auto")}
      >
        <div className="space-y-2">
          {fields.map((field, index) => {
            const article = articles?.[index] ?? (field as any);
            const batchCategory = article.batch?.category;
            const isProposal = !!article.is_proposal;
            const isSubstitute =
              isProposal && !!article.replaces_article_requisition_id;
            const isNotQuoted = !isProposal && !!article.not_quoted;
            const hasSubstitute =
              !isProposal &&
              !!article.article_requisition_order_id &&
              (articles ?? []).some(
                (other: any) =>
                  other?.is_proposal &&
                  Number(other.replaces_article_requisition_id) ===
                    Number(article.article_requisition_order_id),
              );
            const needsJustification =
              !isProposal &&
              !hasSubstitute &&
              articleNeedsJustification(article);

            const quantityChanged =
              article.original_quantity !== undefined &&
              Number(article.quantity) !== Number(article.original_quantity);

            const leadTimeLabel = article.lead_time_value
              ? `${article.lead_time_value} ${
                  LEAD_TIME_UNITS.find(
                    (u) => u.value === (article.lead_time_unit ?? "día"),
                  )?.label ?? ""
                }`
              : null;

            return (
              <div
                key={field.id}
                className="rounded-lg border border-border/60 bg-background/60 overflow-hidden"
              >
                {/* DISABLED OVERLAY (covers header + body only, not the justification field) */}
                <div className="relative">
                  <AnimatePresence>
                    {isNotQuoted && (
                      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden">
                        <motion.span
                          initial={{ opacity: 0, scale: 2.6, rotate: -12 }}
                          animate={{ opacity: 1, scale: 1, rotate: -12 }}
                          exit={{
                            opacity: 0,
                            scale: 1.4,
                            transition: { duration: 0.1 },
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 700,
                            damping: 18,
                            mass: 0.6,
                          }}
                          className="select-none whitespace-nowrap rounded border-2 border-red-500/50 px-4 py-1 text-xl font-extrabold text-red-500/50"
                        >
                          No cotizado
                        </motion.span>
                      </div>
                    )}
                  </AnimatePresence>

                  <div>
                    {/* HEADER */}
                    <div className="flex items-center justify-between gap-2 border-b border-border/50 bg-muted/30 px-3 py-1.5">
                      <div
                        className={cn(
                          "flex items-center gap-2 min-w-0",
                          isNotQuoted && "opacity-50",
                        )}
                      >
                        <span className="truncate text-sm font-medium text-foreground select-none">
                          {article.batch?.name ||
                            (isProposal
                              ? isSubstitute
                                ? "Artículo sustituto"
                                : "Artículo adicional"
                              : "Artículo")}
                        </span>

                        {batchCategory && (
                          <Badge
                            variant="secondary"
                            className="h-5 px-1.5 text-xs font-medium text-muted-foreground select-none"
                          >
                            {batchCategory}
                          </Badge>
                        )}

                        {isProposal && (
                          <Badge
                            variant="outline"
                            className={cn(
                              "h-5 px-1.5 text-xs font-medium select-none",
                              isSubstitute
                                ? "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:border-sky-400/35 dark:bg-sky-400/12 dark:text-sky-300"
                                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300",
                            )}
                          >
                            {isSubstitute
                              ? article.replaces_label
                                ? `Sustituto de ${article.replaces_label}`
                                : "Sustituto"
                              : "Adicional"}
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 z-20 shrink-0">
                        {!isProposal && isNotQuoted && !hasSubstitute && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  aria-label="Agregar sustituto"
                                  onClick={() =>
                                    addProposal({
                                      reqId: Number(
                                        article.article_requisition_order_id,
                                      ),
                                      partNumber: article.part_number,
                                      batchId: article.batch_id,
                                      batch: article.batch,
                                      quantity: article.quantity,
                                      locationId: article.location_id,
                                      vendorId: article.vendor_id,
                                    })
                                  }
                                  className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-sky-500/10 hover:text-sky-600 max-sm:p-2.5"
                                >
                                  <Repeat className="size-3.5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>Agregar sustituto</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}

                        {isProposal ? (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  aria-label={
                                    isSubstitute
                                      ? "Quitar artículo sustituto"
                                      : "Quitar artículo adicional"
                                  }
                                  onClick={() => {
                                    if (article.draft_line_id) {
                                      onRemoveProposal?.(
                                        Number(article.draft_line_id),
                                      );
                                    }
                                    remove(index);
                                  }}
                                  className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive max-sm:p-2.5"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                {isSubstitute
                                  ? "Quitar artículo sustituto"
                                  : "Quitar artículo adicional"}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        ) : (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  aria-label={
                                    isNotQuoted
                                      ? "Incluir en la cotización"
                                      : "No cotizar este artículo"
                                  }
                                  aria-pressed={isNotQuoted}
                                  onClick={() =>
                                    form.setValue(
                                      `articles.${index}.not_quoted`,
                                      !isNotQuoted,
                                    )
                                  }
                                  className={cn(
                                    "rounded-md p-1 transition-colors max-sm:p-2.5",
                                    isNotQuoted
                                      ? "bg-red-500/15 text-red-600"
                                      : "text-muted-foreground hover:bg-muted/60 hover:text-red-500",
                                  )}
                                >
                                  <Ban className="size-3.5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                {isNotQuoted
                                  ? "Incluir en la cotización"
                                  : "No cotizar este artículo"}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </div>
                    </div>

                    {isProposal && (
                      <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_1.8fr] gap-3 border-b border-border/40 bg-sky-500/3 px-3 py-2">
                        <div className="space-y-0.5 min-w-0">
                          <span className={LABEL_CLS}>
                            {isSubstitute
                              ? "Descripción sustituta"
                              : "Descripción adicional"}
                            <RequiredIndicator />
                          </span>
                          <SearchableSelect
                            value={article.batch_id?.toString() ?? ""}
                            onChange={(val) => {
                              const picked = batches.find(
                                (b) => b.id.toString() === val,
                              );
                              form.setValue(`articles.${index}.batch_id`, val);
                              if (picked) {
                                form.setValue(`articles.${index}.batch`, {
                                  name: picked.name,
                                  category: picked.category ?? "",
                                });
                                if (isUnitaryCategory(picked.category)) {
                                  form.setValue(
                                    `articles.${index}.unit`,
                                    undefined,
                                  );
                                }
                              }
                            }}
                            options={batches.map((b) => ({
                              value: b.id.toString(),
                              label: b.name,
                              description: b.category,
                            }))}
                            placeholder="Seleccione una descripción..."
                            searchPlaceholder="Buscar descripción..."
                            invalid={isSubmitted && !article.batch_id}
                            triggerClassName={quoteTriggerClass}
                          />
                        </div>

                        <div className="space-y-0.5 min-w-0">
                          <span className={LABEL_CLS}>
                            {isSubstitute
                              ? "Motivo de sustitución"
                              : "Motivo de adición"}
                            <RequiredIndicator />
                          </span>
                          <FormField
                            control={control}
                            name={`articles.${index}.proposal_reason`}
                            render={({ field }) => (
                              <Input
                                {...field}
                                maxLength={500}
                                placeholder={
                                  isSubstitute
                                    ? "Explique por qué se sustituye este artículo..."
                                    : "Explique por qué se agrega este artículo..."
                                }
                                className={cn(
                                  quoteInputClass,
                                  invalidCls(!article.proposal_reason?.trim()),
                                )}
                              />
                            )}
                          />
                        </div>

                        <div className="sm:col-span-2 pt-0.5">
                          <QuoteProposalPmaControls
                            form={form}
                            control={control}
                            index={index}
                            isPma={Boolean(article.is_pma)}
                            labelClassName={LABEL_CLS}
                          />
                        </div>
                      </div>
                    )}

                    {/* Franja «Cotizar como» (solo cuando la solicitud trae alternos o PMAs) */}
                    {!isProposal && !isNotQuoted && (
                      <QuotePartNumberSelector
                        form={form}
                        index={index}
                        partNumber={article.part_number}
                        altPartNumber={article.alt_part_number}
                        pmaPartNumber={article.pma_part_number}
                        quotedPartNumber={article.quoted_part_number}
                        quotedIsPma={Boolean(article.quoted_is_pma)}
                        articleIsPma={Boolean(article.is_pma)}
                      />
                    )}

                    {/* BODY */}
                    <div
                      className={cn(
                        "relative px-3 py-2.5 sm:pr-24",
                        isNotQuoted && "opacity-40",
                      )}
                    >
                      {/* ── TOTAL (fijo a la derecha, centrado verticalmente respecto al body) ── */}
                      <div className="absolute right-3 top-1/2 flex -translate-y-1/2 flex-col items-end gap-0.5 max-sm:static max-sm:mb-2.5 max-sm:translate-y-0 max-sm:flex-row max-sm:items-baseline max-sm:justify-between">
                        <span className={LABEL_CLS}>Total</span>
                        <span className="font-semibold tabular-nums leading-none">
                          $
                          {(
                            (Number(article.quantity) || 0) *
                            (Number(article.unit_price) || 0)
                          ).toFixed(2)}
                        </span>
                      </div>

                      <div className={cn("grid gap-x-3 gap-y-2.5", GRID_COLS)}>
                        {/* Fila 1: P/N · Cantidad · Proveedor · Lead time · Precio unitario */}
                        <div className="space-y-0.5 max-sm:order-1 max-sm:col-span-2">
                          <span className={LABEL_CLS}>
                            Número de parte
                            <RequiredIndicator />
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "w-10 shrink-0 rounded-md border py-0.5 text-center text-xs font-medium select-none",
                                article.quoted_is_pma ||
                                  (isProposal && article.is_pma)
                                  ? "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:border-blue-400/35 dark:bg-blue-400/12 dark:text-blue-300"
                                  : "border-primary/20 bg-primary/10 text-primary",
                              )}
                            >
                              {article.quoted_is_pma ||
                              (isProposal && article.is_pma)
                                ? "PMA"
                                : "P/N"}
                            </span>
                            {isProposal ? (
                              <FormField
                                control={control}
                                name={`articles.${index}.part_number`}
                                render={({ field }) => (
                                  <Input
                                    {...field}
                                    disabled={isNotQuoted}
                                    placeholder={
                                      isSubstitute
                                        ? "P/N sustituto"
                                        : "P/N adicional"
                                    }
                                    className={cn(
                                      quoteInputClass,
                                      "min-w-0 flex-1 font-medium uppercase text-foreground",
                                      invalidCls(
                                        !isNotQuoted &&
                                          !article.part_number?.trim(),
                                      ),
                                    )}
                                  />
                                )}
                              />
                            ) : (
                              <Input
                                readOnly
                                disabled={isNotQuoted}
                                value={
                                  article.quoted_part_number ||
                                  article.part_number ||
                                  ""
                                }
                                className={cn(
                                  quoteInputClass,
                                  "min-w-0 flex-1 bg-none bg-muted/40 font-medium text-foreground",
                                )}
                              />
                            )}
                          </div>
                        </div>

                        <div className="space-y-0.5 max-sm:order-3">
                          <span className={LABEL_CLS}>
                            Cantidad
                            <RequiredIndicator />
                          </span>
                          <FormField
                            control={control}
                            name={`articles.${index}.quantity`}
                            render={({ field }) => (
                              <Input
                                {...field}
                                type="text"
                                disabled={isNotQuoted}
                                className={cn(
                                  W_COMPACT,
                                  quoteInputClass,
                                  "text-center",
                                  quantityChanged &&
                                    "border-amber-500/60 bg-none bg-amber-50/70 dark:bg-amber-900/20",
                                  invalidCls(!isNotQuoted && !article.quantity),
                                )}
                                onChange={(e) => {
                                  let value = e.target.value;
                                  value = value.replace(/[^0-9.,]/g, "");
                                  value = value.replace(",", ".");
                                  // Entidades únicas: la cantidad cuenta artículos enteros.
                                  if (isUnitaryCategory(batchCategory)) {
                                    value = value.split(".")[0];
                                  }
                                  const parts = value.split(".");
                                  if (parts.length > 2) {
                                    value =
                                      parts[0] + "." + parts.slice(1).join("");
                                  }
                                  if (value.includes(".")) {
                                    const [int, dec] = value.split(".");
                                    value = `${int}.${dec.slice(0, 2)}`;
                                  }
                                  field.onChange(value);
                                }}
                                onBlur={(e) => {
                                  field.onChange(
                                    normalizeQuantity(
                                      e.target.value,
                                      article.original_quantity ?? "",
                                    ),
                                  );
                                  field.onBlur();
                                }}
                              />
                            )}
                          />
                          {quantityChanged && (
                            <div className="flex items-center justify-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                              <span className="tabular-nums line-through opacity-70">
                                {article.original_quantity}
                              </span>
                              <ArrowRight className="size-2.5" />
                              <span className="tabular-nums font-medium">
                                {article.quantity}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="space-y-0.5 max-sm:order-5 max-sm:col-span-2 min-w-0">
                          <span className={LABEL_CLS}>
                            Proveedor
                            <RequiredIndicator />
                          </span>
                          <VendorCombobox
                            value={article.vendor_id?.toString() ?? ""}
                            onChange={(val) =>
                              form.setValue(`articles.${index}.vendor_id`, val)
                            }
                            vendors={vendors}
                            disabled={isNotQuoted}
                            invalid={invalidCls(
                              !isNotQuoted && !article.vendor_id,
                            )}
                            triggerClassName={quoteTriggerClass}
                            placeholder="Sin proveedor"
                          />
                        </div>

                        <div className="space-y-0.5 max-sm:order-9">
                          <span className={LABEL_CLS}>Lead time</span>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                type="button"
                                variant="outline"
                                disabled={isNotQuoted}
                                className={cn(
                                  W_WIDE,
                                  quoteTriggerClass,
                                  "justify-start gap-1.5",
                                  !leadTimeLabel && "text-muted-foreground",
                                )}
                              >
                                <Clock className="size-3 opacity-60 shrink-0" />
                                <span className="truncate">
                                  {leadTimeLabel ?? "Sin definir"}
                                </span>
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-56 p-3" align="start">
                              <div className="space-y-2">
                                <span className="text-xs font-medium text-muted-foreground select-none">
                                  Tiempo de entrega
                                </span>
                                <div className="flex items-center gap-2">
                                  <FormField
                                    control={control}
                                    name={`articles.${index}.lead_time_value`}
                                    render={({ field }) => (
                                      <Input
                                        {...field}
                                        type="text"
                                        placeholder="0"
                                        disabled={isNotQuoted}
                                        className={cn(
                                          quoteInputClass,
                                          "w-16 text-center",
                                        )}
                                        onChange={(e) => {
                                          const value = e.target.value.replace(
                                            /[^0-9]/g,
                                            "",
                                          );
                                          field.onChange(value);
                                        }}
                                      />
                                    )}
                                  />
                                  <Select
                                    value={article.lead_time_unit ?? "día"}
                                    onValueChange={(val: string) =>
                                      form.setValue(
                                        `articles.${index}.lead_time_unit`,
                                        val,
                                      )
                                    }
                                    disabled={isNotQuoted}
                                  >
                                    <SelectTrigger
                                      className={cn(
                                        quoteTriggerClass,
                                        "flex-1",
                                      )}
                                    >
                                      {
                                        LEAD_TIME_UNITS.find(
                                          (u) =>
                                            u.value ===
                                            (article.lead_time_unit ?? "día"),
                                        )?.label
                                      }
                                    </SelectTrigger>
                                    <SelectContent>
                                      {LEAD_TIME_UNITS.map((unit) => (
                                        <SelectItem
                                          key={unit.value}
                                          value={unit.value}
                                        >
                                          {unit.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </PopoverContent>
                          </Popover>
                        </div>

                        <div className="space-y-0.5 max-sm:order-10 max-sm:col-span-2">
                          <span className={LABEL_CLS}>
                            Precio unitario
                            <RequiredIndicator />
                          </span>
                          <FormField
                            control={control}
                            name={`articles.${index}.unit_price`}
                            render={({ field }) => (
                              <AmountInput
                                value={field.value}
                                onChange={field.onChange}
                                ref={field.ref}
                                disabled={isNotQuoted}
                                className={cn(
                                  W_WIDE,
                                  quoteInputClass,
                                  invalidCls(
                                    !isNotQuoted &&
                                      !(Number(article.unit_price) > 0),
                                  ),
                                )}
                              />
                            )}
                          />
                        </div>

                        {/* Fila 2: ALT / PMA · Unidad · Condición · Referencia · Ubicación */}
                        <div className="space-y-0.5 max-sm:order-2 max-sm:col-span-2 min-w-0">
                          <QuoteAltPmaPopover
                            form={form}
                            control={control}
                            index={index}
                            altPartNumber={article.alt_part_number}
                            pmaPartNumber={article.pma_part_number}
                            quotedPartNumber={article.quoted_part_number}
                            quotedIsPma={Boolean(article.quoted_is_pma)}
                            articleIsPma={Boolean(article.is_pma)}
                            isProposal={isProposal}
                            disabled={isNotQuoted}
                            labelClassName={LABEL_CLS}
                          />
                        </div>

                        <div className="space-y-0.5 max-sm:order-4 min-w-0">
                          <span className={LABEL_CLS}>
                            Unidad
                            {!isUnitaryCategory(batchCategory) && (
                              <RequiredIndicator />
                            )}
                          </span>
                          {isUnitaryCategory(batchCategory) ? (
                            <UnitaryUnitField />
                          ) : (
                            <UnitCombobox
                              value={article.unit?.toString() ?? ""}
                              onChange={(val) =>
                                form.setValue(`articles.${index}.unit`, val)
                              }
                              units={units}
                              disabled={isNotQuoted}
                              invalid={invalidCls(
                                !isNotQuoted && !article.unit,
                              )}
                              triggerClassName={quoteTriggerClass}
                              placeholder="Sin unidad"
                            />
                          )}
                        </div>

                        <div className="space-y-0.5 max-sm:order-6 min-w-0">
                          <span className={LABEL_CLS}>
                            Condición
                            <RequiredIndicator />
                          </span>
                          <ConditionCombobox
                            value={article.condition_id?.toString() ?? ""}
                            onChange={(val) =>
                              form.setValue(
                                `articles.${index}.condition_id`,
                                val,
                              )
                            }
                            conditions={conditions}
                            disabled={isNotQuoted}
                            invalid={invalidCls(
                              !isNotQuoted && !article.condition_id,
                            )}
                            triggerClassName={quoteTriggerClass}
                            placeholder="Sin condición"
                          />
                        </div>

                        <div className="space-y-0.5 max-sm:order-8">
                          <span className={LABEL_CLS}>Referencia</span>
                          <FormField
                            control={control}
                            name={`articles.${index}.reference`}
                            render={({ field }) => (
                              <Input
                                {...field}
                                placeholder="N/A"
                                disabled={isNotQuoted}
                                className={quoteInputClass}
                              />
                            )}
                          />
                        </div>

                        <div className="space-y-0.5 max-sm:order-7">
                          <span className={LABEL_CLS}>
                            Destino
                            <RequiredIndicator />
                          </span>
                          <Select
                            value={article.location_id?.toString() ?? ""}
                            onValueChange={(val: string) =>
                              form.setValue(
                                `articles.${index}.location_id`,
                                val,
                              )
                            }
                            disabled={isNotQuoted}
                          >
                            <SelectTrigger
                              className={cn(
                                W_WIDE,
                                quoteTriggerClass,
                                !article.location_id && "text-muted-foreground",
                                invalidCls(
                                  !isNotQuoted && !article.location_id,
                                ),
                              )}
                            >
                              <span className="truncate">
                                {article.location_id
                                  ? locations?.find(
                                      (l) =>
                                        l.id.toString() === article.location_id,
                                    )?.address
                                  : "Sin ubicación"}
                              </span>
                            </SelectTrigger>
                            <SelectContent>
                              {locations?.map((location) => (
                                <SelectItem
                                  key={location.id}
                                  value={location.id.toString()}
                                >
                                  {locationName(location)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* JUSTIFICACIÓN (solo si hay cambio de cantidad/unidad o exclusión sin sustituto) — siempre editable */}
                {isNotQuoted && hasSubstitute && (
                  <div className="border-t border-border/50 bg-sky-500/4 px-3 py-1.5 text-xs text-muted-foreground">
                    Sustituido: el motivo se registra en el artículo sustituto.
                  </div>
                )}

                {needsJustification && (
                  <div className="border-t border-border/50 bg-amber-50/40 px-3 py-2 dark:bg-amber-900/10">
                    <span className="select-none text-xs leading-none text-amber-700 dark:text-amber-400">
                      Justificación{" "}
                      {isNotQuoted ? "de exclusión" : "del cambio"}
                    </span>
                    <FormField
                      control={control}
                      name={`articles.${index}.quote_justification`}
                      render={({ field }) => (
                        <Textarea
                          {...field}
                          placeholder="Explique el motivo del cambio o la exclusión..."
                          className="mt-1 min-h-12.5 resize-none border-amber-500/40 bg-background/70 text-[13px] max-sm:text-base"
                        />
                      )}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
