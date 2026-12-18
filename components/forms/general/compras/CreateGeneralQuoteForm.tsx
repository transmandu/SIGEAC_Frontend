"use client";
import {
  useCreateQuote,
  useIssueQuoteDraft,
  useOpenQuoteDraft,
  useSaveQuoteDraft,
} from "@/actions/mantenimiento/compras/cotizaciones/actions";
import { DialogButton } from "@/components/misc/DialogButton";
import { Form } from "@/components/ui/form";
import { useGetLocationsByCompany } from "@/hooks/sistema/useGetLocationsByCompany";
import { useGetUnits } from "@/hooks/general/unidades/useGetPrimaryUnits";
import { useGetRetailers } from "@/hooks/general/comercios/useGetRetailers";
import { useCompanyStore } from "@/stores/CompanyStore";
import { zodResolver } from "@/lib/zod-resolver";
import { Info, PackageSearch, Save, Send } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { hasQuoteDraftContent } from "@/lib/purchases/quote-draft";
import type {
  GeneralArticleQuoteOrder,
  Quote,
  QuoteableRequisition,
  SaveQuoteDraftGeneralArticleData,
} from "@/types/purchase/quote";
import { articleNeedsJustification } from "@/components/forms/mantenimiento/compras/CreateQuoteForm";
import { QuoteGeneralMetaSection } from "./_components/QuoteGeneralMetaSection";
import { QuoteGeneralArticlesSection } from "@/components/forms/mantenimiento/compras/_components/QuoteGeneralArticlesSection";
import {
  IssueQuoteDraftDialog,
  type IssueDraftSummaryLine,
} from "@/components/forms/mantenimiento/compras/_components/IssueQuoteDraftDialog";
import FormActions from "@/components/forms/mantenimiento/compras/_components/FormActions";
import DiscardDraftButton from "@/components/forms/mantenimiento/compras/_components/DiscardDraftButton";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { toZonedWallClock, zonedWallClockToUtcIso } from "@/lib/date";

const FormSchema = z
  .object({
    justification: z.string(),
    general_articles: z.array(
      z.object({
        general_article_requisition_order_id: z.number().optional(),
        draft_line_id: z.number().optional(),
        is_proposal: z.boolean().optional(),
        replaces_article_requisition_id: z.number().nullable().optional(),
        replaces_label: z.string().nullable().optional(),
        proposal_reason: z.string().optional(),
        description: z.string(),
        variant_type: z.string().optional(),
        brand_model: z.string().optional(),
        original_brand_model: z.string().optional(),
        retailer_id: z.string().optional(),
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
    retailer_id: z.string().optional(),
    location_id: z.string({ message: "Debe ingresar una ubicacion destino." }),
    quote_date: z.date({ message: "Debe ingresar una fecha de cotizacion." }),
    observation: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.retailer_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debe seleccionar un lugar de compra.",
        path: ["retailer_id"],
      });
    }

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
        { key: "retailer_id", message: "El lugar de compra es obligatorio." },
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

export function CreateGeneralQuoteForm({
  onClose,
  req,
  draft,
  onDiscard,
  isDiscarding,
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
}) {
  const timeZone = useCompanyTimezone();
  const { selectedCompany } = useCompanyStore();
  const { data: units } = useGetUnits(selectedCompany?.slug);
  const { data: retailers } = useGetRetailers(selectedCompany?.slug);
  const { createQuote } = useCreateQuote();
  const { openQuoteDraft } = useOpenQuoteDraft();
  const { saveQuoteDraft } = useSaveQuoteDraft();
  const { issueQuoteDraft } = useIssueQuoteDraft();

  // El borrador puede llegar ya abierto por props, o abrirse desde este mismo
  // formulario en el primer guardado; el id de props manda cuando existe.
  const [openedDraftId, setOpenedDraftId] = useState<number | null>(null);
  const draftId = draft?.id ?? openedDraftId;
  const [issueDialogOpen, setIssueDialogOpen] = useState(false);
  const deletedGeneralProposalIdsRef = useRef<number[]>([]);
  const latestDraftRef = useRef<Quote | null>(draft ?? null);
  useEffect(() => {
    if (draft) latestDraftRef.current = draft;
  }, [draft]);

  const { data: locations } = useGetLocationsByCompany(selectedCompany?.slug);

  /**
   * Lo ya capturado en el borrador, indexado por el artículo de requisición que
   * cotiza. Sin esto, reabrir un borrador mostraría el formulario vacío y el
   * siguiente guardado sobreescribiría los precios ya cargados.
   */
  const savedByArticle = useMemo(() => {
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

  const transformedGeneralArticles = (req.general_articles ?? []).map(
    (article: any) => {
      const saved = article.id
        ? savedByArticle.get(Number(article.id))
        : undefined;
      const lead = splitLeadTime(saved?.lead_time);

      return {
        general_article_requisition_order_id: article.id as number | undefined,
        description: article.description,
        variant_type: article.variant_type ?? "",
        brand_model: saved?.brand_model ?? "",
        original_brand_model: "",
        retailer_id: saved?.retailer?.id
          ? String(saved.retailer.id)
          : undefined,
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
        // Vacío y no "0": un precio sin responder todavía no es un precio de
        // cero. Confundirlos es lo que lleva a emitir una cotización con huecos
        // creyendo que está completa.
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
        retailer_id: line.retailer?.id ? String(line.retailer.id) : undefined,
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
      general_articles: allTransformedGeneralArticles,
      // La cabecera también se retoma del borrador: sin esto, reabrirlo obligaba
      // a volver a elegir sede y comercio, y la fecha guardada se perdía.
      ...(draft?.location_id ? { location_id: String(draft.location_id) } : {}),
      ...(draft?.retailer_id ? { retailer_id: String(draft.retailer_id) } : {}),
      ...(draft?.quote_date
        ? {
            quote_date:
              toZonedWallClock(draft.quote_date, timeZone) ??
              new Date(draft.quote_date),
          }
        : {}),
    },
  });

  const generalArticles = useWatch({
    control: form.control,
    name: "general_articles",
  });
  const headerLocationId = useWatch({
    control: form.control,
    name: "location_id",
  });
  const headerRetailerId = useWatch({
    control: form.control,
    name: "retailer_id",
  });

  // Solo reaccionan a un cambio real de la cabecera: al reabrir un borrador ya
  // trae su sede y lugar de compra, y bajarlos a todos los artículos pisaría
  // los que el comprador había elegido artículo por artículo.
  const syncedLocation = useRef(headerLocationId);
  const syncedRetailer = useRef(headerRetailerId);

  // La ubicación de la cabecera baja a todos los artículos como valor por
  // defecto; cada uno sigue siendo editable después.
  useEffect(() => {
    if (headerLocationId === syncedLocation.current) return;
    syncedLocation.current = headerLocationId;
    if (!headerLocationId) return;
    form.getValues("general_articles").forEach((_, index) => {
      form.setValue(`general_articles.${index}.location_id`, headerLocationId);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headerLocationId]);

  // El lugar de compra de la cabecera baja a todos los artículos como valor
  // por defecto; se puede cambiar por artículo si la cotización mezcla varios.
  useEffect(() => {
    if (headerRetailerId === syncedRetailer.current) return;
    syncedRetailer.current = headerRetailerId;
    if (!headerRetailerId) return;
    form.getValues("general_articles").forEach((_, index) => {
      form.setValue(`general_articles.${index}.retailer_id`, headerRetailerId);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headerRetailerId]);

  const total = useMemo(
    () =>
      generalArticles.reduce((sum, article) => {
        if (article.not_quoted) return sum;
        const qty = Number(article.quantity ?? 0);
        const price = Number(article.unit_price ?? 0);
        if (Number.isNaN(qty) || Number.isNaN(price)) return sum;
        return sum + qty * price;
      }, 0),
    [generalArticles],
  );

  /**
   * Una línea está "sin respuesta" cuando no tiene precio y tampoco se declaró
   * como no cotizada. No es lo mismo que un precio de 0.
   */
  const summaryLines = useMemo<IssueDraftSummaryLine[]>(
    () =>
      generalArticles.map((a) => ({
        label: a.description || "Artículo sin descripción",
        notQuoted: !!a.not_quoted,
        total: a.not_quoted
          ? 0
          : Number(a.unit_price) > 0
            ? (Number(a.quantity) || 0) * Number(a.unit_price)
            : null,
      })),
    [generalArticles],
  );

  const pendingLinesCount = summaryLines.filter(
    (line) => line.total === null && !line.notQuoted,
  ).length;

  /**
   * Payload de borrador: manda lo que haya, incluidos los campos vacíos.
   *
   * Las líneas se emparejan por `general_article_requisition_order_id`, no por
   * posición: el orden del formulario y el del borrador no tienen por qué
   * coincidir, y un desajuste guardaría el precio en el artículo equivocado.
   */
  const buildDraftPayload = useCallback(
    (data: FormSchemaType, draftLines?: Quote | null) => {
      const source = draftLines ?? latestDraftRef.current ?? draft;

      // Number(): el id llega como string en el JSON (bigint de SQL Server).
      const lineByRequisitionArticle = new Map(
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
                retailer_id: a.retailer_id ? Number(a.retailer_id) : null,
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
              ? lineByRequisitionArticle.get(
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
              retailer_id: a.retailer_id ? Number(a.retailer_id) : null,
              location_id: a.location_id ? Number(a.location_id) : null,
              // Se manda tal cual, sin comparar con original_brand_model: la
              // marca/modelo es un dato propio de la cotización (la requisición
              // general no lo tiene), así que en un borrador no es "un cambio"
              // sino el valor capturado — y compararlo impedía borrarlo.
              brand_model: a.brand_model || null,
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
        // La cabecera viaja también: al reabrir el borrador el comercio y la
        // observación tienen que estar donde el comprador los dejó.
        retailer_id: data.retailer_id ? Number(data.retailer_id) : null,
        observation: data.observation || null,
        general_articles: generalPayload,
      };
    },
    [draft, timeZone],
  );

  const isSavingDraft = openQuoteDraft.isPending || saveQuoteDraft.isPending;

  const syncSavedDraft = (savedQuote?: Quote | null) => {
    if (!savedQuote) return;
    latestDraftRef.current = savedQuote;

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
    // La fecha puede no estar elegida todavía: guardar un borrador no la exige.
    const quoteDate =
      data.quote_date instanceof Date
        ? zonedWallClockToUtcIso(data.quote_date, timeZone)
        : undefined;

    // Solo al abrirlo: crear un borrador sin nada capturado deja una fila inútil
    // junto a la requisición.
    if (!draftId && !hasQuoteDraftContent(data)) {
      toast.info("No hay nada que guardar", {
        description:
          "Capture al menos un precio, un comercio o marque un artículo como no cotizado.",
      });
      return;
    }

    let id = draftId;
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
      deletedGeneralProposalIdsRef.current = [];
    } catch {
      return;
    }

    toast.success("Borrador guardado", {
      description:
        pendingLinesCount > 0
          ? `Quedan ${pendingLinesCount} artículo(s) sin precio. Puede volver cuando los tenga.`
          : "Ya puede emitir la cotización cuando quiera.",
    });
  };

  const handleIssueDraft = async () => {
    if (!selectedCompany || !draftId) return;

    // El borrador se guarda antes de emitir, porque el backend emite lo
    // guardado y no lo que esté en el formulario sin enviar.
    try {
      const saved = await saveQuoteDraft.mutateAsync({
        id: draftId,
        data: buildDraftPayload(form.getValues()),
        company: selectedCompany.slug,
      });
      syncSavedDraft(saved?.quote_order);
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
    const quotedGeneralArticles = data.general_articles.filter(
      (a) => !a.not_quoted,
    );

    if (quotedGeneralArticles.length === 0) {
      toast.error("¡Ops! Debe cotizar al menos un artículo.");
      return;
    }

    const hasGeneralSubstitute = (reqId?: number) =>
      !!reqId &&
      data.general_articles.some(
        (other) =>
          other.is_proposal &&
          Number(other.replaces_article_requisition_id) === Number(reqId),
      );

    const missingJustification = data.general_articles.some(
      (a) =>
        !a.is_proposal &&
        !hasGeneralSubstitute(a.general_article_requisition_order_id) &&
        articleNeedsJustification(a) &&
        !a.quote_justification?.trim(),
    );
    if (missingJustification) {
      toast.error(
        "¡Ops! Debe justificar los artículos no cotizados o con cambios en cantidad/unidad.",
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
      vendor_id: null,
      retailer_id: data.retailer_id ? Number(data.retailer_id) : null,
      observation: data.observation || null,
      articles: [],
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
        retailer_id: a.retailer_id ? Number(a.retailer_id) : undefined,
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
        <QuoteGeneralMetaSection
          form={form}
          req={req}
          locations={locations}
          retailers={retailers}
        />

        <QuoteGeneralArticlesSection
          form={form}
          units={units}
          locations={locations}
          retailers={retailers}
          showRetailerField
          onRemoveProposal={(id) =>
            deletedGeneralProposalIdsRef.current.push(id)
          }
        />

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
              onClick={() => setIssueDialogOpen(true)}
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
