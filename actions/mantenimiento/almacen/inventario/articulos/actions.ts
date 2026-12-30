import axiosInstance from "@/lib/axios";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  ArticleDocumentRequirementSummary,
  ComponentArticle,
  ConsumableArticle,
  ToolArticle,
} from "@/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { notifyError } from "@/lib/notify-error";

interface ArticleData {
  serial?: string | string[];
  part_number: string;
  lot_number?: string;
  alternative_part_number?: string[];
  is_pma?: boolean;
  oem_part_number?: string | null;
  pma_part_numbers?: string[];
  description?: string;
  batch_name?: string;
  zone?: string;
  status?: string;
  calibration_date?: string;
  calibration_interval_days?: string;
  manufacturer_id?: number | string;
  condition_id?: number | string;
  batch_id: string;
  is_special?: boolean;
  expiration_date?: string;
  quantity?: string | number;
  fabrication_date?: string;
  calendar_date?: string;
  image?: File | string;
  /** Equivalencias del artículo: { unit_id, direction, value }. */
  conversions?: { unit_id: number; direction: string; value: number }[];
  primary_unit_id?: number;
  life_limit_part_calendar?: string;
  life_limit_part_hours?: string | number;
  life_limit_part_cycles?: string | number;
  inspector?: string;
  inspect_date?: string;
  reception_date?: string;
  hard_time_calendar?: string;
  hard_time_hours?: string | number;
  hard_time_cycles?: string | number;
  ata_code?: string;
}

interface SendToQuarantinePayload {
  article_id: number;
  reason: string;
  quarantine_entry_date: string;
  quarantine_exit_date?: string;
  /** Username del inspector que retiene; el backend lo exige y lo valida contra master. */
  inspector: string;
}

type CheckResult = "PASS" | "FAIL" | "NA";

/**
 * Selección de documentación de un artículo: tipo de documento esperado
 * (crea el ArticleDocumentRequirement) y, opcionalmente, el archivo a
 * consignar y/o la constancia de recepción física (crea el ArticleDocument).
 */
export interface ArticleDocumentSelection {
  typeId: number;
  file?: File;
  isPhysical?: boolean;
  isUnavailable?: boolean;
  unavailableReason?: string;
  /**
   * Id del requerimiento ya existente al que pertenece esta selección
   * (modo edición: el tipo ya estaba consignado o pendiente). Si no viene,
   * se asume que el requerimiento aún no existe y hay que crearlo.
   */
  requirementId?: number;
  /**
   * Id del documento consignado que debe eliminarse antes de subir el
   * nuevo archivo (reemplazo explícito de un documento ya existente).
   */
  replaceDocumentId?: number;
}

/**
 * Invalida todo lo que depende de la documentación de un artículo: los
 * listados, el detalle que precarga el formulario de edición (`article`) y el
 * checklist que carga el diálogo de documentación.
 */
const invalidateArticleDocuments = (
  queryClient: ReturnType<typeof useQueryClient>,
) => {
  queryClient.invalidateQueries({ queryKey: ["articles"] });
  queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
  queryClient.invalidateQueries({ queryKey: ["article"] });
  queryClient.invalidateQueries({
    queryKey: ["article-document-requirements"],
  });
};

/**
 * Precarga la selección documental a partir de los requerimientos ya
 * registrados del artículo (modo edición). Los que tienen documento consignado
 * llevan su requirementId, que es lo que permite al selector mostrar el estado
 * real (preview + reemplazar) en vez de un input vacío.
 */
export const buildDocumentSelectionFromArticle = (
  article?: { document_requirements?: ArticleDocumentRequirementSummary[] },
  /**
   * Selección actual del formulario. El archivo adjunto vive solo en memoria
   * y el servidor todavía no lo conoce: sin conservarlo, un refetch mientras
   * el usuario tenía un archivo elegido lo descartaba en silencio y el submit
   * no subía nada.
   */
  current: ArticleDocumentSelection[] = [],
): ArticleDocumentSelection[] => {
  const pendingByTypeId = new Map(
    current
      .filter(
        (doc) =>
          doc.file ||
          doc.isPhysical ||
          doc.isUnavailable ||
          doc.replaceDocumentId,
      )
      .map((doc) => [doc.typeId, doc]),
  );

  const fromArticle = (article?.document_requirements ?? [])
    .filter((req) => typeof req.document_type?.id === "number")
    .map((req) => {
      const typeId = req.document_type!.id;
      const pending = pendingByTypeId.get(typeId);
      pendingByTypeId.delete(typeId);

      return {
        ...pending,
        typeId,
        requirementId: req.documents.length > 0 ? req.id : undefined,
      };
    });

  // Tipos que el usuario agregó y que el artículo aún no tiene registrados.
  return [...fromArticle, ...Array.from(pendingByTypeId.values())];
};

/**
 * ¿La selección documental cambió respecto a lo que el artículo ya tenía?
 * Los documentos viven fuera de react-hook-form, así que `formState.isDirty`
 * no los ve: sin esto, adjuntar un archivo no habilita el botón de guardar.
 */
export const isDocumentSelectionDirty = (
  current: ArticleDocumentSelection[],
  initial: ArticleDocumentSelection[],
): boolean => {
  if (
    current.some(
      (doc) =>
        doc.file ||
        doc.isPhysical ||
        doc.isUnavailable ||
        doc.replaceDocumentId,
    )
  ) {
    return true;
  }

  if (current.length !== initial.length) return true;

  const initialTypeIds = new Set(initial.map((doc) => doc.typeId));

  return current.some((doc) => !initialTypeIds.has(doc.typeId));
};

/**
 * Extrae los ids de los artículos creados de la respuesta de POST /article.
 * El backend devuelve un array (o un objeto único para consumibles ya
 * existentes) con la forma { Article: { article: { id, ... }, ... }, ... }.
 */
export const extractCreatedArticleIds = (responseData: any): number[] => {
  const items = Array.isArray(responseData) ? responseData : [responseData];

  return items
    .map((item) => item?.Article?.article?.id)
    .filter((id): id is number => typeof id === "number");
};

const serializeFormValue = (value: unknown) => {
  if (value instanceof Date) {
    return format(value, "yyyy-MM-dd");
  }

  // El "false" de un boolean es un string no vacío, y PHP lo lee como true:
  // un checkbox desmarcado activaba la rama contraria en el backend.
  if (typeof value === "boolean") {
    return value ? "1" : "0";
  }

  return value?.toString() ?? "";
};

/**
 * Vuelca el payload del artículo en un FormData.
 *
 * Multipart solo transporta strings y File, así que los objetos y los arrays
 * de objetos (`dimension`, `conversions`) van como JSON en un campo plano —el
 * backend los decodifica en prepareForValidation—. Sin esto caían en
 * `toString()` y llegaban como "[object Object]", que el backend rechazaba con
 * un 422 sin mensaje visible.
 */
const appendArticleFormData = (
  formData: FormData,
  data: Record<string, any>,
) => {
  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    if (value instanceof File) {
      formData.append(key, value);
      return;
    }

    if (value instanceof Date) {
      formData.append(key, serializeFormValue(value));
      return;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        // Permite limpiar arreglos de P/N en edición: sin este marcador
        // FormData omitiría la clave y el backend conservaría el valor previo.
        if (key === "alternative_part_number" || key === "pma_part_numbers") {
          formData.append(key, "[]");
        }
        return;
      }
      if (value.some((item) => typeof item === "object" && item !== null)) {
        formData.append(key, JSON.stringify(value));
      } else {
        value.forEach((item) =>
          formData.append(`${key}[]`, serializeFormValue(item)),
        );
      }
      return;
    }

    if (typeof value === "object") {
      formData.append(key, JSON.stringify(value));
      return;
    }

    formData.append(key, serializeFormValue(value));
  });

  return formData;
};

export type IncomingCheck = {
  check_id: number;
  result: CheckResult;
  observation: string | null;
};

export type IncomingPayload = {
  warehouse_id: number;
  purchase_order_code: string;
  purchase_order_id: string | null;
  inspection_date: string;
  items: {
    article_id: number;
    serial: string;
    quantity: number;
    checks: IncomingCheck[];
  }[];
};

export const useCreateArticle = () => {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationKey: ["articles"],
    mutationFn: async ({
      data,
      company,
    }: {
      company: string;
      data: ArticleData;
    }) => {
      // Va en multipart por la imagen del artículo.
      const formData = appendArticleFormData(new FormData(), data);

      return await axiosInstance.post(`/${company}/article`, formData);
    },
    onSuccess: (_, data) => {
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({
        queryKey: ["articles", data.company, data.data.status],
      });
      toast.success("¡Creado!", {
        description: `El articulo ha sido creado correctamente.`,
      });
    },
    onError: (error) => {
      notifyError(error, { action: "crear el artículo" });
      console.log(error);
    },
  });

  return {
    createArticle: createMutation,
  };
};

export const useCreateToReviewArticle = () => {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationKey: ["articles"],
    mutationFn: async ({
      data,
      company,
    }: {
      company: string;
      data: ConsumableArticle | ComponentArticle | ToolArticle;
    }) => {
      const formData = appendArticleFormData(new FormData(), data);

      await axiosInstance.post(`/${company}/article`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["in-review-articles"] });
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      toast.success("¡Registrado!", {
        description: `El articulo ha sido registrado correctamente.`,
      });
    },
    onError: (error) => {
      notifyError(error, { action: "crear el artículo" });
      console.log(error);
    },
  });

  return {
    createArticle: createMutation,
  };
};

/**
 * Declara qué tipos de documento exige un artículo, sin cargar archivos.
 *
 * Separado del formulario de edición porque responde a otra pregunta: no es
 * "corrige los datos del artículo" sino "di qué papeles le corresponden", que es
 * lo único que hace falta para que compras pueda ir a buscarlos. El endpoint es
 * aditivo, así que solo se envían los tipos nuevos.
 */
export const useAssignArticleDocumentRequirements = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      company,
      articleId,
      documentTypeIds,
    }: {
      company: string;
      articleId: number;
      documentTypeIds: number[];
    }) => {
      const { data } = await axiosInstance.post(
        `/${company}/articles/${articleId}/document-requirements`,
        { document_type_ids: documentTypeIds },
      );

      // Los requerimientos creados, para poder consignarles el soporte que se
      // indicó al declararlos.
      return data.Requirements as {
        id: number;
        article_document_type_id: number;
      }[];
    },
    onSuccess: (_data, variables) => {
      invalidateArticleDocuments(queryClient);

      const count = variables.documentTypeIds.length;

      toast.success("Documentación indicada", {
        description:
          count === 1
            ? "Se registró el documento requerido. Compras ya puede conseguirlo."
            : `Se registraron ${count} documentos requeridos. Compras ya puede conseguirlos.`,
      });
    },
    onError: (error: any) => {
      notifyError(error, { action: "registrar la documentación requerida" });
    },
  });

  return { assignArticleDocumentRequirements: mutation };
};

/**
 * Sincroniza los requerimientos del artículo con la selección del formulario:
 * elimina de la BD los tipos que el usuario quitó (o todos, si desmarcó la
 * casilla de documentación). Sin esto el requerimiento sobrevive y al reabrir
 * el formulario la casilla vuelve a marcarse sola.
 */
export const useSyncArticleDocumentRequirements = () => {
  const queryClient = useQueryClient();

  const syncMutation = useMutation({
    mutationKey: ["article-documents"],
    mutationFn: async ({
      company,
      keptTypeIds,
      existingRequirements,
    }: {
      company: string;
      /** Tipos que deben permanecer; el resto se elimina. */
      keptTypeIds: number[];
      existingRequirements: ArticleDocumentRequirementSummary[];
    }) => {
      const kept = new Set(keptTypeIds);

      const removable = existingRequirements.filter(
        (req) =>
          typeof req.document_type?.id === "number" &&
          !kept.has(req.document_type.id),
      );

      for (const requirement of removable) {
        await axiosInstance.delete(
          `/${company}/article-document-requirements/${requirement.id}`,
        );
      }
    },
    onSuccess: () => {
      invalidateArticleDocuments(queryClient);
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar la documentación esperada" });
      console.log(error);
    },
  });

  return {
    syncArticleDocumentRequirements: syncMutation,
  };
};

export const useUploadArticleDocuments = () => {
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationKey: ["article-documents"],
    mutationFn: async ({
      company,
      articleId,
      documents,
    }: {
      company: string;
      articleId: number;
      documents: ArticleDocumentSelection[];
    }) => {
      if (documents.length === 0) return;

      // Dos pasos obligados: primero se declaran los tipos esperados y de
      // ahí salen los requirements, contra los que se sube cada archivo.
      // Un tipo sin archivo queda como pendiente, que es lo que se audita.
      const { data } = await axiosInstance.post(
        `/${company}/articles/${articleId}/document-requirements`,
        { document_type_ids: documents.map((doc) => doc.typeId) },
      );

      // SQL Server devuelve las llaves foráneas como texto ("4"), así que
      // se comparan como número para no perder el requerimiento.
      const requirements: {
        id: number;
        article_document_type_id: number | string;
      }[] = data?.Requirements ?? [];

      for (const doc of documents) {
        if (!doc.file && !doc.isPhysical && !doc.isUnavailable) continue;

        const requirement = requirements.find(
          (req) => Number(req.article_document_type_id) === doc.typeId,
        );

        if (!requirement) {
          throw new Error(
            `No se pudo registrar el documento "${doc.typeId}": el requerimiento no fue creado en el servidor.`,
          );
        }

        const formData = new FormData();
        if (doc.isUnavailable) {
          formData.append("is_physical", "0");
          formData.append("is_unavailable", "1");
          formData.append(
            "unavailable_reason",
            (doc.unavailableReason ?? "").trim(),
          );
        } else {
          if (doc.file) {
            formData.append("file", doc.file);
          }
          formData.append("is_physical", doc.isPhysical ? "1" : "0");
          formData.append("is_unavailable", "0");
        }

        await axiosInstance.post(
          `/${company}/article-document-requirements/${requirement.id}/documents`,
          formData,
        );

        // El anterior se borra recién cuando el nuevo quedó consignado:
        // al revés, una subida fallida dejaba al artículo sin ninguno.
        if (doc.replaceDocumentId) {
          await axiosInstance.delete(
            `/${company}/article-documents/${doc.replaceDocumentId}`,
          );
        }
      }
    },
    onSuccess: () => {
      invalidateArticleDocuments(queryClient);
    },
    onError: (error) => {
      // El 413 lo corta el servidor antes de que Laravel valide nada: solo aquí
      // se sabe cuál es el límite de un documento.
      notifyError(error, {
        action: "guardar la documentación del artículo",
        messages: {
          tooLarge:
            "El archivo es demasiado grande. El máximo permitido es 10 MB.",
        },
      });
    },
  });

  return {
    uploadArticleDocuments: uploadMutation,
  };
};

/**
 * Consignación de un requerimiento documental ya existente
 * (ArticleDocumentRequirement): archivo y/o constancia de recepción física.
 */
export interface RequirementConsignment {
  requirementId: number;
  file?: File;
  isPhysical?: boolean;
  isUnavailable?: boolean;
  unavailableReason?: string;
}

export const useConsignRequirementDocuments = () => {
  const queryClient = useQueryClient();

  const consignMutation = useMutation({
    mutationKey: ["article-documents"],
    mutationFn: async ({
      company,
      consignments,
    }: {
      company: string;
      consignments: RequirementConsignment[];
    }) => {
      for (const consignment of consignments) {
        if (
          !consignment.file &&
          !consignment.isPhysical &&
          !consignment.isUnavailable
        ) {
          continue;
        }

        const formData = new FormData();
        if (consignment.isUnavailable) {
          formData.append("is_physical", "0");
          formData.append("is_unavailable", "1");
          formData.append(
            "unavailable_reason",
            (consignment.unavailableReason ?? "").trim(),
          );
        } else {
          if (consignment.file) {
            formData.append("file", consignment.file);
          }
          formData.append("is_physical", consignment.isPhysical ? "1" : "0");
          formData.append("is_unavailable", "0");
        }

        await axiosInstance.post(
          `/${company}/article-document-requirements/${consignment.requirementId}/documents`,
          formData,
        );
      }
    },
    onSuccess: () => {
      invalidateArticleDocuments(queryClient);
    },
    onError: (error) => {
      notifyError(error, { action: "consignar la documentación del artículo" });
      console.log(error);
    },
  });

  return {
    consignRequirementDocuments: consignMutation,
  };
};

/**
 * Elimina un documento ya consignado (ArticleDocument), p. ej. antes de
 * reemplazarlo por uno nuevo.
 */
export const useDeleteArticleDocument = () => {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationKey: ["article-documents"],
    mutationFn: async ({
      company,
      documentId,
    }: {
      company: string;
      documentId: number;
    }) => {
      await axiosInstance.delete(`/${company}/article-documents/${documentId}`);
    },
    onSuccess: () => {
      invalidateArticleDocuments(queryClient);
    },
    onError: (error) => {
      notifyError(error, { action: "eliminar el documento consignado" });
      console.log(error);
    },
  });

  return {
    deleteArticleDocument: deleteMutation,
  };
};

export const useDeleteArticle = () => {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: async ({
      id,
      company,
    }: {
      id: number | string;
      company: string;
    }) => {
      await axiosInstance.delete(`/${company}/article/${id}`);
    },
    onSuccess: (_, data) => {
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.invalidateQueries({
        queryKey: ["warehouse-articles", data.company],
      });
      // queryClient.invalidateQueries({queryKey: ['warehouse-articles']})
      toast.success("¡Eliminado!", {
        description: `¡El articulo ha sido eliminado correctamente!`,
      });
    },
    onError: (e) => {
      notifyError(e, { action: "eliminar el articulo" });
    },
  });

  return {
    deleteArticle: deleteMutation,
  };
};

export const useUpdateArticleStatus = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();
  const updateArticleStatusMutation = useMutation({
    mutationKey: ["articles"],
    mutationFn: async ({
      id,
      ids,
      status,
      received_quantity,
    }: {
      id?: number;
      ids?: number[];
      status?: string;
      /** Solo al pasar un consumible a RECEPTION: lo que llegó realmente. */
      received_quantity?: number;
    }) => {
      if (ids && ids.length > 0) {
        await axiosInstance.put(
          `/${selectedCompany?.slug}/update-article-status`,
          { status, ids },
        );
        return;
      }

      if (id === undefined) {
        throw new Error("Debe proporcionar un id o una lista de ids");
      }

      await axiosInstance.put(
        `/${selectedCompany?.slug}/update-article-status/${id}`,
        received_quantity !== undefined
          ? { status, received_quantity }
          : { status },
      );
    },
    onSuccess: () => {
      const company = selectedCompany?.slug;

      queryClient.invalidateQueries({ queryKey: ["in-transit-articles"] });
      queryClient.invalidateQueries({ queryKey: ["in-reception-articles"] });
      queryClient.invalidateQueries({ queryKey: ["checking-articles"] });
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      // El cambio de estado deja un movimiento nuevo: la cronología ya no vale.
      queryClient.invalidateQueries({ queryKey: ["article-status-history"] });
      if (company) {
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "TRANSIT"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "RECEPTION"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "INCOMING"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "WAITING_FOR_FORMAT"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "WAITING_TO_LOCATE"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "QUARANTINE"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "PENDING_REINSPECTION"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "TO_DETERMINATE"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "STORED"],
        });
      }
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      toast.success("¡Actualizado!", {
        description: `El articulo ha sido actualizado correctamente.`,
      });
    },
    onError: (error: any) => {
      notifyError(error, { action: "actualizar el articulo" });
      console.log(error);
      // Un rechazo por chequeo de ingeniería pendiente significa que la fila
      // estaba desactualizada: se refresca para que muestre el estado real.
      if (error?.response?.data?.code === "ENGINEERING_CHECK_REQUIRED") {
        queryClient.invalidateQueries({ queryKey: ["articles"] });
      }
    },
  });
  return {
    updateArticleStatus: updateArticleStatusMutation,
  };
};

/**
 * Almacén avisa que un artículo no puede pasar a incoming por datos que solo
 * compras conoce: el número de orden y la documentación.
 *
 * Lo dispara una acción explícita y no un cambio de estado, porque el artículo
 * se queda quieto en recepción: sin este aviso la parada no le consta a nadie.
 */
export const useReportIncomingBlocked = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      id,
      reported_by,
    }: {
      id: number;
      reported_by?: string | null;
    }) => {
      const { data } = await axiosInstance.post(
        `/${selectedCompany?.slug}/articles/${id}/report-incoming-blocked`,
        { reported_by: reported_by || null },
      );

      return data;
    },
    onSuccess: (data) => {
      toast.success("¡Notificado!", {
        description:
          data?.message ??
          "Se notificó al personal competente sobre la información faltante.",
      });
    },
    onError: (error: any) => {
      notifyError(error, { action: "enviar la notificación" });
    },
    // Con éxito o con el 429 del intervalo mínimo, la fila debe traer la hora
    // del último aviso para que el botón muestre la cuenta atrás real.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["articles"] });
    },
  });

  return { reportIncomingBlocked: mutation };
};

/**
 * Almacén pide que ingeniería verifique la información de un artículo ya en
 * recepción. Es opcional, pero una vez pedido retiene al artículo hasta que
 * ingeniería lo apruebe o lo elimine.
 */
export const useRequestEngineeringCheck = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      const { data } = await axiosInstance.post(
        `/${selectedCompany?.slug}/articles/${id}/request-engineering-check`,
      );

      return data;
    },
    onSuccess: (data) => {
      toast.success("Chequeo solicitado", {
        description:
          data?.message ??
          "Ingeniería fue notificada. El artículo queda retenido hasta que lo apruebe.",
      });
    },
    onError: (error: any) => {
      notifyError(error, { action: "solicitar el chequeo de ingeniería" });
    },
    // También al fallar: un 422 suele significar que alguien más ya lo pidió o
    // lo aprobó, y la fila debe mostrar el estado real.
    onSettled: () => invalidateArticleQueues(queryClient),
  });

  return { requestEngineeringCheck: mutation };
};

/** A dónde queda un artículo cuando ingeniería lo aprueba. */
export type EngineeringApproveDestination = "RECEPTION" | "WAITING_TO_LOCATE";

const invalidateArticleQueues = (
  queryClient: ReturnType<typeof useQueryClient>,
) => {
  queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
  queryClient.invalidateQueries({ queryKey: ["articles"] });
  queryClient.invalidateQueries({ queryKey: ["in-transit-articles"] });
  queryClient.invalidateQueries({ queryKey: ["in-reception-articles"] });
  queryClient.invalidateQueries({ queryKey: ["article-status-history"] });
};

/**
 * Ingeniería aprueba la información de uno o varios artículos. Reemplaza al
 * cambio de estado genérico a STORED: aquí el backend sabe que es un visto
 * bueno, deja constancia de quién lo dio y avisa a almacén.
 */
export const useEngineeringApprove = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      ids,
      destination,
      notes,
    }: {
      ids: number[];
      destination: EngineeringApproveDestination;
      notes?: string | null;
    }) => {
      const body = { destination, notes: notes || null };
      const [only] = ids;

      const { data } =
        ids.length === 1
          ? await axiosInstance.post(
              `/${selectedCompany?.slug}/articles/${only}/engineering-approve`,
              body,
            )
          : await axiosInstance.post(
              `/${selectedCompany?.slug}/articles/engineering-approve`,
              { ...body, ids },
            );

      return data;
    },
    onSuccess: (data) => {
      toast.success("Artículo aprobado", {
        description: data?.message ?? "Se aprobó la información del artículo.",
      });
    },
    onError: (error: any) => {
      notifyError(error, { action: "aprobar el artículo" });
    },
    // También al fallar: otro ingeniero pudo haberlo resuelto antes.
    onSettled: () => invalidateArticleQueues(queryClient),
  });

  return { engineeringApprove: mutation };
};

/**
 * Ingeniería elimina un artículo cuya información no tiene arreglo. El motivo
 * es obligatorio: el backend lo deja en el historial y se lo comunica a quien
 * registró el artículo y a almacén.
 */
export const useEngineeringReject = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({ id, reason }: { id: number; reason: string }) => {
      const { data } = await axiosInstance.post(
        `/${selectedCompany?.slug}/articles/${id}/engineering-reject`,
        { reason },
      );

      return data;
    },
    onSuccess: (data) => {
      toast.success("Artículo eliminado", {
        description:
          data?.message ?? "Se eliminó el artículo y se notificó el motivo.",
      });
    },
    onError: (error: any) => {
      notifyError(error, { action: "eliminar el artículo" });
    },
    onSettled: () => invalidateArticleQueues(queryClient),
  });

  return { engineeringReject: mutation };
};

/**
 * Pase directo de recepción al inventario, saltando la inspección de incoming.
 *
 * Va aparte de useUpdateArticleStatus porque no es un cambio de estado más: el
 * backend exige de quién vino la orden y lo sella en el movimiento.
 */
export const useStoreArticleDirectly = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      id,
      authorized_by,
      authorized_by_employee_id,
      authorized_employee_id,
      authorization_reason,
    }: {
      id: number;
      authorized_by: string;
      authorized_by_employee_id?: number | null;
      authorized_employee_id?: number | null;
      authorization_reason?: string | null;
    }) => {
      await axiosInstance.put(
        `/${selectedCompany?.slug}/articles/${id}/store-directly`,
        {
          authorized_by,
          authorized_by_employee_id: authorized_by_employee_id ?? null,
          authorized_employee_id: authorized_employee_id ?? null,
          authorization_reason: authorization_reason || null,
        },
      );
    },
    onSuccess: () => {
      const company = selectedCompany?.slug;

      queryClient.invalidateQueries({ queryKey: ["in-transit-articles"] });
      queryClient.invalidateQueries({ queryKey: ["in-reception-articles"] });
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.invalidateQueries({ queryKey: ["article-status-history"] });
      if (company) {
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "RECEPTION"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "TO_DETERMINATE"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "STORED"],
        });
      }

      toast.success("¡Almacenado!", {
        description: "El artículo pasó directo al inventario.",
      });
    },
    onError: (error: any) => {
      const data = error?.response?.data;

      if (data?.code === "ENGINEERING_CHECK_REQUIRED") {
        queryClient.invalidateQueries({ queryKey: ["articles"] });
      }

      // El rechazo por documentación viene con la lista de lo que falta; sin
      // enumerarla el usuario solo sabe que "falta algo" y no qué consignar.
      const pending: string[] = (data?.pending_documents ?? [])
        .map((doc: { document_type?: string | null }) => doc.document_type)
        .filter(Boolean);

      // Sin documentos pendientes es un error común; con ellos, lo útil es la
      // lista de lo que falta consignar.
      if (pending.length === 0) {
        notifyError(error, { action: "pasar el artículo al inventario" });
        return;
      }

      // eslint-disable-next-line no-restricted-syntax -- aviso con la lista de documentos que faltan: notifyError no la conoce.
      toast.error("¡Ops! Faltan documentos por consignar", {
        description: `${data.message} Pendiente: ${pending.join(", ")}.`,
      });
    },
  });

  return { storeArticleDirectly: mutation };
};

export const useConfirmIncomingArticle = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();

  const mutation = useMutation<void, Error, IncomingPayload>({
    mutationKey: ["incoming-inspections"],

    mutationFn: async (payload) => {
      if (!selectedCompany?.slug) {
        throw new Error("Company no seleccionada");
      }

      await axiosInstance.post(
        `/${selectedCompany.slug}/incoming-inspections`,
        payload,
      );
    },

    onSuccess: () => {
      const company = selectedCompany?.slug;

      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      // La ficha que abrió la inspección queda obsoleta, pero sin refrescarla
      // ahora: la pantalla está por salir y mostraría un instante "ya no está
      // pendiente" antes de irse. Se vuelve a pedir al abrirla de nuevo.
      queryClient.invalidateQueries({
        queryKey: ["article"],
        refetchType: "none",
      });
      if (company) {
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "INCOMING"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "WAITING_FOR_FORMAT"],
        });
        // Una re-inspección entra por aquí: aprobar cierra la retención y
        // rechazar la reabre, así que ambos lados del ciclo quedan obsoletos.
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "QUARANTINE"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "PENDING_REINSPECTION"],
        });
      }
      queryClient.invalidateQueries({ queryKey: ["incoming-inspections"] });
      queryClient.invalidateQueries({ queryKey: ["quarantine-articles"] });

      toast.success("¡Inspección creada!", {
        description: "El artículo fue enviado correctamente.",
      });
    },

    onError: (error) => {
      notifyError(error, { action: "registrar la inspección" });

      console.error(error);
    },
  });

  return {
    confirmIncoming: mutation,
  };
};

export const useEditArticle = () => {
  const queryClient = useQueryClient();

  const editArticleMutation = useMutation({
    mutationKey: ["articles"],
    mutationFn: async ({
      data,
      company,
    }: {
      company: string;
      data: any; // Usamos any para facilitar el mapeo de los diversos tipos
    }) => {
      const formData = appendArticleFormData(new FormData(), data);

      return await axiosInstance.post(
        `/${company}/update-article/${data.id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
    },
    onSuccess: (_, data) => {
      queryClient.invalidateQueries({ queryKey: ["article"] });
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["in-transit-articles"] });
      queryClient.invalidateQueries({ queryKey: ["in-reception-articles"] });
      queryClient.invalidateQueries({
        queryKey: ["articles", data.company, data.data.status],
      });
      toast.success("¡Actualizado!", {
        description: `El articulo ha sido actualizado correctamente.`,
      });
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar el articulo" });
      console.log(error);
    },
  });
  return {
    editArticle: editArticleMutation,
  };
};

export const useUpdateArticle = () => {
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationKey: ["articles"],

    mutationFn: async ({
      id,
      data,
      company,
    }: {
      id: number | string;
      company: string;
      data: Record<string, any>;
    }) => {
      const formData = appendArticleFormData(new FormData(), data);

      return await axiosInstance.post(
        `/${company}/update-article/${id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.invalidateQueries({ queryKey: ["article"] });
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["search-batches"] });

      toast.success("¡Actualizado!", {
        description: "El articulo ha sido actualizado correctamente.",
      });
    },

    onError: (error) => {
      notifyError(error, { action: "actualizar el artículo" });

      console.log(error);
    },
  });

  return {
    updateArticle: updateMutation,
  };
};

export const useLocateArticle = () => {
  const queryClient = useQueryClient();
  const { selectedCompany } = useCompanyStore();
  const locateArticleMutation = useMutation({
    mutationKey: ["articles"],
    mutationFn: async ({ id, zone }: { id: number | string; zone: string }) => {
      await axiosInstance.patch(
        `/${selectedCompany?.slug}/${id}/locate-article`,
        { zone },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      toast.success("¡Ubicado!", {
        description: `El articulo ha sido ubicado correctamente.`,
      });
    },
    onError: (error: any) => {
      // El backend rechaza ubicar un artículo que ya salió de espera de
      // ubicación; ese motivo hay que mostrarlo, no taparlo con el genérico.
      notifyError(error, { action: "ubicar el articulo" });
      console.log(error);
    },
  });
  return {
    locateArticle: locateArticleMutation,
  };
};

export const useSendToQuarantine = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();

  const mutation = useMutation<void, Error, SendToQuarantinePayload>({
    mutationKey: ["quarantine-articles"],

    mutationFn: async (payload) => {
      if (!selectedCompany?.slug) {
        throw new Error("Company no seleccionada");
      }

      await axiosInstance.post(
        `/${selectedCompany.slug}/quarantine-articles`,
        payload,
      );
    },

    onSuccess: () => {
      const company = selectedCompany?.slug;

      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.invalidateQueries({
        queryKey: ["article"],
        refetchType: "none",
      });
      if (company) {
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "INCOMING"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "QUARANTINE"],
        });
      }
      queryClient.invalidateQueries({ queryKey: ["incoming-articles"] });
      queryClient.invalidateQueries({ queryKey: ["quarantine-articles"] });
      // El paso a cuarentena deja un movimiento nuevo en la cronología.
      queryClient.invalidateQueries({ queryKey: ["article-status-history"] });

      toast.warning("¡Enviado a cuarentena!", {
        description: "El artículo fue enviado a cuarentena correctamente.",
      });
    },

    onError: (error) => {
      notifyError(error, { action: "registrar el artículo en cuarentena" });

      console.error(error);
    },
  });

  return {
    sendToQuarantine: mutation,
  };
};

export const useUpdateToolArticleStatus = () => {
  const { selectedCompany } = useCompanyStore();

  const queryClient = useQueryClient();

  const updateToolArticleStatusMutation = useMutation({
    mutationKey: ["calibrated-tools"],
    mutationFn: async ({
      id,
      status,
      calibration_date,
    }: {
      id: number;
      status: string;
      calibration_date?: string;
    }) => {
      await axiosInstance.patch(`/${selectedCompany?.slug}/update-tool/${id}`, {
        status: status,
        calibration_date: calibration_date || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["article-status-history"] });
      toast.success("¡Actualizado!", {
        description: `El Material ha sido actualizado correctamente.`,
      });
    },
    onError: (error) => {
      notifyError(error, { action: "actualizar el articulo" });
      console.log(error);
    },
  });
  return {
    updateToolArticleStatus: updateToolArticleStatusMutation,
  };
};

/**
 * Compras determina a qué sede pertenece un artículo con destino indeterminado.
 *
 * Es el cierre de ese estado, y tiene dos desenlaces según la sede elegida: si
 * es la sede donde el artículo ya está, entra a recepción y sigue el camino
 * normal; si es otra, se abre un traslado y el material queda en tránsito
 * hasta que esa sede acuse recibo.
 */
export const useDetermineArticleDestination = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      id,
      allocations,
      justification,
    }: {
      id: number;
      /**
       * Cuánto va a cada sede: lo que llegó puede repartirse entre varias.
       * Las que son traslado llevan además a quién se le atribuye la salida en
       * la sede que la recibe; la que se queda aquí no abre salida y no los usa.
       */
      allocations: {
        location_id: number;
        quantity: number;
        requested_by?: string;
        department_id?: number;
      }[];
      justification?: string;
    }) => {
      const { data } = await axiosInstance.patch(
        `/${selectedCompany?.slug}/articles/${id}/determine-destination`,
        { allocations, justification: justification || null },
      );
      return data;
    },
    onSuccess: (data) => {
      const company = selectedCompany?.slug;

      queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["article-status-history"] });
      queryClient.invalidateQueries({ queryKey: ["incoming-transfers"] });
      queryClient.invalidateQueries({ queryKey: ["dispatches-requests"] });
      if (company) {
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "TO_DETERMINATE"],
        });
        queryClient.invalidateQueries({
          queryKey: ["articles", company, "RECEPTION"],
        });
      }

      // Se abre una salida por sede destino: nombrarlas evita que compras
      // tenga que ir a buscarlas para saber qué se generó.
      const numbers: string[] = data?.request_numbers ?? [];

      toast.success("¡Destino determinado!", {
        description: numbers.length
          ? `Se abrió ${numbers.length === 1 ? "el traslado" : "un traslado por sede"}: ${numbers.join(", ")}. Quedará en tránsito hasta que la otra sede lo reciba.`
          : "El artículo pasó a recepción de esta sede.",
      });
    },
    onError: (error: any) => {
      notifyError(error, { action: "determinar el destino del artículo" });
    },
  });

  return { determineDestination: mutation };
};

/** Solo viajan los campos que cambiaron; `reason` es obligatorio. */
export interface IncomingCorrectionPayload {
  id: number | string;
  reason: string;
  part_number?: string;
  serial?: string | null;
  lot_number?: string | null;
  manufacturer_id?: number;
  condition_id?: number;
  description?: string;
}

export interface IncomingCorrectionResult {
  id: number;
  /**
   * Artículo al que quedó unido tras corregirlo: coincidió con otra llegada de
   * su misma compra que esperaba en Incoming. Su ficha ya no es inspeccionable;
   * la que sigue es la de este.
   */
  merged_into: number | null;
}

/**
 * Corrección de datos de un artículo que espera la inspección de calidad
 * (jefe de Control de Calidad). Va aparte de `useEditArticle`: no arrastra el
 * formulario completo, y la descripción mueve el artículo de renglón en vez de
 * renombrarlo.
 */
export const useCorrectIncomingData = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();

  const mutation = useMutation<
    IncomingCorrectionResult,
    Error,
    IncomingCorrectionPayload
  >({
    mutationKey: ["incoming-correction"],

    mutationFn: async ({ id, ...body }) => {
      if (!selectedCompany?.slug) {
        throw new Error("Company no seleccionada");
      }

      const { data } = await axiosInstance.patch<IncomingCorrectionResult>(
        `/${selectedCompany.slug}/articles/${id}/incoming-correction`,
        body,
      );

      return data;
    },

    onSuccess: (result) => {
      const merged = !!result?.merged_into;

      // La ficha abierta se refresca ya, salvo que el artículo se haya unido a
      // otro: pedirla de nuevo mostraría un instante "ya no está pendiente"
      // antes de que la pantalla vaya a la ficha del que sigue.
      queryClient.invalidateQueries({
        queryKey: ["article"],
        refetchType: merged ? "none" : "active",
      });
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["incoming-articles"] });
      // La corrección deja un movimiento nuevo en la cronología.
      queryClient.invalidateQueries({ queryKey: ["article-status-history"] });

      if (merged) {
        toast.info("¡Datos corregidos y artículo unido!", {
          description:
            "Ahora coincide con otra llegada de su misma compra: se inspeccionan juntas, una sola vez y con la cantidad total.",
        });
        return;
      }

      toast.success("¡Datos corregidos!", {
        description: "La corrección quedó registrada en el historial.",
      });
    },

    onError: (error) => {
      notifyError(error, { action: "corregir los datos del artículo" });
    },
  });

  return { correctIncomingData: mutation };
};

/**
 * Qué pasó con lo que sobra al bajar la cantidad de un artículo de compra:
 * `MISSING` no llegó (vuelve a tránsito); `DIFFERENT` llegó pero es otra cosa
 * (otro lote, fabricante…) y se separa en un artículo aparte.
 */
export type QuantityDifference = "MISSING" | "DIFFERENT";

export interface IncomingQuantityPayload {
  id: number | string;
  quantity: number;
  reason: string;
  difference?: QuantityDifference | null;
  /** Datos del artículo nuevo cuando es `DIFFERENT`; lo que no se indica se hereda. */
  split?: {
    lot_number?: string | null;
    manufacturer_id?: number | null;
    condition_id?: number | null;
    expiration_date?: string | null;
  };
}

export interface IncomingQuantityResult {
  id: number;
  /** El artículo nuevo (en tránsito o dividido), si la corrección lo generó. */
  other_article_id: number | null;
  kind: QuantityDifference | null;
}

/**
 * Corrección de la cantidad de un consumible en Incoming (inspector y jefe de
 * calidad). El servidor decide qué admite según el origen del artículo.
 */
export const useCorrectIncomingQuantity = () => {
  const { selectedCompany } = useCompanyStore();
  const queryClient = useQueryClient();

  const mutation = useMutation<
    IncomingQuantityResult,
    Error,
    IncomingQuantityPayload
  >({
    mutationKey: ["incoming-quantity"],

    mutationFn: async ({ id, ...body }) => {
      if (!selectedCompany?.slug) {
        throw new Error("Company no seleccionada");
      }

      const { data } = await axiosInstance.patch<IncomingQuantityResult>(
        `/${selectedCompany.slug}/articles/${id}/incoming-quantity`,
        body,
      );

      return data;
    },

    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["article"] });
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.invalidateQueries({ queryKey: ["warehouse-articles"] });
      queryClient.invalidateQueries({ queryKey: ["incoming-articles"] });
      // La corrección deja un movimiento nuevo en la cronología.
      queryClient.invalidateQueries({ queryKey: ["article-status-history"] });

      if (result.kind === "MISSING") {
        // El faltante nace como artículo en tránsito: lo ve compras en su tablero.
        queryClient.invalidateQueries({ queryKey: ["in-transit-articles"] });
        queryClient.invalidateQueries({ queryKey: ["transit-updates"] });
        toast.info("¡Cantidad corregida!", {
          description:
            "Lo que faltaba volvió a tránsito y se avisó a compras para que le dé seguimiento.",
        });
        return;
      }

      if (result.kind === "DIFFERENT") {
        toast.success("¡Cantidad corregida!", {
          description:
            "Lo que sobraba se separó en otro artículo, que sigue pendiente de inspección.",
        });
        return;
      }

      toast.success("¡Cantidad corregida!", {
        description: "La corrección quedó registrada en el historial.",
      });
    },

    onError: (error) => {
      notifyError(error, { action: "corregir la cantidad del artículo" });
    },
  });

  return { correctIncomingQuantity: mutation };
};
