"use client";

import { flattenDepartments } from "@/lib/departments";
import { parseQuantity, resolveQuantityText } from "@/lib/fractions";
import { useCreateDispatchRequest } from "@/actions/mantenimiento/almacen/solicitudes/salida/action";
import { useGetConversionByConsmable } from "@/hooks/mantenimiento/almacen/articulos/useGetConvertionsByConsumableId";
import { useGetConversionByGeneralArticle } from "@/hooks/mantenimiento/almacen/articulos/useGetConvertionsByGeneralArticleId";
import { useGetGeneralArticles } from "@/hooks/mantenimiento/almacen/almacen_general/useGetGeneralArticles";
import { useGetToolBoxes } from "@/hooks/mantenimiento/almacen/caja_herramientas/useGetToolBoxes";
import { useGetBatchesWithInWarehouseArticles } from "@/hooks/mantenimiento/almacen/renglones/useGetBatchesWithInWarehouseArticles";
import { useGetExternalEmployees } from "@/hooks/ajustes/convenios/useGetExternalEmployees";
import { useGetDestinationCompanies } from "@/hooks/ajustes/convenios/useGetDestinationCompanies";
import { useGetLoanDepartments } from "@/hooks/ajustes/convenios/useGetLoanDepartments";
import { useGetDepartments } from "@/hooks/ajustes/departamento/useGetDepartment";
import { useGetEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetEmployees";
import { useGetMaintenanceAircrafts } from "@/hooks/mantenimiento/planificacion/useGetMaintenanceAircrafts";
import { useGetThirdParties } from "@/hooks/general/terceros/useGetThirdParties";
import { useGetLocationsByCompany } from "@/hooks/sistema/useGetLocationsByCompany";
import { useAuth } from "@/contexts/AuthContext";
import { useCompanyStore } from "@/stores/CompanyStore";
import { zodResolver } from "@/lib/zod-resolver";
import { format } from "date-fns";
import { useCallback, useMemo, useState } from "react";
import { statusOptionLabel } from "@/lib/warehouse/statuses";
import { toast } from "sonner";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import type {
  Article,
  Batch,
  Department,
  GeneralArticle,
  ToolBox,
  ThirdParty,
} from "@/types";
import {
  EMPTY_CUT,
  isCutComplete,
  type CutDraft,
} from "@/components/forms/mantenimiento/almacen/_components/CutCapturePanel";

// ── Types ──────────────────────────────────────────────────────────────────────

interface BatchesWithCountProp extends Batch {
  articles: Article[];
  batch_id: number;
}

export type MsgLevel = "error" | "warn";
export type RowMsg = { msg: string; level: MsgLevel } | undefined;
export type ConversionTarget = "aero" | "general";
export type DispatchType =
  "aircraft" | "department" | "other_company" | "third_party" | "location";
export type ItemCategory = "consumable" | "component" | "part" | "tool";

// Valor que el backend espera en `category` de la salida.
const BACKEND_CATEGORY: Record<ItemCategory, string> = {
  consumable: "consumible",
  component: "componente",
  part: "parte",
  tool: "herramienta",
};

type ConvState = {
  target: ConversionTarget | null;
  rowFieldId: string | null;
  rowIndex: number | null;
  articleId: number | null;
  generalArticleId: number | null;
  selected: any;
  input: string;
};

const CONV_INITIAL: ConvState = {
  target: null,
  rowFieldId: null,
  rowIndex: null,
  articleId: null,
  generalArticleId: null,
  selected: null,
  input: "",
};

// `factor` no se envía: sólo contrasta contra el stock, que está en base.
export type RowConversion = {
  unitId: number;
  unitLabel: string;
  factor: number;
  baseLabel: string;
};

// ── Schema ─────────────────────────────────────────────────────────────────────

// Trazo cortado de una pieza, para artículos que se miden por dimensiones.
// El backend descuenta el saldo de esa pieza concreta y no una cantidad
// fungible; ver App\Services\Warehouse\DimensionService.
const CutSchema = z.object({
  piece_id: z.coerce.number(),
  input_mode: z.enum(["MEASURES", "MAGNITUDE"]),
  length: z.coerce.number().optional(),
  width: z.coerce.number().optional(),
  magnitude: z.coerce.number().optional(),
  // Unidad en que se escribieron las medidas; el backend aplica la
  // equivalencia del artículo antes de descontar.
  unit_id: z.coerce.number().nullable().optional(),
});

const AeronauticalItemSchema = z.object({
  article_id: z.coerce.number(),
  quantity: z.coerce.number(),
  serial: z.string().nullable().optional(),
  batch_id: z.coerce.number().optional(),
  // Unidad en que se capturó `quantity`. Omitirla significa "ya está en la
  // unidad base". La conversión a base la hace el backend con el factor del
  // artículo, que es el único que puede validarla y congelarla en el movimiento.
  unit_id: z.coerce.number().nullable().optional(),
  // Un consumible también puede estar dimensionado: el perfil es polimórfico
  // y el trazo se captura igual que en un artículo general.
  cut: CutSchema.optional(),
});

const GeneralItemSchema = z.object({
  general_article_id: z.coerce.number(),
  quantity: z.coerce.number(),
  // Identificados que salen; cuentan dentro de la cantidad.
  individual_ids: z.array(z.coerce.number()).optional(),
  // Ver nota en AeronauticalItemSchema.unit_id.
  unit_id: z.coerce.number().nullable().optional(),
  cut: CutSchema.optional(),
});

/** Campos que el formulario dibuja y por tanto pueden mostrar un error del servidor. */
const SERVER_ERROR_FIELDS = new Set([
  "work_order",
  "dispatch_type",
  "requested_by",
  "justification",
  "submission_date",
  "department_id",
  "aircraft_id",
  "authorized_employee_id",
  "destination_company_slug",
  "destination_department_id",
  "third_party_id",
  "destination_location_id",
  "third_party_requested_by",
  "third_party_receiver",
  "third_party_authorizer",
  "tool_box_ids",
]);

export const FormSchema = z
  .object({
    work_order: z.string(),
    dispatch_type: z.enum(
      ["aircraft", "department", "other_company", "third_party", "location"],
      {
        message: "Debe seleccionar el tipo de despacho.",
      },
    ),
    requested_by: z.string(),
    third_party_requested_by: z.string().optional(),
    third_party_receiver: z.string().optional(),
    third_party_authorizer: z.string().optional(),
    // La salida se registra el día en que ocurre: la fecha la pone el backend.
    // Sólo el registro extemporáneo la trae, y sólo si el rol lo habilita.
    is_backdated: z.boolean().default(false),
    submission_date: z.date().optional(),
    justification: z.string({
      message: "Debe ingresar una justificación de la salida.",
    }),
    department_id: z.string().optional(),
    status: z.string(),
    unit: z.enum(["litros", "mililitros"]).optional(),
    aircraft_id: z.string().optional(),
    // Salida a otra empresa: quien retira y a dónde se atribuye el material
    // son datos distintos (una persona de B puede sacar para un departamento
    // de A o de B).
    authorized_employee_id: z.string().optional(),
    destination_company_slug: z.string().optional(),
    destination_department_id: z.string().optional(),
    third_party_id: z.string().optional(),
    // Sede a la que va el material. Convierte la salida en un traslado: no
    // se cierra al registrarse, queda esperando el acuse de esa sede.
    destination_location_id: z.string().optional(),
    aeronautical_articles: z.array(AeronauticalItemSchema).default([]),
    general_articles: z.array(GeneralItemSchema).default([]),
    // Cajas de herramientas que salen completas: el servidor las expande en
    // las líneas de sus miembros.
    tool_box_ids: z.array(z.number()).default([]),
  })
  .superRefine((data, ctx) => {
    const total =
      (data.aeronautical_articles?.length ?? 0) +
      (data.general_articles?.length ?? 0) +
      (data.tool_box_ids?.length ?? 0);
    if (total <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debe seleccionar al menos un artículo.",
        path: ["aeronautical_articles"],
      });
    }
  })
  .superRefine((data, ctx) => {
    if (
      (data.dispatch_type === "aircraft" ||
        data.dispatch_type === "department" ||
        data.dispatch_type === "location") &&
      !data.requested_by.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debe seleccionar quien recibe.",
        path: ["requested_by"],
      });
    }
    if (data.dispatch_type === "aircraft" && !data.aircraft_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debe seleccionar una aeronave.",
        path: ["aircraft_id"],
      });
    }
    if (data.dispatch_type === "department" && !data.department_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debe seleccionar un departamento.",
        path: ["department_id"],
      });
    }
    if (data.dispatch_type === "other_company") {
      if (!data.authorized_employee_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Debe seleccionar quién retira.",
          path: ["authorized_employee_id"],
        });
      }
      if (!data.destination_company_slug) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Debe seleccionar la empresa destino.",
          path: ["destination_company_slug"],
        });
      }
      if (!data.destination_department_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Debe seleccionar el departamento destino.",
          path: ["destination_department_id"],
        });
      }
    }
    if (data.dispatch_type === "third_party" && !data.third_party_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debe seleccionar un tercero.",
        path: ["third_party_id"],
      });
    }
    if (data.dispatch_type === "location" && !data.destination_location_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debe seleccionar la sede destino.",
        path: ["destination_location_id"],
      });
    }
    if (data.is_backdated && !data.submission_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debe indicar la fecha real de la salida.",
        path: ["submission_date"],
      });
    }
  });

export type FormSchemaType = z.infer<typeof FormSchema>;

/** Qué hay de una caja en el almacén y qué está fuera, con quien lo tenga. */
export interface ToolBoxMember {
  key: string;
  label: string;
  detail: string | null;
  /** true si está en el almacén y sale con la caja. */
  inside: boolean;
  /** Quién lo tiene y por qué, si está fuera. */
  holder: string | null;
}

export function toolBoxMembers(box: ToolBox): ToolBoxMember[] {
  // Fuera de la caja por una salida (con quién la tiene) o por otro motivo —en
  // inspección, en cuarentena—, que se dice con su estado.
  const holderText = (
    holder:
      | {
          who: string | null;
          request_number: string | null;
          with_box?: boolean;
        }
      | null
      | undefined,
    status: string,
  ) => {
    if (!holder) return statusOptionLabel(status);

    return [
      holder.with_box ? "Salió con la caja" : "Pedida para un trabajo",
      holder.who,
      holder.request_number ? `Salida ${holder.request_number}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
  };

  const tools = (box.tool ?? []).map((tool) => {
    const inside =
      String(tool.article?.status ?? "").toUpperCase() === "INTOOLBOX";

    return {
      key: `t-${tool.article?.id ?? tool.serial}`,
      label: tool.article?.part_number ?? "Herramienta",
      detail: tool.article?.serial ? `SN: ${tool.article.serial}` : null,
      inside,
      holder: inside
        ? null
        : holderText(tool.holder, String(tool.article?.status ?? "")),
    };
  });

  const individuals = (box.individuals ?? []).map((item) => ({
    key: `i-${item.id}`,
    label: item.general_article?.description ?? "Herramienta de ferretería",
    detail: item.identifier,
    inside: item.status === "INTOOLBOX",
    holder:
      item.status === "INTOOLBOX" ? null : holderText(item.holder, item.status),
  }));

  return [...tools, ...individuals];
}

/** Cuántos miembros de la caja están en el almacén y cuántos fuera. */
export function toolBoxAvailability(box: ToolBox) {
  const members = toolBoxMembers(box);
  const inside = members.filter((member) => member.inside).length;

  return { total: members.length, inside, outside: members.length - inside };
}

// ── Key helpers (pure, module-level) ───────────────────────────────────────────

export const aeroKey = (id: string) => `A:${id}`;
export const genKey = (id: string) => `G:${id}`;

// Debe coincidir con UnitConversionService::PRECISION del backend: si aquí se
// redondea más corto, una cantidad que el frontend da por buena puede exceder
// el stock al convertirla allá (1 mL sobre base GALON = 0.000264200793, que
// con 6 decimales quedaba en 0.000264).
const CONVERSION_PRECISION = 12;

// Registrar una salida con fecha distinta a la de hoy es una excepción: sólo la
// jefatura de almacén responde por ella.
const BACKDATE_ROLES = ["JEFE_ALMACEN", "SUPERUSER"];

// Tope de `max_file_uploads` de PHP (20 por defecto). Se deja un margen para
// los demás campos del multipart, que también cuentan contra el límite.
const MAX_EVIDENCE_FILES_PER_REQUEST = 18;

// ── Hook ───────────────────────────────────────────────────────────────────────

export function useDispatchForm(
  onClose: () => void,
  itemCategory: ItemCategory = "consumable",
) {
  const { user } = useAuth();
  const { selectedStation, selectedCompany } = useCompanyStore();

  const [openAdd, setOpenAdd] = useState(false);
  const [addTab, setAddTab] = useState<"aero" | "general" | "boxes">("aero");
  const [openEmployee, setOpenEmployee] = useState(false);
  const [openThirdParty, setOpenThirdParty] = useState(false);
  // En Salidas de Herramientas, "Otra sede" nace como préstamo (la herramienta
  // sigue siendo nuestra y debe volver), pero permite cambiar a traslado
  // definitivo si la pieza cambia de almacén con acuse de recibo.
  const [locationMode, setLocationMode] = useState<"loan" | "transfer">("loan");
  const [selectedDepartment, setSelectedDepartment] =
    useState<Department | null>(null);
  const [qtyByKey, setQtyByKey] = useState<Record<string, string>>({});
  const [msgByKey, setMsgByKey] = useState<Record<string, RowMsg>>({});
  const [convByKey, setConvByKey] = useState<Record<string, RowConversion>>({});
  const [convState, setConvState] = useState<ConvState>(CONV_INITIAL);
  // Trazo en curso por fila, para artículos que se miden por dimensiones.
  const [cutByKey, setCutByKey] = useState<Record<string, CutDraft>>({});
  // Fotos de la entrega por fila. Opcionales: sirven de respaldo de cómo se
  // entregó el artículo, y no condicionan el guardado.
  const [evidenceByKey, setEvidenceByKey] = useState<Record<string, File[]>>(
    {},
  );

  const { createDispatchRequest } = useCreateDispatchRequest();

  const { data: departments, isLoading: isDepartmentsLoading } =
    useGetDepartments(selectedCompany?.slug);

  const allDepartments = useMemo(
    () => flattenDepartments(departments ?? []),
    [departments],
  );

  const { data: aircrafts, isLoading: isAircraftsLoading } =
    useGetMaintenanceAircrafts(selectedCompany?.slug);
  const { data: authorizedEmployees, isLoading: isAuthorizedEmployeesLoading } =
    useGetExternalEmployees(selectedCompany?.slug, "warehouse.dispatch");
  const { data: thirdParties, isLoading: isThirdPartiesLoading } =
    useGetThirdParties();

  // Sedes a las que se puede trasladar: todas las de la compañía menos
  // aquella desde la que se está despachando, que no es un destino.
  const { data: allLocations, isLoading: isLocationsLoading } =
    useGetLocationsByCompany(selectedCompany?.slug);

  // Sin estación no hay origen del que sacar material, así que tampoco hay
  // traslado posible: se ofrece vacío en vez de la lista completa, donde la
  // propia sede figuraría como destino.
  const transferLocations = useMemo(
    () =>
      selectedStation
        ? (allLocations ?? []).filter(
            (location) => `${location.id}` !== `${selectedStation}`,
          )
        : [],
    [allLocations, selectedStation],
  );

  // 1. Usamos el parámetro dinámico `itemCategory` para la búsqueda
  const { data: batches, isPending: isBatchesLoading } =
    useGetBatchesWithInWarehouseArticles({
      location_id: Number(selectedStation!),
      company: selectedCompany!.slug,
      category: itemCategory,
      // Solo la salida de herramientas ofrece las que están dentro de una caja.
      includeBoxed: itemCategory === "tool",
    });

  const isTool = itemCategory === "tool";

  const { data: employees, isLoading: employeesLoading } =
    useGetEmployeesByCompany(selectedCompany?.slug);
  const { data: hardwareRes, isLoading: isHardwareLoading } =
    useGetGeneralArticles();
  const { data: toolBoxesRes, isLoading: isToolBoxesLoading } = useGetToolBoxes(
    itemCategory === "tool" && selectedStation ? String(selectedStation) : null,
    selectedCompany?.slug,
  );
  const toolBoxes = useMemo<ToolBox[]>(
    () => toolBoxesRes ?? [],
    [toolBoxesRes],
  );
  const hardwareArticles = useMemo<GeneralArticle[]>(
    () => hardwareRes ?? [],
    [hardwareRes],
  );

  const form = useForm<FormSchemaType>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      work_order: "",
      justification: "",
      requested_by: "",
      department_id: "",
      third_party_id: "",
      destination_location_id: "",
      destination_company_slug: "",
      destination_department_id: "",
      status: "proceso",
      is_backdated: false,
      aeronautical_articles: [],
      general_articles: [],
      tool_box_ids: [],
    },
  });

  const canBackdate = useMemo(
    () =>
      (user?.roles ?? []).some((role) =>
        BACKDATE_ROLES.includes(role.name.toUpperCase()),
      ),
    [user],
  );

  const { control, setValue } = form;
  const aeroFA = useFieldArray({ control, name: "aeronautical_articles" });
  const genFA = useFieldArray({ control, name: "general_articles" });

  const watchedAeroRaw = useWatch({ control, name: "aeronautical_articles" });
  const watchedGenRaw = useWatch({ control, name: "general_articles" });
  const dispatchType = useWatch({ control, name: "dispatch_type" });
  const authorizedEmployeeId = useWatch({
    control,
    name: "authorized_employee_id",
  });
  const destinationCompanySlug = useWatch({
    control,
    name: "destination_company_slug",
  });
  const selectedAuthorized = useMemo(
    () =>
      authorizedEmployees?.find((a) => String(a.id) === authorizedEmployeeId),
    [authorizedEmployees, authorizedEmployeeId],
  );
  const {
    data: destinationCompanies,
    isLoading: isDestinationCompaniesLoading,
  } = useGetDestinationCompanies(selectedCompany?.slug, authorizedEmployeeId);
  const destinationCompanyName = destinationCompanies?.find(
    (c) => c.slug === destinationCompanySlug,
  )?.name;
  // Los departamentos de esta empresa ya están cargados; solo se piden los de
  // la otra cuando es ella el destino.
  const foreignDestinationSlug =
    destinationCompanySlug && destinationCompanySlug !== selectedCompany?.slug
      ? destinationCompanySlug
      : undefined;
  const { data: loanDepartments, isLoading: isLoanDepartmentsLoading } =
    useGetLoanDepartments(selectedCompany?.slug, foreignDestinationSlug);
  const thirdPartyId = useWatch({ control, name: "third_party_id" });

  const watchedAero = useMemo(() => watchedAeroRaw ?? [], [watchedAeroRaw]);
  const watchedGen = useMemo(() => watchedGenRaw ?? [], [watchedGenRaw]);

  const aeroSelectedSet = useMemo(
    () => new Set(watchedAero.map((x) => Number(x.article_id))),
    [watchedAero],
  );
  const genSelectedSet = useMemo(
    () => new Set(watchedGen.map((x) => Number(x.general_article_id))),
    [watchedGen],
  );

  // Artículos individuales ya elegidos, sea cual sea la fila.
  const genIndividualSet = useMemo(
    () => new Set(watchedGen.flatMap((x) => x.individual_ids ?? [])),
    [watchedGen],
  );

  const aeroById = useMemo(() => {
    const map = new Map<number, Article>();
    batches?.forEach((b: BatchesWithCountProp) =>
      b.articles?.forEach((a) => {
        if (a?.id != null) map.set(a.id, a);
      }),
    );
    return map;
  }, [batches]);

  // El nombre del lote vive un nivel por encima del artículo y se pierde al
  // aplanar; es lo que identifica la fila una vez seleccionada.
  const aeroBatchNameById = useMemo(() => {
    const map = new Map<number, string>();
    batches?.forEach((b: BatchesWithCountProp) =>
      b.articles?.forEach((a) => {
        if (a?.id != null && b.name) map.set(a.id, b.name);
      }),
    );
    return map;
  }, [batches]);

  const genById = useMemo(() => {
    const map = new Map<number, GeneralArticle>();
    hardwareArticles.forEach((a) => map.set(a.id, a));
    return map;
  }, [hardwareArticles]);

  const getAeroMax = useCallback(
    (id: number) => aeroById.get(id)?.quantity || 0,
    [aeroById],
  );
  const getGenMax = useCallback(
    (id: number) => genById.get(id)?.quantity || 0,
    [genById],
  );

  // Tres estados, no dos: mientras no hay tipo elegido no se sabe todavía si
  // hará falta un responsable interno, y eso no es lo mismo que no hacer falta.
  const internalReceiverRequired =
    dispatchType === "aircraft" ||
    dispatchType === "department" ||
    dispatchType === "location";

  const selectedThirdParty = useMemo(
    () => thirdParties?.find((p) => p.id.toString() === thirdPartyId) ?? null,
    [thirdParties, thirdPartyId],
  );

  const groupedThirdParties = useMemo(() => {
    const groups = new Map<string, ThirdParty[]>();
    (thirdParties ?? []).forEach((p) => {
      const key = p.type || "SIN TIPO";
      const cur = groups.get(key) ?? [];
      cur.push(p);
      groups.set(key, cur);
    });
    return Array.from(groups.entries());
  }, [thirdParties]);

  const setRowMsg = useCallback(
    (key: string, msg: RowMsg) => setMsgByKey((p) => ({ ...p, [key]: msg })),
    [],
  );

  // El tope está en unidad base; si la fila tiene conversión vigente, lo
  // capturado se lleva a base para comparar y el ajuste se devuelve en la
  // unidad que el usuario escribió. Se trunca en vez de redondear: hacia
  // arriba el valor propuesto volvería a exceder el stock.
  const validateAndClamp = useCallback(
    (key: string, raw: string, max: number, conv?: RowConversion) => {
      const n = parseQuantity(raw) ?? 0;
      if (!raw || n <= 0) {
        setRowMsg(key, {
          msg: "La cantidad debe ser mayor a 0",
          level: "error",
        });
        return raw;
      }
      const factor = conv?.factor ?? 1;
      const unitLabel = conv?.unitLabel ?? "";
      if (max > 0 && Number((n * factor).toFixed(CONVERSION_PRECISION)) > max) {
        const p = 10 ** CONVERSION_PRECISION;
        const capped = Math.floor((max / factor) * p) / p;
        setRowMsg(key, {
          msg: `Se ajustó al máximo disponible: ${capped}${unitLabel ? ` ${unitLabel}` : ""}`,
          level: "warn",
        });
        return String(capped);
      }
      setRowMsg(key, undefined);
      return resolveQuantityText(raw);
    },
    [setRowMsg],
  );

  // Lo escrito a mano se interpreta en la unidad rotulada en el input, que es
  // la de la conversión vigente mientras la haya; el despacho sigue viajando
  // en esa unidad y el backend la lleva a base con su propio factor.
  const commitAeroQty = useCallback(
    (index: number, fieldId: string) => {
      const key = aeroKey(fieldId);
      const conv = convByKey[key];
      const max = watchedAero[index]?.article_id
        ? getAeroMax(Number(watchedAero[index].article_id))
        : 0;
      const raw = qtyByKey[key] ?? "";
      const adjusted = validateAndClamp(key, raw, max, conv);
      setQtyByKey((p) => ({ ...p, [key]: adjusted }));
      setValue(
        `aeronautical_articles.${index}.quantity`,
        parseFloat(adjusted || "0") || 0,
      );
      setValue(`aeronautical_articles.${index}.unit_id`, conv?.unitId ?? null);
    },
    [qtyByKey, convByKey, setValue, getAeroMax, validateAndClamp, watchedAero],
  );

  const commitGenQty = useCallback(
    (index: number, fieldId: string) => {
      const key = genKey(fieldId);
      const conv = convByKey[key];
      const max = watchedGen[index]?.general_article_id
        ? getGenMax(Number(watchedGen[index].general_article_id))
        : 0;
      const raw = qtyByKey[key] ?? "";
      const adjusted = validateAndClamp(key, raw, max, conv);
      setQtyByKey((p) => ({ ...p, [key]: adjusted }));
      setValue(
        `general_articles.${index}.quantity`,
        parseFloat(adjusted || "0") || 0,
      );
      setValue(`general_articles.${index}.unit_id`, conv?.unitId ?? null);
    },
    [qtyByKey, convByKey, setValue, getGenMax, validateAndClamp, watchedGen],
  );

  const clearRowState = useCallback((key: string) => {
    setQtyByKey((p) => {
      const n = { ...p };
      delete n[key];
      return n;
    });
    setMsgByKey((p) => {
      const n = { ...p };
      delete n[key];
      return n;
    });
    setConvByKey((p) => {
      const n = { ...p };
      delete n[key];
      return n;
    });
    setCutByKey((p) => {
      const n = { ...p };
      delete n[key];
      return n;
    });
    setEvidenceByKey((p) => {
      const n = { ...p };
      delete n[key];
      return n;
    });
  }, []);

  const setEvidence = useCallback((key: string, files: File[]) => {
    setEvidenceByKey((p) => ({ ...p, [key]: files }));
  }, []);

  /**
   * Vuelca el trazo al formulario. La cantidad se deja en 0: en un artículo
   * dimensionado el descuento lo determina el corte, y mandar además un
   * número aquí haría que el backend recibiera dos cifras que pueden discrepar.
   *
   * Sirve a las dos listas: tanto un consumible como un artículo general
   * pueden estar dimensionados, y el trazo se captura igual en ambos.
   */
  const updateCutFor = useCallback(
    (
      target: ConversionTarget,
      index: number,
      fieldId: string,
      next: CutDraft,
    ) => {
      const key = target === "aero" ? aeroKey(fieldId) : genKey(fieldId);
      setCutByKey((p) => ({ ...p, [key]: next }));
      setRowMsg(key, undefined);

      const ready =
        next.piece_id !== null &&
        (next.input_mode === "MAGNITUDE"
          ? parseFloat(next.magnitude) > 0
          : parseFloat(next.length) > 0);

      const payload = ready
        ? {
            piece_id: next.piece_id!,
            input_mode: next.input_mode,
            length:
              next.input_mode === "MEASURES"
                ? parseFloat(next.length) || undefined
                : undefined,
            width:
              next.input_mode === "MEASURES" && next.width
                ? parseFloat(next.width)
                : undefined,
            magnitude:
              next.input_mode === "MAGNITUDE"
                ? parseFloat(next.magnitude) || undefined
                : undefined,
            unit_id: next.input_mode === "MEASURES" ? next.unit_id : undefined,
          }
        : undefined;

      if (target === "aero") {
        setValue(`aeronautical_articles.${index}.quantity`, 0);
        setValue(`aeronautical_articles.${index}.unit_id`, null);
        setValue(`aeronautical_articles.${index}.cut`, payload);
        return;
      }

      setValue(`general_articles.${index}.quantity`, 0);
      setValue(`general_articles.${index}.unit_id`, null);
      setValue(`general_articles.${index}.cut`, payload);
    },
    [setValue, setRowMsg],
  );

  const updateCut = useCallback(
    (index: number, fieldId: string, next: CutDraft) =>
      updateCutFor("general", index, fieldId, next),
    [updateCutFor],
  );

  const updateAeroCut = useCallback(
    (index: number, fieldId: string, next: CutDraft) =>
      updateCutFor("aero", index, fieldId, next),
    [updateCutFor],
  );

  // El máximo está en unidad base, así que "usar máximo" descarta la
  // conversión vigente: la fila queda en base, como el número que escribe.
  const setToMaxAero = useCallback(
    (index: number, fieldId: string) => {
      const max = watchedAero[index]?.article_id
        ? getAeroMax(Number(watchedAero[index].article_id))
        : 0;
      const next = max > 0 ? String(max) : "0";
      const key = aeroKey(fieldId);
      setQtyByKey((p) => ({ ...p, [key]: next }));
      setConvByKey((p) => {
        const n = { ...p };
        delete n[key];
        return n;
      });
      setRowMsg(key, undefined);
      setValue(
        `aeronautical_articles.${index}.quantity`,
        parseFloat(next) || 0,
      );
      setValue(`aeronautical_articles.${index}.unit_id`, null);
    },
    [watchedAero, getAeroMax, setRowMsg, setValue],
  );

  const setToMaxGen = useCallback(
    (index: number, fieldId: string) => {
      const max = watchedGen[index]?.general_article_id
        ? getGenMax(Number(watchedGen[index].general_article_id))
        : 0;
      const next = max > 0 ? String(max) : "0";
      const key = genKey(fieldId);
      setQtyByKey((p) => ({ ...p, [key]: next }));
      setConvByKey((p) => {
        const n = { ...p };
        delete n[key];
        return n;
      });
      setRowMsg(key, undefined);
      setValue(`general_articles.${index}.quantity`, parseFloat(next) || 0);
      setValue(`general_articles.${index}.unit_id`, null);
    },
    [watchedGen, getGenMax, setRowMsg, setValue],
  );

  // Atajos de fracción y sugerencia «usar 1/2»: la cantidad ya viene en unidad
  // base, así que, igual que "usar máximo", descartan la conversión vigente.
  const setQuantityAero = useCallback(
    (index: number, fieldId: string, value: number) => {
      const key = aeroKey(fieldId);
      const max = watchedAero[index]?.article_id
        ? getAeroMax(Number(watchedAero[index].article_id))
        : 0;
      const adjusted = validateAndClamp(key, String(value), max);
      setQtyByKey((p) => ({ ...p, [key]: adjusted }));
      setConvByKey((p) => {
        const n = { ...p };
        delete n[key];
        return n;
      });
      setValue(
        `aeronautical_articles.${index}.quantity`,
        parseFloat(adjusted) || 0,
      );
      setValue(`aeronautical_articles.${index}.unit_id`, null);
    },
    [watchedAero, getAeroMax, validateAndClamp, setValue],
  );

  const setQuantityGen = useCallback(
    (index: number, fieldId: string, value: number) => {
      const key = genKey(fieldId);
      const max = watchedGen[index]?.general_article_id
        ? getGenMax(Number(watchedGen[index].general_article_id))
        : 0;
      const adjusted = validateAndClamp(key, String(value), max);
      setQtyByKey((p) => ({ ...p, [key]: adjusted }));
      setConvByKey((p) => {
        const n = { ...p };
        delete n[key];
        return n;
      });
      setValue(`general_articles.${index}.quantity`, parseFloat(adjusted) || 0);
      setValue(`general_articles.${index}.unit_id`, null);
    },
    [watchedGen, getGenMax, validateAndClamp, setValue],
  );

  // Los identificados elegidos cuentan dentro de la cantidad: si esta no las cubre se
  // sube hasta ellas. Un individual no se convierte, así que se vuelve a la unidad base.
  const setIndividualsGen = useCallback(
    (index: number, fieldId: string, ids: number[]) => {
      const key = genKey(fieldId);
      setValue(`general_articles.${index}.individual_ids`, ids);

      if (ids.length === 0) return;

      const max = watchedGen[index]?.general_article_id
        ? getGenMax(Number(watchedGen[index].general_article_id))
        : 0;
      const conv = convByKey[key];
      const current =
        (parseFloat(qtyByKey[key] ?? "") || 0) * (conv?.factor ?? 1);
      const next = validateAndClamp(
        key,
        String(Math.max(current, ids.length)),
        max,
      );

      setQtyByKey((p) => ({ ...p, [key]: next }));
      setConvByKey((p) => {
        const n = { ...p };
        delete n[key];
        return n;
      });
      setRowMsg(key, undefined);
      setValue(`general_articles.${index}.quantity`, parseFloat(next) || 0);
      setValue(`general_articles.${index}.unit_id`, null);
    },
    [
      watchedGen,
      getGenMax,
      convByKey,
      qtyByKey,
      validateAndClamp,
      setRowMsg,
      setValue,
    ],
  );

  // ── Conversion (7 states → 1) ─────────────────────────────────────────────

  // 2. Desactivamos la petición de conversiones para aeronáuticos si no es consumible
  const { data: aeroConversions, isLoading: isAeroConversionLoading } =
    useGetConversionByConsmable(
      itemCategory === "consumable" ? convState.articleId : null,
      selectedCompany?.slug,
    );

  const { data: genConversions, isLoading: isGenConversionLoading } =
    useGetConversionByGeneralArticle(
      convState.generalArticleId,
      selectedCompany?.slug,
    );

  const activeConversions =
    convState.target === "general" ? genConversions : aeroConversions;
  const isActiveConversionLoading =
    convState.target === "general"
      ? isGenConversionLoading
      : isAeroConversionLoading;

  // Unidad en la que queda la cantidad tras convertir: la del artículo activo.
  const activeBaseUnitLabel = useMemo(() => {
    if (convState.target === "general" && convState.generalArticleId != null) {
      return genById.get(convState.generalArticleId)?.general_primary_unit
        ?.label;
    }
    if (convState.target === "aero" && convState.articleId != null) {
      return aeroById.get(convState.articleId)?.unit ?? undefined;
    }
    return undefined;
  }, [
    convState.target,
    convState.generalArticleId,
    convState.articleId,
    genById,
    aeroById,
  ]);

  const closeConversion = useCallback(() => setConvState(CONV_INITIAL), []);

  const openConversionForAero = useCallback(
    (index: number, fieldId: string, articleId: number) => {
      // Si no es consumible, no abrimos el dialog de conversión
      if (itemCategory !== "consumable") return;

      setConvState({
        target: "aero",
        rowFieldId: fieldId,
        rowIndex: index,
        articleId,
        generalArticleId: null,
        selected: null,
        input: "",
      });
    },
    [itemCategory],
  );

  const openConversionForGeneral = useCallback(
    (index: number, fieldId: string, generalArticleId: number) => {
      setConvState({
        target: "general",
        rowFieldId: fieldId,
        rowIndex: index,
        generalArticleId,
        articleId: null,
        selected: null,
        input: "",
      });
    },
    [],
  );

  const applyConversion = useCallback(() => {
    const {
      rowIndex,
      rowFieldId,
      target,
      articleId,
      generalArticleId,
      selected,
      input,
    } = convState;
    if (
      rowIndex == null ||
      rowFieldId == null ||
      !target ||
      !selected ||
      !input
    )
      return;

    // La cantidad viaja en la unidad elegida y el backend la convierte con
    // el factor del artículo: convertir también aquí la aplicaría dos veces.
    const captured = parseFloat(input) || 0;
    const unitId = selected?.unit?.id ?? null;
    const unitLabel = selected?.unit?.label ?? "";
    if (unitId == null) return;

    const conv: RowConversion = {
      unitId,
      unitLabel,
      factor: selected.base_per_unit,
      baseLabel: activeBaseUnitLabel ?? "",
    };

    const isAero = target === "aero" && articleId != null;
    if (!isAero && generalArticleId == null) return;

    const key = isAero ? aeroKey(rowFieldId) : genKey(rowFieldId);
    const max = isAero ? getAeroMax(articleId!) : getGenMax(generalArticleId!);
    const adjusted = validateAndClamp(key, String(captured), max, conv);
    const qty = parseFloat(adjusted) || 0;

    setQtyByKey((p) => ({ ...p, [key]: adjusted }));
    setConvByKey((p) => ({ ...p, [key]: conv }));
    if (isAero) {
      setValue(`aeronautical_articles.${rowIndex}.quantity`, qty);
      setValue(`aeronautical_articles.${rowIndex}.unit_id`, unitId);
    } else {
      setValue(`general_articles.${rowIndex}.quantity`, qty);
      setValue(`general_articles.${rowIndex}.unit_id`, unitId);
    }
    setConvState((p) => ({ ...p, input: "" }));
  }, [
    convState,
    getAeroMax,
    getGenMax,
    setValue,
    validateAndClamp,
    activeBaseUnitLabel,
  ]);

  // ── Article add/remove ────────────────────────────────────────────────────

  const removeAeroRow = useCallback(
    (index: number, fieldId: string) => {
      aeroFA.remove(index);
      clearRowState(aeroKey(fieldId));
      if (convState.target === "aero" && convState.rowFieldId === fieldId)
        closeConversion();
    },
    [aeroFA, clearRowState, convState, closeConversion],
  );

  const removeGenRow = useCallback(
    (index: number, fieldId: string) => {
      genFA.remove(index);
      clearRowState(genKey(fieldId));
      if (convState.target === "general" && convState.rowFieldId === fieldId)
        closeConversion();
    },
    [genFA, clearRowState, convState, closeConversion],
  );

  const handleAddAeronautical = useCallback(
    (article: Article, batchId?: number) => {
      if (!article?.id) return;
      const id = Number(article.id);
      if (aeroSelectedSet.has(id)) {
        const idx = watchedAero.findIndex((x) => Number(x.article_id) === id);
        if (idx >= 0 && aeroFA.fields[idx])
          removeAeroRow(idx, aeroFA.fields[idx].id);
        setOpenAdd(false);
        return;
      }
      aeroFA.append({
        article_id: id,
        // Una herramienta es una unidad: no se captura cantidad.
        quantity: isTool ? 1 : 0,
        serial: article.serial ?? null,
        batch_id: batchId,
      });
      if (!isTool && article.unit !== "u") setValue("unit", "litros");
      setOpenAdd(false);
    },
    [aeroSelectedSet, watchedAero, aeroFA, removeAeroRow, setValue, isTool],
  );

  const handleAddGeneral = useCallback(
    (ga: GeneralArticle) => {
      if (!ga?.id) return;
      const id = Number(ga.id);
      if (genSelectedSet.has(id)) {
        const idx = watchedGen.findIndex(
          (x) => Number(x.general_article_id) === id,
        );
        if (idx >= 0 && genFA.fields[idx])
          removeGenRow(idx, genFA.fields[idx].id);
        setOpenAdd(false);
        return;
      }
      genFA.append({ general_article_id: id, quantity: 0 });
      setOpenAdd(false);
    },
    [genSelectedSet, watchedGen, genFA, removeGenRow],
  );

  // Elegir un artículo individual desde el selector: crea la fila del artículo
  // si no existe y lo suma a ella, o lo quita si ya estaba. El selector sigue
  // abierto para poder elegir varios.
  const handleToggleGeneralIndividual = useCallback(
    (ga: GeneralArticle, individualId: number) => {
      if (!ga?.id) return;
      const id = Number(ga.id);
      const idx = watchedGen.findIndex(
        (x) => Number(x.general_article_id) === id,
      );

      if (idx < 0) {
        genFA.append({
          general_article_id: id,
          quantity: 1,
          individual_ids: [individualId],
        });
        return;
      }

      const current = watchedGen[idx].individual_ids ?? [];
      const next = current.includes(individualId)
        ? current.filter((value) => value !== individualId)
        : [...current, individualId];

      if (genFA.fields[idx]) setIndividualsGen(idx, genFA.fields[idx].id, next);
    },
    [watchedGen, genFA, setIndividualsGen],
  );

  // ── Cajas de herramientas ─────────────────────────────────────────────────

  const toolBoxIdsRaw = useWatch({ control, name: "tool_box_ids" });
  const toolBoxIds = useMemo(() => toolBoxIdsRaw ?? [], [toolBoxIdsRaw]);
  const toolBoxSelectedSet = useMemo(() => new Set(toolBoxIds), [toolBoxIds]);
  const selectedToolBoxes = useMemo(
    () => toolBoxes.filter((box) => toolBoxSelectedSet.has(box.id)),
    [toolBoxes, toolBoxSelectedSet],
  );

  const handleToggleToolBox = useCallback(
    (box: ToolBox) => {
      if (toolBoxSelectedSet.has(box.id)) {
        setValue(
          "tool_box_ids",
          toolBoxIds.filter((id) => id !== box.id),
        );
        return;
      }

      // Una caja con miembros fuera igual puede salir: sale lo que está y lo
      // demás sigue con quien lo tiene. Solo no hay nada que sacar si no queda
      // ninguno dentro.
      if (toolBoxAvailability(box).inside === 0) {
        toast.error("No hay nada que sacar", {
          description: `Todo lo de ${box.name} ya está fuera del almacén.`,
        });
        return;
      }

      // Lo que sale con la caja no puede pedirse también por su cuenta.
      const memberIndividuals = new Set(
        (box.individuals ?? []).map((i) => i.id),
      );
      const memberTools = new Set(
        (box.tool ?? []).map((t) => Number(t.article?.id)),
      );
      const clash =
        watchedGen.some((row) =>
          (row.individual_ids ?? []).some((id) => memberIndividuals.has(id)),
        ) || watchedAero.some((row) => memberTools.has(Number(row.article_id)));
      if (clash) {
        toast.error("Ya eligió parte de esa caja", {
          description: `Quite de la lista lo que ya eligió de ${box.name}: sale con la caja.`,
        });
        return;
      }

      setValue("tool_box_ids", [...toolBoxIds, box.id]);
      setOpenAdd(false);
    },
    [toolBoxSelectedSet, toolBoxIds, watchedGen, watchedAero, setValue],
  );

  const removeToolBox = useCallback(
    (id: number) =>
      setValue(
        "tool_box_ids",
        toolBoxIds.filter((value) => value !== id),
      ),
    [toolBoxIds, setValue],
  );

  // ── rerender-move-effect-to-event: dispatch type reset ────────────────────

  const handleDispatchTypeChange = useCallback(
    (value: string, fieldOnChange: (v: string) => void) => {
      fieldOnChange(value);
      if (value !== "department") {
        setValue("department_id", "");
        setSelectedDepartment(null);
      }
      if (value !== "aircraft") setValue("aircraft_id", "");
      if (value === "department" || value === "other_company") {
        setValue("work_order", "");
      }
      if (value !== "other_company") {
        setValue("authorized_employee_id", "");
        setValue("destination_company_slug", "");
        setValue("destination_department_id", "");
      }
      if (value !== "third_party") {
        setValue("third_party_id", "");
        setOpenThirdParty(false);
      }
      if (value !== "location") {
        setValue("destination_location_id", "");
        setLocationMode("loan");
      }
      if (
        value !== "aircraft" &&
        value !== "department" &&
        value !== "location"
      ) {
        setValue("requested_by", "");
        setOpenEmployee(false);
      }
    },
    [setValue],
  );

  // ── Validation ────────────────────────────────────────────────────────────

  const hasBlockingQtyError = useMemo(
    () => Object.values(msgByKey).some((m) => m?.level === "error"),
    [msgByKey],
  );

  const hasInvalidQty = useMemo(() => {
    // Una fila dimensional no tiene cantidad: lo que la completa es el
    // trazo (de qué pieza sale y con qué medidas). Exigirle un `quantity`
    // dejaba el botón de guardar muerto sin explicar por qué. Vale igual
    // para consumibles y para generales: los dos pueden dimensionarse.
    const rowInvalid = (key: string) => {
      const cut = cutByKey[key];
      if (cut) return !isCutComplete(cut);
      return (parseQuantity(qtyByKey[key] ?? "") ?? 0) <= 0;
    };

    return (
      // Una herramienta es una unidad: su fila no captura cantidad.
      (!isTool && aeroFA.fields.some((f) => rowInvalid(aeroKey(f.id)))) ||
      genFA.fields.some((f) => rowInvalid(genKey(f.id)))
    );
  }, [aeroFA.fields, genFA.fields, qtyByKey, cutByKey, isTool]);

  // ── Submit ────────────────────────────────────────────────────────────────

  const onSubmit = async (data: FormSchemaType) => {
    // Un trazo sale de UNA lámina concreta de este almacén: al otro lado no
    // hay una pieza equivalente a la que sumarle el retazo. El backend lo
    // rechaza con 422; avisarlo aquí evita perder lo ya capturado.
    if (data.dispatch_type === "location") {
      const cutKey = [
        ...aeroFA.fields.map((field) => aeroKey(field.id)),
        ...genFA.fields.map((field) => genKey(field.id)),
      ].find((key) => cutByKey[key]);

      if (cutKey) {
        setRowMsg(cutKey, {
          msg: "Un trazo cortado no puede trasladarse a otra sede",
          level: "error",
        });
        return;
      }
    }

    // `quantity` viaja en la unidad de la fila y el disponible está en base:
    // sin aplicar el factor, 900 mL se compararía contra 3 GALON.
    for (let i = 0; i < data.aeronautical_articles.length; i++) {
      const item = data.aeronautical_articles[i];
      const key = aeroFA.fields[i]?.id ? aeroKey(aeroFA.fields[i].id) : null;

      // Un trazo no se compara contra el stock escalar: su límite es el
      // saldo de la pieza de la que sale, y eso lo valida el backend.
      const draft = key ? cutByKey[key] : undefined;
      if (draft) {
        if (!isCutComplete(draft)) {
          if (key)
            setRowMsg(key, {
              msg: "Indique la pieza y las medidas del trazo",
              level: "error",
            });
          return;
        }
        continue;
      }

      const max = getAeroMax(item.article_id);
      const conv = key ? convByKey[key] : undefined;
      const inBase = Number(
        (item.quantity * (conv?.factor ?? 1)).toFixed(CONVERSION_PRECISION),
      );
      if (item.quantity <= 0) {
        if (key)
          setRowMsg(key, {
            msg: "La cantidad debe ser mayor a 0",
            level: "error",
          });
        return;
      }
      if (max > 0 && inBase > max) {
        if (key)
          setRowMsg(key, {
            msg: `No puede exceder el disponible (${max}${conv?.baseLabel ? ` ${conv.baseLabel}` : ""})`,
            level: "error",
          });
        return;
      }
    }
    for (let i = 0; i < data.general_articles.length; i++) {
      const item = data.general_articles[i];
      const key = genFA.fields[i]?.id ? genKey(genFA.fields[i].id) : null;

      // Un trazo no se compara contra el stock escalar: su límite es el
      // saldo de la pieza de la que sale, y eso lo valida el backend, que
      // es el único que lo conoce sin condiciones de carrera.
      const draft = key ? cutByKey[key] : undefined;
      if (draft) {
        if (!isCutComplete(draft)) {
          if (key)
            setRowMsg(key, {
              msg: "Indique la pieza y las medidas del trazo",
              level: "error",
            });
          return;
        }
        continue;
      }

      const max = getGenMax(item.general_article_id);
      const conv = key ? convByKey[key] : undefined;
      const pickedCount = item.individual_ids?.length ?? 0;
      if (pickedCount > 0 && (conv || item.quantity < pickedCount)) {
        if (key)
          setRowMsg(key, {
            msg: conv
              ? "Con identificados la salida va en la unidad base"
              : `La cantidad no cubre los ${pickedCount} identificados elegidos`,
            level: "error",
          });
        return;
      }
      const inBase = Number(
        (item.quantity * (conv?.factor ?? 1)).toFixed(CONVERSION_PRECISION),
      );
      if (item.quantity <= 0) {
        if (key)
          setRowMsg(key, {
            msg: "La cantidad debe ser mayor a 0",
            level: "error",
          });
        return;
      }
      if (max > 0 && inBase > max) {
        if (key)
          setRowMsg(key, {
            msg: `No puede exceder el disponible (${max}${conv?.baseLabel ? ` ${conv.baseLabel}` : ""})`,
            level: "error",
          });
        return;
      }
    }
    if (hasBlockingQtyError) return;

    // Sin registro extemporáneo no se manda fecha: el backend la sella con el
    // momento real de creación. La bandera viaja aparte para que allá se vuelva
    // a verificar el rol en vez de confiar en que llegue o no la fecha.
    const isBackdated =
      canBackdate && data.is_backdated && !!data.submission_date;

    // La evidencia se guarda contra la fila del formulario (su fieldId),
    // pero el backend solo conoce la POSICIÓN en el array que recibe: se
    // reindexa aquí, que es donde ambas cosas se conocen a la vez.
    const evidences: Record<string, File[]> = {};

    aeroFA.fields.forEach((field, index) => {
      const files = evidenceByKey[aeroKey(field.id)];
      if (files?.length) evidences[`aero:${index}`] = files;
    });

    genFA.fields.forEach((field, index) => {
      const files = evidenceByKey[genKey(field.id)];
      if (files?.length) evidences[`general:${index}`] = files;
    });

    // PHP descarta en silencio los archivos que pasen de `max_file_uploads`
    // (20 por defecto): la salida se guardaría con menos fotos de las que
    // el usuario adjuntó, sin error alguno. Se corta antes de enviar.
    const totalFiles = Object.values(evidences).reduce(
      (sum, files) => sum + files.length,
      0,
    );

    if (totalFiles > MAX_EVIDENCE_FILES_PER_REQUEST) {
      toast.error("¡Ops! Demasiadas evidencias", {
        description: `Adjuntó ${totalFiles} imágenes y el servidor admite ${MAX_EVIDENCE_FILES_PER_REQUEST} por envío. Quite algunas y vuelva a intentar.`,
      });
      return;
    }

    let failed = false;

    await createDispatchRequest
      .mutateAsync({
        endpoint: isTool ? "tool-dispatch-order" : "dispatch-order",
        data: {
          ...data,
          evidences,
          created_by: user!.username,
          is_backdated: isBackdated,
          submission_date: isBackdated
            ? format(data.submission_date!, "yyyy-MM-dd")
            : undefined,
          category: BACKEND_CATEGORY[itemCategory],
          status: "APPROVED",
          approved_by: user?.employee?.[0]?.dni,
          delivered_by: user?.employee?.[0]?.dni,
          user_id: Number(user!.id),
          aircraft_id:
            data.dispatch_type === "aircraft" ? data.aircraft_id : undefined,
          department_id:
            data.dispatch_type === "department"
              ? data.department_id
              : undefined,
          // Salida a otra empresa: el departamento destino viaja en
          // destination_department_id (el backend decide si es el propio).
          authorized_employee_id:
            data.dispatch_type === "other_company"
              ? data.authorized_employee_id
              : undefined,
          destination_company_slug:
            data.dispatch_type === "other_company"
              ? data.destination_company_slug
              : undefined,
          destination_department_id:
            data.dispatch_type === "other_company"
              ? data.destination_department_id
              : undefined,
          // Con sede destino: en herramientas puede ser préstamo (conserva
          // almacén y espera devolución) o traslado definitivo con acuse.
          destination_location_id:
            data.dispatch_type === "location" &&
            !(isTool && locationMode === "loan")
              ? data.destination_location_id
              : undefined,
          loan_location_id:
            data.dispatch_type === "location" &&
            isTool &&
            locationMode === "loan"
              ? data.destination_location_id
              : undefined,
        },
        company: selectedCompany!.slug,
      })
      .catch((error: any) => {
        failed = true;

        // El toast del action ya avisa qué pasó; esto señala EN QUÉ campo.
        // Solo los que el formulario dibuja: un setError sobre un nombre
        // que no existe (created_by, user_id, aeronautical_articles.0.…)
        // queda en formState sin que nada lo muestre y bloquea el reenvío
        // de forma invisible, porque handleSubmit no lo revalida.
        const fieldErrors = error?.response?.data?.errors;

        if (fieldErrors) {
          for (const [name, messages] of Object.entries(fieldErrors)) {
            const targetField =
              name === "loan_location_id" ? "destination_location_id" : name;
            if (!SERVER_ERROR_FIELDS.has(targetField)) continue;

            const message = Array.isArray(messages)
              ? messages[0]
              : String(messages);
            form.setError(targetField as keyof FormSchemaType, {
              type: "server",
              message,
            });
          }
        }
      });

    // El diálogo solo se cierra si la salida se creó: al fallar hay que
    // dejar en pantalla lo capturado para corregirlo.
    if (failed) return;

    onClose();
  };

  return {
    form,
    user,
    onSubmit,
    createDispatchRequest,
    // open states
    openAdd,
    setOpenAdd,
    addTab,
    setAddTab,
    openEmployee,
    setOpenEmployee,
    openThirdParty,
    setOpenThirdParty,
    selectedDepartment,
    setSelectedDepartment,
    // data queries
    allDepartments,
    isDepartmentsLoading,
    aircrafts,
    isAircraftsLoading,
    authorizedEmployees,
    isAuthorizedEmployeesLoading,
    selectedAuthorized,
    selectedCompany,
    foreignDestinationSlug,
    destinationCompanies,
    isDestinationCompaniesLoading,
    destinationCompanyName,
    loanDepartments,
    isLoanDepartmentsLoading,
    thirdParties,
    isThirdPartiesLoading,
    transferLocations,
    isLocationsLoading,
    batches,
    isBatchesLoading,
    employees,
    employeesLoading,
    hardwareArticles,
    isHardwareLoading,
    // derived
    locationMode,
    setLocationMode,
    dispatchType,
    internalReceiverRequired,
    selectedThirdParty,
    groupedThirdParties,
    // field arrays
    aeroFA,
    genFA,
    watchedAero,
    watchedGen,
    aeroSelectedSet,
    genSelectedSet,
    genIndividualSet,
    aeroById,
    genById,
    aeroBatchNameById,
    getAeroMax,
    getGenMax,
    // qty state
    qtyByKey,
    setQtyByKey,
    msgByKey,
    convByKey,
    // dimensional cuts
    cutByKey,
    updateCut,
    updateAeroCut,
    // evidencias de entrega (opcionales)
    evidenceByKey,
    setEvidence,
    // qty handlers
    commitAeroQty,
    commitGenQty,
    setToMaxAero,
    setToMaxGen,
    setQuantityAero,
    setQuantityGen,
    setIndividualsGen,
    // conversion
    convState,
    setConvState,
    activeConversions,
    isActiveConversionLoading,
    activeBaseUnitLabel,
    closeConversion,
    openConversionForAero,
    openConversionForGeneral,
    applyConversion,
    // article handlers
    handleAddAeronautical,
    handleAddGeneral,
    handleToggleGeneralIndividual,
    toolBoxes,
    isToolBoxesLoading,
    toolBoxSelectedSet,
    selectedToolBoxes,
    handleToggleToolBox,
    removeToolBox,
    removeAeroRow,
    removeGenRow,
    handleDispatchTypeChange,
    hasBlockingQtyError,
    hasInvalidQty,
    canBackdate,
    aeronauticalCount: aeroFA.fields.length,
    generalCount: genFA.fields.length,
    disabledAdd: isBatchesLoading || isHardwareLoading,

    // 4. Exportamos variables útiles para que la UI sepa cómo comportarse
    itemCategory,
    needsConversion: itemCategory === "consumable",
    isTool,
  };
}
