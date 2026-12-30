"use client";
import { isUnitaryCategory } from "@/lib/purchases/requisition-measure";
import {
  useCreateQuote,
  useIssueQuoteDraft,
  useOpenQuoteDraft,
  useSaveQuoteDraft,
} from "@/actions/mantenimiento/compras/cotizaciones/actions";
import { DialogButton } from "@/components/misc/DialogButton";
import { Form } from "@/components/ui/form";
import { useGetVendors } from "@/hooks/general/proveedores/useGetVendors";
import { useGetLocationsByCompany } from "@/hooks/sistema/useGetLocationsByCompany";
import { useGetBatchesByLocation } from "@/hooks/mantenimiento/almacen/renglones/useGetBatchesByLocation";
import { useGetUnits } from "@/hooks/general/unidades/useGetPrimaryUnits";
import { useGetConditions } from "@/hooks/general/condiciones/useGetConditions";
import { useCompanyStore } from "@/stores/CompanyStore";
import { zodResolver } from "@/lib/zod-resolver";
import { Info, PackageSearch, Save, Send } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { hasQuoteDraftContent } from "@/lib/purchases/quote-draft";
import { partNumberListsEqual, toAltPartNumbers } from "@/lib/utils";
import type { Quote, QuoteableRequisition } from "@/types/purchase/quote";
import type {
  ArticleQuoteOrder,
  GeneralArticleQuoteOrder,
  SaveQuoteDraftArticleData,
  SaveQuoteDraftGeneralArticleData,
} from "@/types/purchase/quote";
import { QuoteMetaSection } from "./_components/QuoteMetaSection";
import { QuoteBatchArticlesSection } from "./_components/QuoteBatchArticlesSection";
import { QuoteGeneralArticlesSection } from "./_components/QuoteGeneralArticlesSection";
import {
  IssueQuoteDraftDialog,
  type IssueDraftSummaryLine,
} from "./_components/IssueQuoteDraftDialog";
import FormActions from "@/components/forms/mantenimiento/compras/_components/FormActions";
import DiscardDraftButton from "@/components/forms/mantenimiento/compras/_components/DiscardDraftButton";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { toZonedWallClock, zonedWallClockToUtcIso } from "@/lib/date";

export const LEAD_TIME_UNITS = [
  { value: "día", label: "Día(s)" },
  { value: "semana", label: "Semana(s)" },
  { value: "mes", label: "Mes(es)" },
  { value: "año", label: "Año(s)" },
] as const;

const FormSchema = z
  .object({
    justification: z.string(),
    articles: z.array(
      z.object({
        article_requisition_order_id: z.number().optional(),
        draft_line_id: z.number().optional(),
        is_proposal: z.boolean().optional(),
        replaces_article_requisition_id: z.number().nullable().optional(),
        replaces_label: z.string().nullable().optional(),
        proposal_reason: z.string().optional(),
        batch_id: z.string().optional(),
        part_number: z.string(),
        alt_part_number: z.array(z.string()).optional(),
        original_alt_part_number: z.array(z.string()).optional(),
        pma_part_number: z.array(z.string()).optional(),
        original_pma_part_number: z.array(z.string()).optional(),
        quoted_part_number: z.string().optional(),
        quoted_is_pma: z.boolean().optional(),
        is_pma: z.boolean().optional(),
        oem_part_number: z.string().optional(),
        quantity: z.string().regex(/^\d+(\.\d{0,2})?$/),
        original_quantity: z.string().optional(),
        unit: z.string().optional(),
        original_unit: z.string().optional(),
        // El vacío es válido en el campo: representa "sin respuesta
        // todavía". Que una línea cotizada exija precio > 0 lo impone
        // el superRefine de abajo, y la emisión lo revalida en el backend.
        unit_price: z.string().regex(/^(\d+(\.\d{0,2})?)?$/, "Precio inválido"),
        vendor_id: z.string().optional(),
        location_id: z.string().optional(),
        condition_id: z.string().optional(),
        reference: z.string().optional(),
        lead_time_value: z.string().optional(),
        lead_time_unit: z.string().optional(),
        not_quoted: z.boolean().optional(),
        quote_justification: z.string().optional(),
        batch: z.object({
          name: z.string(),
          category: z.string(),
        }),
      }),
    ),
    general_articles: z.array(
      z.object({
        general_article_requisition_order_id: z.number().optional(),
        draft_line_id: z.number().optional(),
        is_proposal: z.boolean().optional(),
        replaces_article_requisition_id: z.number().nullable().optional(),
        replaces_label: z.string().nullable().optional(),
        proposal_reason: z.string().optional(),
        description: z.string(),
        variant_type: z.string().nullable().optional(),
        brand_model: z.string().optional(),
        original_brand_model: z.string().optional(),
        quantity: z.string().regex(/^\d+(\.\d{0,2})?$/),
        original_quantity: z.string().optional(),
        unit: z.string().optional(),
        original_unit: z.string().optional(),
        // El vacío es válido en el campo: representa "sin respuesta
        // todavía". Que una línea cotizada exija precio > 0 lo impone
        // el superRefine de abajo, y la emisión lo revalida en el backend.
        unit_price: z.string().regex(/^(\d+(\.\d{0,2})?)?$/, "Precio inválido"),
        location_id: z.string().optional(),
        reference: z.string().optional(),
        lead_time_value: z.string().optional(),
        lead_time_unit: z.string().optional(),
        not_quoted: z.boolean().optional(),
        quote_justification: z.string().optional(),
      }),
    ),
    vendor_id: z.string().optional(),
    location_id: z.string({ message: "Debe ingresar una ubicacion destino." }),
    quote_date: z.date({ message: "Debe ingresar una fecha de cotizacion." }),
    observation: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.vendor_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debe seleccionar un proveedor.",
        path: ["vendor_id"],
      });
    }

    data.articles.forEach((article, index) => {
      if (article.not_quoted) return;

      if (article.is_proposal) {
        if (!article.batch_id) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "El renglón propuesto es obligatorio.",
            path: ["articles", index, "batch_id"],
          });
        }
        if (!article.proposal_reason?.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "El motivo de la propuesta es obligatorio.",
            path: ["articles", index, "proposal_reason"],
          });
        }
      }

      const requiredFields: { key: keyof typeof article; message: string }[] = [
        { key: "quantity", message: "La cantidad es obligatoria." },
        // Componente, parte y herramienta son entidades únicas: no llevan unidad.
        ...(isUnitaryCategory(article.batch?.category)
          ? []
          : [{ key: "unit" as const, message: "La unidad es obligatoria." }]),
        { key: "part_number", message: "El número de parte es obligatorio." },
        { key: "vendor_id", message: "El proveedor es obligatorio." },
        { key: "condition_id", message: "La condición es obligatoria." },
        { key: "location_id", message: "El destino es obligatorio." },
      ];

      requiredFields.forEach(({ key, message }) => {
        if (!article[key]) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message,
            path: ["articles", index, key],
          });
        }
      });

      if (
        isUnitaryCategory(article.batch?.category) &&
        !Number.isInteger(Number(article.quantity))
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La cantidad debe ser un número entero.",
          path: ["articles", index, "quantity"],
        });
      }

      if (!(Number(article.unit_price) > 0)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "El precio unitario debe ser mayor a 0 para artículos cotizados.",
          path: ["articles", index, "unit_price"],
        });
      }
    });

    data.general_articles.forEach((article, index) => {
      if (article.not_quoted) return;

      if (article.is_proposal) {
        if (!article.description?.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "La descripción propuesta es obligatoria.",
            path: ["general_articles", index, "description"],
          });
        }
        if (!article.proposal_reason?.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "El motivo de la propuesta es obligatorio.",
            path: ["general_articles", index, "proposal_reason"],
          });
        }
      }

      const requiredFields: { key: keyof typeof article; message: string }[] = [
        { key: "brand_model", message: "La marca/modelo es obligatoria." },
        { key: "quantity", message: "La cantidad es obligatoria." },
        { key: "unit", message: "La unidad es obligatoria." },
        { key: "location_id", message: "El destino es obligatorio." },
      ];

      requiredFields.forEach(({ key, message }) => {
        if (!article[key]) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message,
            path: ["general_articles", index, key],
          });
        }
      });

      if (!(Number(article.unit_price) > 0)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El precio debe ser mayor a 0 para artículos cotizados.",
          path: ["general_articles", index, "unit_price"],
        });
      }
    });
  });

type FormSchemaType = z.infer<typeof FormSchema>;
export type QuoteArticleFormValues = FormSchemaType["articles"][number];
export type QuoteGeneralArticleFormValues =
  FormSchemaType["general_articles"][number];

/** An article needs a justification when it's excluded, quoted under a different P/N (ALT/PMA), or its quantity/unit was changed from the requisition's original. */
export function articleNeedsJustification(
  article: QuoteArticleFormValues | QuoteGeneralArticleFormValues,
): boolean {
  if (article.not_quoted) return true;
  if (
    "quoted_part_number" in article &&
    !article.is_proposal &&
    !!article.quoted_part_number?.trim()
  )
    return true;
  if (
    article.original_quantity !== undefined &&
    Number(article.quantity) !== Number(article.original_quantity)
  )
    return true;
  if (
    article.original_unit !== undefined &&
    (article.unit ?? "") !== (article.original_unit ?? "")
  )
    return true;
  return false;
}

export function CreateQuoteForm({
  onClose,
  req,
  draft,
  onDiscard,
  isDiscarding,
  initialData: _initialData,
}: {
  onClose: () => void;
  req: QuoteableRequisition;
  /** Con borrador abierto en un diálogo: abre la confirmación de descartarlo. */
  onDiscard?: () => void;
  isDiscarding?: boolean;
  /**
   * Borrador en curso sobre esta requisición. Con borrador, el formulario
   * guarda avance sin exigir precios completos y emite aparte; sin él, crea la
   * cotización completa de una sola vez (comportamiento original).
   */
  draft?: Quote | null;
  initialData?: unknown;
}) {
  const timeZone = useCompanyTimezone();
  const { selectedCompany, selectedStation } = useCompanyStore();
  const { data: units } = useGetUnits(selectedCompany?.slug);
  const { data: conditions } = useGetConditions();
  const { data: batches } = useGetBatchesByLocation(
    selectedCompany?.slug,
    selectedStation,
  );
  const deletedArticleProposalIdsRef = useRef<number[]>([]);
  const deletedGeneralProposalIdsRef = useRef<number[]>([]);
  const latestDraftRef = useRef<Quote | null>(draft ?? null);
  useEffect(() => {
    if (draft) latestDraftRef.current = draft;
  }, [draft]);
  const { createQuote } = useCreateQuote();
  const { openQuoteDraft } = useOpenQuoteDraft();
  const { saveQuoteDraft } = useSaveQuoteDraft();
  const { issueQuoteDraft } = useIssueQuoteDraft();

  // El borrador puede llegar ya abierto por props, o abrirse desde este mismo
  // formulario en el primer guardado; el id de props manda cuando existe, así
  // que solo se guarda en estado el que abre este formulario.
  const [openedDraftId, setOpenedDraftId] = useState<number | null>(null);
  const draftId = draft?.id ?? openedDraftId;
  const [issueDialogOpen, setIssueDialogOpen] = useState(false);

  const { data: vendors, isLoading: isVendorsLoading } = useGetVendors(
    selectedCompany?.slug,
  );

  const { data: locations } = useGetLocationsByCompany(selectedCompany?.slug);

  /**
   * Lo ya capturado en el borrador, indexado por el artículo de requisición que
   * cotiza. Sin esto, reabrir un borrador mostraría el formulario vacío y el
   * siguiente guardado sobreescribiría los precios ya cargados.
   */
  const savedByArticle = useMemo(() => {
    const map = new Map<number, ArticleQuoteOrder>();
    for (const line of draft?.article_quote_order ?? []) {
      const key =
        line.article_requisition_order_id ?? line.article_requisition_order?.id;
      if (key) map.set(Number(key), line);
    }
    return map;
  }, [draft]);

  const savedByGeneralArticle = useMemo(() => {
    const map = new Map<number, GeneralArticleQuoteOrder>();
    for (const line of draft?.general_article_quote_order ?? []) {
      const key =
        line.general_article_requisition_order_id ??
        line.general_article_requisition_order?.id;
      if (key) map.set(Number(key), line);
    }
    return map;
  }, [draft]);

  /** "0" guardado significa "sin precio todavía", y se muestra vacío. */
  const asAmount = (value: string | number | null | undefined): string =>
    value === null || value === undefined || Number(value) === 0
      ? ""
      : String(Number(value));

  const splitLeadTime = (lead?: string | null) => {
    const [value = "", unit = "día"] = (lead ?? "").split(" ");
    return { value, unit };
  };

  const transformedArticles = (req.batch ?? []).flatMap((batch: any) => {
    const batchArticles = Array.isArray(batch?.batch_articles)
      ? batch.batch_articles
      : batch?.batch_articles
        ? [batch.batch_articles]
        : [];
    return batchArticles.map((article: any) => {
      const saved = article.id
        ? savedByArticle.get(Number(article.id))
        : undefined;
      const lead = splitLeadTime(saved?.lead_time);

      const savedAlts = toAltPartNumbers(saved?.deferred_alt_part_number);
      const reqAlts = toAltPartNumbers(article.article_alt_part_number);
      const savedPmas = toAltPartNumbers(saved?.deferred_pma_part_number);
      const reqPmas = toAltPartNumbers(article.article_pma_part_number);

      return {
        article_requisition_order_id: article.id as number | undefined,
        batch_id: batch.id ? String(batch.id) : undefined,
        part_number: article.article_part_number,
        alt_part_number: savedAlts.length > 0 ? savedAlts : reqAlts,
        original_alt_part_number: reqAlts,
        pma_part_number: savedPmas.length > 0 ? savedPmas : reqPmas,
        original_pma_part_number: reqPmas,
        quoted_part_number: saved?.quoted_part_number ?? "",
        quoted_is_pma: Boolean(
          saved?.quoted_part_number
            ? saved.quoted_is_pma
            : saved?.quoted_is_pma || article.is_pma || false,
        ),
        is_pma: Boolean(article.is_pma ?? false),
        oem_part_number: article.oem_part_number ?? "",
        quantity:
          saved && Number(saved.quantity) > 0
            ? String(Number(saved.quantity))
            : article.quantity,
        original_quantity: article.quantity,
        // Sin unidad en componente/parte/herramienta, aunque la solicitud o la
        // cotización guardada (datos viejos) la traigan.
        unit: isUnitaryCategory(batch.category)
          ? undefined
          : saved?.unit?.id
            ? String(saved.unit.id)
            : article.unit
              ? article.unit.id.toString()
              : undefined,
        original_unit:
          isUnitaryCategory(batch.category) || !article.unit
            ? undefined
            : article.unit.id.toString(),
        // Vacío y no "0": un precio sin responder todavía no es un precio de
        // cero. Confundirlos es lo que lleva a emitir una cotización con huecos
        // creyendo que está completa.
        unit_price: asAmount(saved?.unit_price),
        vendor_id: saved?.vendor?.id ? String(saved.vendor.id) : undefined,
        location_id: saved?.location?.id
          ? String(saved.location.id)
          : undefined,
        condition_id: saved?.condition?.id
          ? String(saved.condition.id)
          : undefined,
        reference: saved?.reference ?? "",
        lead_time_value: lead.value,
        lead_time_unit: lead.unit,
        not_quoted: !!saved?.is_not_quoted,
        quote_justification: saved?.justification ?? "",
        batch: {
          name: batch.name,
          category: batch.category ?? "",
        },
      };
    });
  });

  const savedArticleProposals = (draft?.article_quote_order ?? [])
    .filter((line) => !line.article_requisition_order_id && line.proposal)
    .map((line) => {
      const proposal = line.proposal!;
      const lead = splitLeadTime(line.lead_time);
      const batch = proposal.proposed_batch;

      return {
        draft_line_id: line.id,
        is_proposal: true,
        replaces_article_requisition_id:
          proposal.replaces_article_requisition_id ?? null,
        replaces_label: proposal.replaces_article_requisition_id
          ? (transformedArticles.find(
              (a) =>
                a.article_requisition_order_id ===
                proposal.replaces_article_requisition_id,
            )?.part_number ?? null)
          : null,
        proposal_reason: proposal.reason ?? "",
        batch_id: proposal.proposed_batch_id
          ? String(proposal.proposed_batch_id)
          : "",
        part_number: proposal.proposed_part_number ?? "",
        alt_part_number: toAltPartNumbers(proposal.proposed_alt_part_number),
        original_alt_part_number: [],
        pma_part_number: toAltPartNumbers(proposal.proposed_pma_part_number),
        original_pma_part_number: [],
        quoted_part_number: "",
        quoted_is_pma: Boolean(proposal.is_pma ?? false),
        is_pma: Boolean(proposal.is_pma ?? false),
        oem_part_number: proposal.oem_part_number ?? "",
        quantity:
          Number(line.quantity) > 0 ? String(Number(line.quantity)) : "1",
        original_quantity: undefined,
        unit: isUnitaryCategory(batch?.category)
          ? undefined
          : line.unit?.id
            ? String(line.unit.id)
            : undefined,
        original_unit: undefined,
        unit_price: asAmount(line.unit_price),
        vendor_id: line.vendor?.id ? String(line.vendor.id) : undefined,
        location_id: line.location?.id ? String(line.location.id) : undefined,
        condition_id: line.condition?.id
          ? String(line.condition.id)
          : undefined,
        reference: line.reference ?? "",
        lead_time_value: lead.value,
        lead_time_unit: lead.unit,
        not_quoted: false,
        quote_justification: "",
        batch: {
          name: batch?.name ?? "Artículo propuesto",
          category: batch?.category ?? "",
        },
      };
    });

  const allTransformedArticles = [
    ...transformedArticles,
    ...savedArticleProposals,
  ];

  const transformedGeneralArticles = (req.general_articles ?? []).map(
    (article: any) => {
      const saved = article.id
        ? savedByGeneralArticle.get(Number(article.id))
        : undefined;
      const lead = splitLeadTime(saved?.lead_time);

      return {
        general_article_requisition_order_id: article.id as number | undefined,
        description: article.description,
        variant_type: article.variant_type ?? "",
        brand_model: saved?.brand_model ?? "",
        original_brand_model: "",
        quantity:
          saved && Number(saved.quantity) > 0
            ? String(Number(saved.quantity))
            : article.quantity,
        original_quantity: article.quantity,
        unit: saved?.unit?.id
          ? String(saved.unit.id)
          : article.unit
            ? article.unit.id.toString()
            : undefined,
        original_unit: article.unit ? article.unit.id.toString() : undefined,
        unit_price: asAmount(saved?.unit_price),
        location_id: saved?.location?.id
          ? String(saved.location.id)
          : undefined,
        reference: saved?.reference ?? "",
        lead_time_value: lead.value,
        lead_time_unit: lead.unit,
        not_quoted: !!saved?.is_not_quoted,
        quote_justification: saved?.justification ?? "",
      };
    },
  );

  const savedGeneralProposals = (draft?.general_article_quote_order ?? [])
    .filter(
      (line) => !line.general_article_requisition_order_id && line.proposal,
    )
    .map((line) => {
      const proposal = line.proposal!;
      const lead = splitLeadTime(line.lead_time);

      return {
        draft_line_id: line.id,
        is_proposal: true,
        replaces_article_requisition_id:
          proposal.replaces_article_requisition_id ?? null,
        replaces_label: proposal.replaces_article_requisition_id
          ? (transformedGeneralArticles.find(
              (a) =>
                a.general_article_requisition_order_id ===
                proposal.replaces_article_requisition_id,
            )?.description ?? null)
          : null,
        proposal_reason: proposal.reason ?? "",
        description: proposal.proposed_description ?? "",
        variant_type: proposal.proposed_variant_type ?? "",
        brand_model: line.brand_model ?? "",
        original_brand_model: "",
        quantity:
          Number(line.quantity) > 0 ? String(Number(line.quantity)) : "1",
        original_quantity: undefined,
        unit: line.unit?.id ? String(line.unit.id) : undefined,
        original_unit: undefined,
        unit_price: asAmount(line.unit_price),
        location_id: line.location?.id ? String(line.location.id) : undefined,
        reference: line.reference ?? "",
        lead_time_value: lead.value,
        lead_time_unit: lead.unit,
        not_quoted: false,
        quote_justification: "",
      };
    });

  const allTransformedGeneralArticles = [
    ...transformedGeneralArticles,
    ...savedGeneralProposals,
  ];

  const form = useForm<FormSchemaType>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      justification: req.justification || "",
      observation: draft?.observation ?? "",
      articles: allTransformedArticles,
      general_articles: allTransformedGeneralArticles,
      // La cabecera también se retoma del borrador: sin esto, reabrirlo obligaba
      // a volver a elegir sede y proveedor, y la fecha guardada se perdía.
      ...(draft?.location_id ? { location_id: String(draft.location_id) } : {}),
      ...(draft?.vendor_id ? { vendor_id: String(draft.vendor_id) } : {}),
      ...(draft?.quote_date
        ? {
            quote_date:
              toZonedWallClock(draft.quote_date, timeZone) ??
              new Date(draft.quote_date),
          }
        : {}),
    },
  });

  const articles = useWatch({ control: form.control, name: "articles" });
  const generalArticles = useWatch({
    control: form.control,
    name: "general_articles",
  });
  const headerVendorId = useWatch({ control: form.control, name: "vendor_id" });
  const headerLocationId = useWatch({
    control: form.control,
    name: "location_id",
  });

  // El proveedor y la ubicación de la cabecera bajan a todos los artículos
  // como valor por defecto; cada uno sigue siendo editable después.
  // Solo reaccionan a un cambio real de la cabecera: al reabrir un borrador ya
  // trae su proveedor y sede, y bajarlos a todos los artículos pisaría los que
  // el comprador había elegido artículo por artículo.
  const syncedVendor = useRef(headerVendorId);
  const syncedLocation = useRef(headerLocationId);

  useEffect(() => {
    if (headerVendorId === syncedVendor.current) return;
    syncedVendor.current = headerVendorId;
    if (!headerVendorId) return;
    form.getValues("articles").forEach((_, index) => {
      form.setValue(`articles.${index}.vendor_id`, headerVendorId);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headerVendorId]);

  useEffect(() => {
    if (headerLocationId === syncedLocation.current) return;
    syncedLocation.current = headerLocationId;
    if (!headerLocationId) return;
    form.getValues("articles").forEach((_, index) => {
      form.setValue(`articles.${index}.location_id`, headerLocationId);
    });
    form.getValues("general_articles").forEach((_, index) => {
      form.setValue(`general_articles.${index}.location_id`, headerLocationId);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headerLocationId]);

  const total = useMemo(
    () =>
      articles.reduce((sum, article) => {
        if (article.not_quoted) return sum;
        const qty = Number(article.quantity ?? 0);
        const price = Number(article.unit_price ?? 0);
        if (Number.isNaN(qty) || Number.isNaN(price)) return sum;
        return sum + qty * price;
      }, 0) +
      generalArticles.reduce((sum, article) => {
        if (article.not_quoted) return sum;
        const qty = Number(article.quantity ?? 0);
        const price = Number(article.unit_price ?? 0);
        if (Number.isNaN(qty) || Number.isNaN(price)) return sum;
        return sum + qty * price;
      }, 0),
    [articles, generalArticles],
  );

  /**
   * Una línea está "sin respuesta" cuando no tiene precio y tampoco se declaró
   * como no cotizada. No es lo mismo que un precio de 0: confundirlos es lo que
   * lleva a emitir una cotización con huecos sin darse cuenta.
   */
  const summaryLines = useMemo<IssueDraftSummaryLine[]>(() => {
    const fromArticles = articles.map((a) => {
      const basePn = a.part_number || "Artículo sin número de parte";
      const label =
        !a.is_proposal && a.quoted_part_number?.trim()
          ? `${a.quoted_part_number.trim()} (${a.quoted_is_pma ? "PMA" : "ALT"} de ${basePn})`
          : a.is_proposal && a.is_pma
            ? `${basePn} (PMA)`
            : basePn;

      return {
        label,
        notQuoted: !!a.not_quoted,
        total: a.not_quoted
          ? 0
          : Number(a.unit_price) > 0
            ? (Number(a.quantity) || 0) * Number(a.unit_price)
            : null,
      };
    });

    const fromGeneral = generalArticles.map((a) => ({
      label: a.description || "Artículo general sin descripción",
      notQuoted: !!a.not_quoted,
      total: a.not_quoted
        ? 0
        : Number(a.unit_price) > 0
          ? (Number(a.quantity) || 0) * Number(a.unit_price)
          : null,
    }));

    return [...fromArticles, ...fromGeneral];
  }, [articles, generalArticles]);

  const pendingLinesCount = summaryLines.filter(
    (line) => line.total === null && !line.notQuoted,
  ).length;

  /**
   * Payload de borrador: manda lo que haya, incluidos los campos vacíos.
   *
   * Las líneas se emparejan por `article_requisition_order_id`, NO por posición:
   * el formulario lista los artículos agrupados por lote y el backend crea las
   * líneas en el orden de la requisición, así que con artículos de lotes
   * intercalados las dos listas quedan en orden distinto y el precio se
   * guardaría en el artículo equivocado.
   *
   * `draftLines` se pasa explícitamente porque al abrir el borrador desde aquí
   * todavía no llegó por props.
   */
  const buildDraftPayload = useCallback(
    (data: FormSchemaType, draftLines?: Quote | null) => {
      const source = draftLines ?? latestDraftRef.current ?? draft;

      // Number(): el id del artículo de requisición llega como string en el JSON
      // (columna bigint de SQL Server), y Map.get() con clave numérica no
      // encontraría una clave string.
      const lineByRequisitionArticle = new Map(
        (source?.article_quote_order ?? [])
          .map((line) => {
            const key =
              line.article_requisition_order_id ??
              line.article_requisition_order?.id;
            return key ? ([Number(key), line] as const) : null;
          })
          .filter(
            (entry): entry is readonly [number, ArticleQuoteOrder] =>
              entry !== null,
          ),
      );

      const lineByRequisitionGeneral = new Map(
        (source?.general_article_quote_order ?? [])
          .map((line) => {
            const key =
              line.general_article_requisition_order_id ??
              line.general_article_requisition_order?.id;
            return key ? ([Number(key), line] as const) : null;
          })
          .filter(
            (entry): entry is readonly [number, GeneralArticleQuoteOrder] =>
              entry !== null,
          ),
      );

      const articlesPayload = [
        ...data.articles
          .map((a): SaveQuoteDraftArticleData | null => {
            if (a.is_proposal) {
              return {
                ...(a.draft_line_id ? { id: a.draft_line_id } : {}),
                is_not_quoted: false,
                quantity: a.quantity ? Number(a.quantity) : null,
                unit_price: a.unit_price ? Number(a.unit_price) : null,
                total: a.unit_price
                  ? (Number(a.quantity) || 0) * Number(a.unit_price)
                  : null,
                unit_id:
                  a.unit && !isUnitaryCategory(a.batch?.category)
                    ? Number(a.unit)
                    : null,
                vendor_id: a.vendor_id ? Number(a.vendor_id) : null,
                location_id: a.location_id ? Number(a.location_id) : null,
                condition_id: a.condition_id ? Number(a.condition_id) : null,
                reference: a.reference || null,
                lead_time: a.lead_time_value
                  ? `${a.lead_time_value} ${a.lead_time_unit ?? "día"}`
                  : null,
                proposal: {
                  replaces_article_requisition_id:
                    a.replaces_article_requisition_id ?? null,
                  reason: a.proposal_reason ?? "",
                  proposed_batch_id: a.batch_id ? Number(a.batch_id) : null,
                  proposed_part_number: a.part_number || null,
                  proposed_alt_part_number: a.alt_part_number?.length
                    ? a.alt_part_number
                    : null,
                  proposed_pma_part_number: a.pma_part_number?.length
                    ? a.pma_part_number
                    : null,
                  is_pma: !!a.is_pma,
                  oem_part_number: a.is_pma ? a.oem_part_number || null : null,
                },
              };
            }

            const line = a.article_requisition_order_id
              ? lineByRequisitionArticle.get(a.article_requisition_order_id)
              : undefined;
            if (!line) return null;

            const substituteReason = a.not_quoted
              ? data.articles
                  .find(
                    (other) =>
                      other.is_proposal &&
                      Number(other.replaces_article_requisition_id) ===
                        Number(a.article_requisition_order_id),
                  )
                  ?.proposal_reason?.trim()
              : undefined;

            return {
              id: line.id,
              is_not_quoted: !!a.not_quoted,
              quantity: a.quantity ? Number(a.quantity) : null,
              unit_price: a.unit_price ? Number(a.unit_price) : null,
              total: a.unit_price
                ? (Number(a.quantity) || 0) * Number(a.unit_price)
                : null,
              unit_id:
                a.unit && !isUnitaryCategory(a.batch?.category)
                  ? Number(a.unit)
                  : null,
              vendor_id: a.vendor_id ? Number(a.vendor_id) : null,
              location_id: a.location_id ? Number(a.location_id) : null,
              condition_id: a.condition_id ? Number(a.condition_id) : null,
              reference: a.reference || null,
              lead_time: a.lead_time_value
                ? `${a.lead_time_value} ${a.lead_time_unit ?? "día"}`
                : null,
              quote_justification:
                substituteReason || a.quote_justification || null,
              alt_part_number: !partNumberListsEqual(
                a.alt_part_number,
                a.original_alt_part_number,
              )
                ? (a.alt_part_number ?? [])
                : null,
              pma_part_number: !partNumberListsEqual(
                a.pma_part_number,
                a.original_pma_part_number,
              )
                ? (a.pma_part_number ?? [])
                : null,
              quoted_part_number:
                !a.not_quoted && a.quoted_part_number
                  ? a.quoted_part_number
                  : null,
              quoted_is_pma: !a.not_quoted ? !!a.quoted_is_pma : false,
            };
          })
          .filter((line): line is SaveQuoteDraftArticleData => line !== null),
        ...deletedArticleProposalIdsRef.current.map(
          (id): SaveQuoteDraftArticleData => ({ id, _delete: true }),
        ),
      ];

      const generalPayload = [
        ...data.general_articles
          .map((a): SaveQuoteDraftGeneralArticleData | null => {
            if (a.is_proposal) {
              return {
                ...(a.draft_line_id ? { id: a.draft_line_id } : {}),
                is_not_quoted: false,
                quantity: a.quantity ? Number(a.quantity) : null,
                unit_price: a.unit_price ? Number(a.unit_price) : null,
                total: a.unit_price
                  ? (Number(a.quantity) || 0) * Number(a.unit_price)
                  : null,
                unit_id: a.unit ? Number(a.unit) : null,
                location_id: a.location_id ? Number(a.location_id) : null,
                brand_model: a.brand_model || null,
                reference: a.reference || null,
                lead_time: a.lead_time_value
                  ? `${a.lead_time_value} ${a.lead_time_unit ?? "día"}`
                  : null,
                proposal: {
                  replaces_article_requisition_id:
                    a.replaces_article_requisition_id ?? null,
                  reason: a.proposal_reason ?? "",
                  proposed_description: a.description || null,
                  proposed_variant_type: a.variant_type || null,
                },
              };
            }

            const line = a.general_article_requisition_order_id
              ? lineByRequisitionGeneral.get(
                  a.general_article_requisition_order_id,
                )
              : undefined;
            if (!line) return null;

            const substituteReason = a.not_quoted
              ? data.general_articles
                  .find(
                    (other) =>
                      other.is_proposal &&
                      Number(other.replaces_article_requisition_id) ===
                        Number(a.general_article_requisition_order_id),
                  )
                  ?.proposal_reason?.trim()
              : undefined;

            return {
              id: line.id,
              is_not_quoted: !!a.not_quoted,
              quantity: a.quantity ? Number(a.quantity) : null,
              unit_price: a.unit_price ? Number(a.unit_price) : null,
              total: a.unit_price
                ? (Number(a.quantity) || 0) * Number(a.unit_price)
                : null,
              unit_id: a.unit ? Number(a.unit) : null,
              location_id: a.location_id ? Number(a.location_id) : null,
              brand_model:
                a.brand_model && a.brand_model !== a.original_brand_model
                  ? a.brand_model
                  : null,
              reference: a.reference || null,
              lead_time: a.lead_time_value
                ? `${a.lead_time_value} ${a.lead_time_unit ?? "día"}`
                : null,
              quote_justification:
                substituteReason || a.quote_justification || null,
            };
          })
          .filter(
            (line): line is SaveQuoteDraftGeneralArticleData => line !== null,
          ),
        ...deletedGeneralProposalIdsRef.current.map(
          (id): SaveQuoteDraftGeneralArticleData => ({ id, _delete: true }),
        ),
      ];

      return {
        quote_date:
          data.quote_date instanceof Date
            ? zonedWallClockToUtcIso(data.quote_date, timeZone)
            : undefined,
        // La cabecera viaja también: al reabrir el borrador el proveedor y la
        // observación tienen que estar donde el comprador los dejó.
        vendor_id: data.vendor_id ? Number(data.vendor_id) : null,
        observation: data.observation || null,
        articles: articlesPayload,
        general_articles: generalPayload,
      };
    },
    [draft, timeZone],
  );

  const syncSavedDraft = (savedQuote?: Quote | null) => {
    if (!savedQuote) return;
    latestDraftRef.current = savedQuote;

    const savedAeroProposals = (savedQuote.article_quote_order ?? []).filter(
      (line) => !line.article_requisition_order_id && line.proposal,
    );
    let aeroCursor = 0;
    form.getValues("articles").forEach((row, index) => {
      if (!row.is_proposal) return;
      const matched = savedAeroProposals[aeroCursor++];
      if (matched && row.draft_line_id !== matched.id) {
        form.setValue(`articles.${index}.draft_line_id`, matched.id);
      }
    });

    const savedGenProposals = (
      savedQuote.general_article_quote_order ?? []
    ).filter(
      (line) => !line.general_article_requisition_order_id && line.proposal,
    );
    let genCursor = 0;
    form.getValues("general_articles").forEach((row, index) => {
      if (!row.is_proposal) return;
      const matched = savedGenProposals[genCursor++];
      if (matched && row.draft_line_id !== matched.id) {
        form.setValue(`general_articles.${index}.draft_line_id`, matched.id);
      }
    });
  };

  /**
   * Guarda avance sin validar completitud: es la razón de ser del borrador.
   * Se salta el resolver de zod a propósito, porque el esquema exige precios.
   */
  const handleSaveDraft = async () => {
    if (!selectedCompany) return;

    const data = form.getValues();
    // La fecha puede no estar elegida todavía: guardar un borrador no la exige,
    // y el schema solo la valida al enviar. Sin esta guarda, .toISOString()
    // sobre undefined reventaría el guardado.
    const quoteDate =
      data.quote_date instanceof Date
        ? zonedWallClockToUtcIso(data.quote_date, timeZone)
        : undefined;

    // Solo al abrirlo: un borrador ya existente sí puede guardarse vacío (el
    // usuario pudo haber borrado lo capturado), pero crear uno sin nada solo
    // deja una fila inútil junto a la requisición.
    if (!draftId && !hasQuoteDraftContent(data)) {
      toast.info("No hay nada que guardar", {
        description:
          "Capture al menos un precio, un proveedor o marque un artículo como no cotizado.",
      });
      return;
    }

    let id = draftId;
    // Las líneas recién creadas vienen en la respuesta de apertura: sin ellas no
    // hay con qué emparejar las del formulario.
    let openedDraft: Quote | null = null;

    // Las mutaciones relanzan el error (ya avisan con su propio toast), así que
    // se atrapa aquí para no mostrar además un "guardado" que no ocurrió.
    try {
      if (!id) {
        const opened = await openQuoteDraft.mutateAsync({
          data: {
            requisition_order_id: req.id,
            ...(quoteDate ? { quote_date: quoteDate } : {}),
          },
          company: selectedCompany.slug,
        });
        openedDraft = opened?.quote_order ?? null;
        if (openedDraft) latestDraftRef.current = openedDraft;
        id = openedDraft?.id ?? null;
        if (id) setOpenedDraftId(id);
      }

      if (!id) return;

      const saved = await saveQuoteDraft.mutateAsync({
        id,
        data: buildDraftPayload(data, openedDraft),
        company: selectedCompany.slug,
      });
      syncSavedDraft(saved?.quote_order);
      deletedArticleProposalIdsRef.current = [];
      deletedGeneralProposalIdsRef.current = [];
    } catch {
      return;
    }

    toast.success("Borrador guardado", {
      description:
        pendingLinesCount > 0
          ? `Quedan ${pendingLinesCount} artículo(s) sin precio. Puede volver cuando los tenga.`
          : "Ya puede emitir la cotización cuando guste.",
    });
  };

  const isSavingDraft = openQuoteDraft.isPending || saveQuoteDraft.isPending;

  const hasMissingJustification = useCallback((data: FormSchemaType) => {
    const hasAeroSubstitute = (reqId?: number) =>
      !!reqId &&
      data.articles.some(
        (other) =>
          other.is_proposal &&
          Number(other.replaces_article_requisition_id) === Number(reqId),
      );
    const hasGeneralSubstitute = (reqId?: number) =>
      !!reqId &&
      data.general_articles.some(
        (other) =>
          other.is_proposal &&
          Number(other.replaces_article_requisition_id) === Number(reqId),
      );

    return (
      data.articles.some(
        (a) =>
          !a.is_proposal &&
          !hasAeroSubstitute(a.article_requisition_order_id) &&
          articleNeedsJustification(a) &&
          !a.quote_justification?.trim(),
      ) ||
      data.general_articles.some(
        (a) =>
          !a.is_proposal &&
          !hasGeneralSubstitute(a.general_article_requisition_order_id) &&
          articleNeedsJustification(a) &&
          !a.quote_justification?.trim(),
      )
    );
  }, []);

  const handleOpenIssueDialog = () => {
    if (hasMissingJustification(form.getValues())) {
      toast.error(
        "¡Ops! Debe justificar los artículos no cotizados o con cambios en P/N, cantidad o unidad.",
      );
      return;
    }
    setIssueDialogOpen(true);
  };

  const handleIssueDraft = async () => {
    if (!selectedCompany || !draftId) return;

    // El borrador se guarda antes de emitir, porque el backend emite lo
    // guardado y no lo que esté en el formulario sin enviar.
    //
    // Si cualquiera de los dos pasos falla (la emisión rechaza, por ejemplo,
    // una línea cotizada sin proveedor), el diálogo se cierra y el formulario
    // NO: el usuario vuelve a sus datos para corregir, con el toast de error
    // que ya emite la mutación.
    try {
      const saved = await saveQuoteDraft.mutateAsync({
        id: draftId,
        data: buildDraftPayload(form.getValues()),
        company: selectedCompany.slug,
      });
      syncSavedDraft(saved?.quote_order);
      deletedArticleProposalIdsRef.current = [];
      deletedGeneralProposalIdsRef.current = [];

      await issueQuoteDraft.mutateAsync({
        id: draftId,
        company: selectedCompany.slug,
      });
    } catch {
      setIssueDialogOpen(false);
      return;
    }

    setIssueDialogOpen(false);
    onClose();
  };

  const onSubmit = async (data: FormSchemaType) => {
    const quotedArticles = data.articles.filter((a) => !a.not_quoted);
    const quotedGeneralArticles = data.general_articles.filter(
      (a) => !a.not_quoted,
    );

    if (quotedArticles.length === 0 && quotedGeneralArticles.length === 0) {
      toast.error("¡Ops! Debe cotizar al menos un artículo.");
      return;
    }

    if (hasMissingJustification(data)) {
      toast.error(
        "¡Ops! Debe justificar los artículos no cotizados o con cambios en P/N, cantidad o unidad.",
      );
      return;
    }

    if (
      data.articles.some(
        (a) => !a.is_proposal && !a.article_requisition_order_id,
      )
    ) {
      toast.error(
        "¡Ops! Uno o más artículos no tienen un identificador válido de la requisición. Recargue la página e intente de nuevo.",
      );
      return;
    }

    if (
      data.general_articles.some(
        (a) => !a.is_proposal && !a.general_article_requisition_order_id,
      )
    ) {
      toast.error(
        "¡Ops! Uno o más artículos generales no tienen un identificador válido de la requisición. Recargue la página e intente de nuevo.",
      );
      return;
    }

    const formattedData = {
      quote_date: zonedWallClockToUtcIso(data.quote_date, timeZone),
      total,
      location_id: Number(data.location_id),
      requisition_order_id: req.id,
      vendor_id: data.vendor_id ? Number(data.vendor_id) : null,
      observation: data.observation || null,
      articles: data.articles.map((a) => ({
        article_requisition_order_id: a.is_proposal
          ? null
          : (a.article_requisition_order_id ?? 0),
        is_not_quoted: a.is_proposal ? false : !!a.not_quoted,
        quantity: a.not_quoted ? 0 : Number(a.quantity),
        unit_price: a.not_quoted ? 0 : Number(a.unit_price),
        total: a.not_quoted
          ? 0
          : (Number(a.quantity) || 0) * (Number(a.unit_price) || 0),
        unit_id:
          a.unit && !isUnitaryCategory(a.batch?.category)
            ? Number(a.unit)
            : undefined,
        vendor_id: a.vendor_id ? Number(a.vendor_id) : undefined,
        location_id: a.location_id ? Number(a.location_id) : undefined,
        condition_id: a.condition_id ? Number(a.condition_id) : undefined,
        reference: a.reference || undefined,
        lead_time: a.lead_time_value
          ? `${a.lead_time_value} ${a.lead_time_unit ?? "día"}`
          : undefined,
        alt_part_number:
          !a.is_proposal &&
          !partNumberListsEqual(a.alt_part_number, a.original_alt_part_number)
            ? (a.alt_part_number ?? [])
            : undefined,
        pma_part_number:
          !a.is_proposal &&
          !partNumberListsEqual(a.pma_part_number, a.original_pma_part_number)
            ? (a.pma_part_number ?? [])
            : undefined,
        quoted_part_number:
          !a.is_proposal && !a.not_quoted && a.quoted_part_number
            ? a.quoted_part_number
            : undefined,
        quoted_is_pma: a.not_quoted
          ? false
          : !a.is_proposal
            ? !!a.quoted_is_pma
            : !!a.is_pma,
        quote_justification:
          (a.not_quoted
            ? data.articles
                .find(
                  (other) =>
                    other.is_proposal &&
                    Number(other.replaces_article_requisition_id) ===
                      Number(a.article_requisition_order_id),
                )
                ?.proposal_reason?.trim()
            : undefined) ||
          a.quote_justification ||
          undefined,
        ...(a.is_proposal
          ? {
              proposal: {
                replaces_article_requisition_id:
                  a.replaces_article_requisition_id ?? null,
                reason: a.proposal_reason ?? "",
                proposed_batch_id: a.batch_id ? Number(a.batch_id) : null,
                proposed_part_number: a.part_number,
                proposed_alt_part_number: a.alt_part_number?.length
                  ? a.alt_part_number
                  : null,
                proposed_pma_part_number: a.pma_part_number?.length
                  ? a.pma_part_number
                  : null,
                is_pma: !!a.is_pma,
                oem_part_number: a.is_pma ? a.oem_part_number || null : null,
              },
            }
          : {}),
      })),
      general_articles: data.general_articles.map((a) => ({
        general_article_requisition_order_id: a.is_proposal
          ? null
          : (a.general_article_requisition_order_id ?? 0),
        is_not_quoted: a.is_proposal ? false : !!a.not_quoted,
        quantity: a.not_quoted ? 0 : Number(a.quantity),
        unit_price: a.not_quoted ? 0 : Number(a.unit_price),
        total: a.not_quoted
          ? 0
          : (Number(a.quantity) || 0) * (Number(a.unit_price) || 0),
        unit_id: a.unit ? Number(a.unit) : undefined,
        location_id: a.location_id ? Number(a.location_id) : undefined,
        brand_model:
          a.brand_model &&
          (a.is_proposal || a.brand_model !== a.original_brand_model)
            ? a.brand_model
            : undefined,
        reference: a.reference || undefined,
        lead_time: a.lead_time_value
          ? `${a.lead_time_value} ${a.lead_time_unit ?? "día"}`
          : undefined,
        quote_justification:
          (a.not_quoted
            ? data.general_articles
                .find(
                  (other) =>
                    other.is_proposal &&
                    Number(other.replaces_article_requisition_id) ===
                      Number(a.general_article_requisition_order_id),
                )
                ?.proposal_reason?.trim()
            : undefined) ||
          a.quote_justification ||
          undefined,
        ...(a.is_proposal
          ? {
              proposal: {
                replaces_article_requisition_id:
                  a.replaces_article_requisition_id ?? null,
                reason: a.proposal_reason ?? "",
                proposed_description: a.description,
                proposed_variant_type: a.variant_type || null,
              },
            }
          : {}),
      })),
    };
    try {
      await createQuote.mutateAsync({
        data: formattedData,
        company: selectedCompany!.slug,
      });
    } catch {
      // La mutación ya avisó el error; el formulario conserva lo capturado.
      return;
    }

    onClose();
  };

  const onInvalid = () => {
    toast.error(
      "¡Ops! Hay campos obligatorios sin completar. Revise los artículos marcados con *.",
    );
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, onInvalid)}
        className="flex flex-col gap-5"
      >
        <QuoteMetaSection
          form={form}
          req={req}
          vendors={vendors}
          isVendorsLoading={isVendorsLoading}
          locations={locations}
        />

        {transformedArticles.length > 0 && (
          <QuoteBatchArticlesSection
            form={form}
            units={units}
            vendors={vendors}
            locations={locations}
            conditions={conditions}
            batches={batches}
            onRemoveProposal={(id) =>
              deletedArticleProposalIdsRef.current.push(id)
            }
          />
        )}

        {transformedGeneralArticles.length > 0 && (
          <QuoteGeneralArticlesSection
            form={form}
            units={units}
            locations={locations}
            onRemoveProposal={(id) =>
              deletedGeneralProposalIdsRef.current.push(id)
            }
          />
        )}

        {/* ── Total general ── */}
        <div className="flex items-center justify-between gap-x-6 gap-y-3 border-t border-border/60 pt-3 max-sm:flex-col-reverse max-sm:items-stretch">
          {pendingLinesCount > 0 && (
            <p
              aria-live="polite"
              className="flex min-w-0 flex-1 items-start gap-1.5 text-[13px] leading-snug text-muted-foreground"
            >
              <Info className="mt-0.5 size-3.5 shrink-0" />
              {pendingLinesCount} artículo(s) sin precio ni marca de “no
              cotizado”. Puede guardar el borrador y volver después.
            </p>
          )}

          <div className="ml-auto flex items-center justify-between gap-6 rounded-md bg-muted/10 px-4 py-2 border border-border/40 min-w-50 max-sm:ml-0 max-sm:w-full">
            <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
              Total general
            </span>
            <span className="font-mono text-xl font-semibold tabular-nums leading-none">
              ${total.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Dos caminos: guardar avance (el borrador acepta precios
            incompletos) o emitir, que exige una decisión por artículo y no
            tiene vuelta atrás. El "crear cotización" de una sentada se
            conserva para quien ya tiene todos los precios. El aviso de
            pendientes va en el cuerpo, no en el pie: un texto largo ahí
            empuja los botones fuera de la pantalla en móvil. */}
        <FormActions>
          {onDiscard && draftId && (
            <DiscardDraftButton onClick={onDiscard} disabled={isDiscarding} />
          )}

          <DialogButton
            tone="secondary"
            busy={isSavingDraft}
            onClick={handleSaveDraft}
            icon={<Save />}
            className="min-w-35"
          >
            Guardar borrador
          </DialogButton>

          {draftId ? (
            <DialogButton
              busy={issueQuoteDraft.isPending}
              onClick={handleOpenIssueDialog}
              icon={<Send />}
              className="min-w-35"
            >
              Emitir cotización
            </DialogButton>
          ) : (
            <DialogButton
              type="submit"
              busy={createQuote.isPending}
              icon={<PackageSearch />}
              className="min-w-35"
            >
              Crear cotización
            </DialogButton>
          )}
        </FormActions>
      </form>

      <IssueQuoteDraftDialog
        lines={summaryLines}
        total={total}
        open={issueDialogOpen}
        onOpenChange={setIssueDialogOpen}
        onConfirm={handleIssueDraft}
        isPending={issueQuoteDraft.isPending || saveQuoteDraft.isPending}
      />
    </Form>
  );
}
