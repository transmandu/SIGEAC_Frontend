"use client";
import { useCreateRequisition } from "@/actions/mantenimiento/compras/requisiciones/actions";
import { DialogButton } from "@/components/misc/DialogButton";
import { Form } from "@/components/ui/form";
import { useAuth } from "@/contexts/AuthContext";
import { useGetBatchesByLocation } from "@/hooks/mantenimiento/almacen/renglones/useGetBatchesByLocation";
import {
  useSearchBatchesWithArticles,
  type BatchWithArticles,
} from "@/hooks/mantenimiento/almacen/renglones/useSearchBatchesWithArticles";
import { useGetMaintenanceAircrafts } from "@/hooks/mantenimiento/planificacion/useGetMaintenanceAircrafts";
import { useGetWorkOrders } from "@/hooks/mantenimiento/planificacion/useGetWorkOrders";
import { useGetUserDepartamentEmployees } from "@/hooks/ajustes/empleados/useGetUserDepartamentEmployees";
import { useGetEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetEmployees";
import { useGetDepartments } from "@/hooks/ajustes/departamento/useGetDepartment";
import { useGetThirdParties } from "@/hooks/general/terceros/useGetThirdParties";
import { useGetExternalEmployees } from "@/hooks/ajustes/convenios/useGetExternalEmployees";
import { useCompanyStore } from "@/stores/CompanyStore";
import { zodResolver } from "@/lib/zod-resolver";
import { Send, Plane, Package } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useGetUnits } from "@/hooks/general/unidades/useGetPrimaryUnits";
import {
  isConsumableCategory,
  isUnitaryCategory,
} from "@/lib/purchases/requisition-measure";
import { useDebounce } from "@/lib/useDebounce";
import { toAltPartNumbers } from "@/lib/utils";
import { useGetGeneralArticles } from "@/hooks/mantenimiento/almacen/almacen_general/useGetGeneralArticles";
import type {
  RequisitionBatchForm,
  RequisitionGeneralArticleForm,
} from "@/types/purchase";
import type { GeneralArticle } from "@/types";
import {
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { RequisitionHeader } from "./_components/RequisitionHeader";
import { BatchArticlesSection } from "./_components/BatchArticlesSection";
import { GeneralArticlesSection } from "./_components/GeneralArticlesSection";
import {
  DuplicateRequisitionDialog,
  type DuplicateRequisitionConflict,
} from "./_components/DuplicateRequisitionDialog";
import {
  getRequisitionArticleKey,
  useGetActiveGeneralArticleRequisitions,
} from "@/hooks/mantenimiento/compras/useGetActiveGeneralArticleRequisitions";
import { AdditionalInfoSection } from "./_components/AdditionalInfoSection";
import { isHigherPriority, type Priority } from "./_components/priorityUtils";
import { getStoragePathFromUrl } from "./_components/imageUtils";
import { canAddRequisitionArticle } from "@/lib/purchases/requisition-article-limit";
import { companyNow, toCalendarPayload } from "@/lib/date";
import FormActions from "@/components/forms/mantenimiento/compras/_components/FormActions";
import { fullName } from "@/lib/person-name";

type WarehouseRequisitionType = "AERONAUTICAL" | "GENERAL";

const FormSchema = z
  .object({
    justification: z
      .string({ message: "La justificación debe ser válida." })
      .min(2, { message: "La justificación debe ser válida." }),
    company: z.string(),
    location_id: z.string(),
    created_by: z.string(),
    requested_by: z.string().optional(),
    requested_by_authorized_employee_id: z.string().optional(),
    priority: z.enum(["HIGH", "MEDIUM", "LOW"]).optional(),
    work_order_id: z.string().optional(),
    work_order: z.string().optional(),
    aircraft_id: z.string().optional(),
    image: z
      .instanceof(File)
      .refine((file) => file.size <= 5 * 1024 * 1024, "Max 5MB")
      .refine(
        (file) => ["image/jpeg", "image/png"].includes(file.type),
        "Solo JPEG/PNG",
      )
      .optional(),
    articles: z
      .array(
        z.object({
          batch: z.string(),
          batch_name: z.string(),
          batch_category: z.string().optional(),
          batch_articles: z.array(
            z.object({
              part_number: z
                .string()
                .min(1, "El número de parte es obligatorio"),
              alt_part_number: z.array(z.string()).optional(),
              pma_part_number: z.array(z.string()).optional(),
              quantity: z.number().min(1, "Debe ingresar una cantidad válida"),
              unit: z.string().optional(),
              aircraft_id: z.string().optional(),
              priority: z.enum(["HIGH", "MEDIUM", "LOW"]).optional(),
              image: z.any().optional(),
              document_type_ids: z.array(z.number()),
            }),
          ),
        }),
      )
      .optional(),
    general_articles: z
      .array(
        z.object({
          description: z.string().min(1, "La descripción es obligatoria"),
          requested_date: z.string().optional(),
          variant_type: z.string().nullable().optional(),
          quantity: z.number().min(1, "La cantidad debe ser mayor a 0"),
          unit_id: z.string().optional(),
          priority: z.enum(["HIGH", "MEDIUM", "LOW"]).optional(),
          image: z.any().optional(),
          existing_image_path: z.string().optional(),
          department_id: z.string().optional(),
          third_party_id: z.string().optional(),
          employee_id: z.string().optional(),
          authorized_employee_id: z.string().optional(),
        }),
      )
      .optional(),
  })
  .refine(
    (data) => {
      const hasArticles = data.articles && data.articles.length > 0;
      const hasGeneralArticles =
        data.general_articles && data.general_articles.length > 0;
      return hasArticles || hasGeneralArticles;
    },
    {
      message: "Debe agregar al menos un artículo",
      path: ["articles"],
    },
  )
  .refine(
    (data) => !!data.requested_by || !!data.requested_by_authorized_employee_id,
    {
      message: "Debe seleccionar un empleado o un empleado autorizado.",
      path: ["requested_by"],
    },
  )
  .superRefine((data, ctx) => {
    data.articles?.forEach((group, groupIndex) => {
      // Un consumible se mide en una unidad; componente, parte y herramienta
      // son entidades únicas y su cantidad cuenta artículos enteros.
      group.batch_articles.forEach((line, lineIndex) => {
        if (isConsumableCategory(group.batch_category) && !line.unit) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Indique la unidad",
            path: ["articles", groupIndex, "batch_articles", lineIndex, "unit"],
          });
        }

        // La documentación es obligatoria salvo en el consumible, que puede
        // pasar sin ella (lo que sí exige es la orden de compra).
        if (
          !isConsumableCategory(group.batch_category) &&
          line.document_type_ids.length === 0
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Debe seleccionar al menos un tipo de documento",
            path: [
              "articles",
              groupIndex,
              "batch_articles",
              lineIndex,
              "document_type_ids",
            ],
          });
        }

        if (
          isUnitaryCategory(group.batch_category) &&
          !Number.isInteger(line.quantity)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "La cantidad debe ser un número entero",
            path: [
              "articles",
              groupIndex,
              "batch_articles",
              lineIndex,
              "quantity",
            ],
          });
        }
      });
    });
  });

type FormSchemaType = z.infer<typeof FormSchema>;

interface FormProps {
  onClose: () => void;
  itemLabelSize?: "default" | "lg";
}

export function CreateWarehouseRequisitionForm({
  onClose,
  itemLabelSize = "default",
}: FormProps) {
  const { user } = useAuth();

  const { selectedCompany, selectedStation } = useCompanyStore();

  const { data: batches, isLoading: isBatchesLoading } =
    useGetBatchesByLocation(selectedCompany?.slug, selectedStation);

  const { data: employees, isPending: employeesLoading } =
    useGetUserDepartamentEmployees(selectedCompany?.slug);

  const { data: units, isLoading: isUnitsLoading } = useGetUnits(
    selectedCompany?.slug,
  );

  const { data: maintenanceAircrafts, isLoading: isAircraftsLoading } =
    useGetMaintenanceAircrafts(selectedCompany?.slug);

  const aircrafts = maintenanceAircrafts;

  const {
    data: workOrders,
    isLoading: isWorkOrdersLoading,
    isError: isWorkOrdersError,
  } = useGetWorkOrders(selectedStation, selectedCompany?.slug);

  const { data: generalArticles, isLoading: isGeneralArticlesLoading } =
    useGetGeneralArticles();

  const { data: departments, isLoading: isDepartmentsLoading } =
    useGetDepartments(selectedCompany?.slug);

  const { data: thirdParties, isLoading: isThirdPartiesLoading } =
    useGetThirdParties();

  const {
    data: destinationEmployees,
    isLoading: isDestinationEmployeesLoading,
  } = useGetEmployeesByCompany(selectedCompany?.slug);

  const { data: authorizedEmployees, isLoading: isAuthorizedEmployeesLoading } =
    useGetExternalEmployees(selectedCompany?.slug, "purchases.requisition");

  const { createRequisition } = useCreateRequisition();

  const [requisitionType, setRequisitionType] =
    useState<WarehouseRequisitionType>("AERONAUTICAL");

  const [selectedBatches, setSelectedBatches] = useState<
    RequisitionBatchForm[]
  >([]);
  const [selectedGeneralArticles, setSelectedGeneralArticles] = useState<
    RequisitionGeneralArticleForm[]
  >([]);
  // Datos validados, en espera de que el usuario confirme los duplicados.
  const [pendingSubmit, setPendingSubmit] = useState<FormSchemaType | null>(
    null,
  );

  // Solo en modo GENERAL: el aeronáutico identifica sus artículos por part_number.
  const { byArticle: activeRequisitionsByArticle } =
    useGetActiveGeneralArticleRequisitions(requisitionType === "GENERAL");

  const [employeeSearch, setEmployeeSearch] = useState("");
  const [aircraftSearch, setAircraftSearch] = useState("");
  const [workOrderSearch, setWorkOrderSearch] = useState("");
  const [batchSearch, setBatchSearch] = useState("");
  const [generalArticleSearch, setGeneralArticleSearch] = useState("");
  const [articleSearch, setArticleSearch] = useState("");
  const debouncedArticleSearch = useDebounce(articleSearch, 300);

  const { data: articleResults, isFetching: isArticleResultsLoading } =
    useSearchBatchesWithArticles(
      selectedCompany?.slug,
      selectedStation ?? undefined,
      debouncedArticleSearch || undefined,
    );

  const filteredEmployees = useMemo(() => {
    if (!employees) return [];
    const query = employeeSearch.toLowerCase().trim();
    if (!query) return employees;
    return employees.filter((emp) => {
      const searchText = `${fullName(emp)} ${emp.dni}`.toLowerCase();
      return searchText.includes(query);
    });
  }, [employees, employeeSearch]);

  const filteredAircrafts = useMemo(() => {
    if (!aircrafts) return [];
    const query = aircraftSearch.toLowerCase().trim();
    if (!query) return aircrafts;
    return aircrafts.filter((ac) => {
      const searchText =
        `${ac.acronym} ${ac.manufacturer?.name ?? ""} ${ac.model ?? ""} ${ac.serial ?? ""}`.toLowerCase();
      return searchText.includes(query);
    });
  }, [aircrafts, aircraftSearch]);

  const filteredWorkOrders = useMemo(() => {
    if (!workOrders) return [];
    const query = workOrderSearch.toLowerCase().trim();
    if (!query) return workOrders;
    return workOrders.filter((wo) => {
      const searchText =
        `${wo.order_number} ${wo.aircraft?.acronym ?? ""} ${wo.description ?? ""}`.toLowerCase();
      return searchText.includes(query);
    });
  }, [workOrders, workOrderSearch]);

  const filteredBatches = useMemo(() => {
    if (!batches) return [];
    const query = batchSearch.toLowerCase().trim();
    if (!query) return batches;
    return batches.filter((batch) => {
      const searchText = `${batch.name} ${batch.category ?? ""}`.toLowerCase();
      return searchText.includes(query);
    });
  }, [batches, batchSearch]);

  const filteredGeneralArticles = useMemo(() => {
    if (!generalArticles) return [];
    const query = generalArticleSearch.toLowerCase().trim();
    if (!query) return generalArticles;
    return generalArticles.filter((article) => {
      const searchText =
        `${article.description} ${article.variant_type ?? ""}`.toLowerCase();
      return searchText.includes(query);
    });
  }, [generalArticles, generalArticleSearch]);

  const form = useForm<FormSchemaType>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      articles: [],
      general_articles: [],
      priority: "MEDIUM",
    },
  });

  useEffect(() => {
    if (user && selectedCompany && selectedStation) {
      form.setValue("created_by", user.id.toString());
      form.setValue("company", selectedCompany.slug);
      form.setValue("location_id", selectedStation);
    }
  }, [user, form, selectedCompany, selectedStation]);

  useEffect(() => {
    form.setValue(
      "articles",
      selectedBatches.length > 0 ? selectedBatches : undefined,
      { shouldValidate: form.formState.isSubmitted },
    );
    form.setValue(
      "general_articles",
      selectedGeneralArticles.length > 0 ? selectedGeneralArticles : undefined,
      { shouldValidate: form.formState.isSubmitted },
    );
  }, [selectedBatches, selectedGeneralArticles, form]);

  // La aeronave de la cabecera baja a los renglones, pero solo a los que aún
  // seguían el valor anterior: si el usuario cambió uno a mano, no se pisa.
  const headerAircraftId = useWatch({
    control: form.control,
    name: "aircraft_id",
  });
  const previousHeaderAircraftId = useRef<string | undefined>(undefined);

  useEffect(() => {
    const previous = previousHeaderAircraftId.current;
    if (headerAircraftId !== previous) {
      setSelectedBatches((prev) =>
        prev.map((batch) => ({
          ...batch,
          batch_articles: batch.batch_articles.map((article) =>
            article.aircraft_id === previous || !article.aircraft_id
              ? { ...article, aircraft_id: headerAircraftId }
              : article,
          ),
        })),
      );
      previousHeaderAircraftId.current = headerAircraftId;
    }
  }, [headerAircraftId]);

  // La prioridad de un renglón solo puede subir la de la cabecera, nunca
  // bajarla, y no afecta a los demás renglones.
  const escalateHeaderPriority = (priority?: Priority) => {
    const currentPriority = form.getValues("priority") as Priority | undefined;
    if (isHigherPriority(priority, currentPriority)) {
      form.setValue("priority", priority);
    }
  };

  // Cambiar de tipo limpia la selección del otro: una requisición nunca puede
  // mezclar artículos de renglón con generales.
  const handleRequisitionTypeChange = (next: WarehouseRequisitionType) => {
    setRequisitionType(next);
    if (next === "AERONAUTICAL") {
      setSelectedGeneralArticles([]);
    } else {
      setSelectedBatches([]);
    }
  };

  // Cuenta renglones distintos, no cantidades: es contra esto que se aplica el
  // tope de artículos por requisición.
  const totalBatchArticles = (batches: RequisitionBatchForm[]) =>
    batches.reduce((sum, b) => sum + b.batch_articles.length, 0);

  const handleBatchSelect = (
    batchName: string,
    batchId: string,
    batch_category: string,
  ) => {
    setSelectedBatches((prev) => {
      if (prev.some((b) => b.batch === batchId)) {
        return prev.filter((b) => b.batch !== batchId);
      }
      if (!canAddRequisitionArticle(totalBatchArticles(prev))) return prev;
      return [
        ...prev,
        {
          batch: batchId,
          batch_name: batchName,
          batch_category,
          batch_articles: [
            {
              part_number: "",
              quantity: 1,
              priority: "MEDIUM",
              aircraft_id: headerAircraftId,
              document_type_ids: [],
            },
          ],
        },
      ];
    });
  };

  // Elegir un artículo por part_number arrastra su renglón (lo agrega si no
  // estaba) y rellena la primera fila vacía, o crea una nueva.
  const handleArticleSelect = (
    batch: BatchWithArticles["batch"],
    article: BatchWithArticles["articles"][number],
  ) => {
    const batchId = batch.id.toString();
    const selectedPartNumber =
      article.is_pma && article.oem_part_number
        ? article.oem_part_number
        : article.part_number;
    const altPartNumbers = toAltPartNumbers(article.alternative_part_number);
    const pmaPartNumbers =
      article.is_pma && article.oem_part_number
        ? [article.part_number]
        : toAltPartNumbers(article.pma_part_numbers);

    // Pre-selección: los documentos que el inventario ya espera para este
    // artículo se marcan como documentación a solicitar al vendedor.
    const documentTypeIds =
      article.document_requirements
        ?.map((req) => req.document_type?.id)
        .filter((id): id is number => typeof id === "number") ?? [];

    setSelectedBatches((prev) => {
      const existingBatch = prev.find((b) => b.batch === batchId);

      if (!existingBatch) {
        if (!canAddRequisitionArticle(totalBatchArticles(prev))) return prev;
        return [
          ...prev,
          {
            batch: batchId,
            batch_name: batch.name,
            batch_category: batch.category,
            batch_articles: [
              {
                part_number: selectedPartNumber,
                alt_part_number: altPartNumbers,
                pma_part_number: pmaPartNumbers,
                quantity: 1,
                priority: "MEDIUM",
                aircraft_id: headerAircraftId,
                document_type_ids: documentTypeIds,
              },
            ],
          },
        ];
      }

      const emptyIndex = existingBatch.batch_articles.findIndex(
        (a) => !a.part_number,
      );
      if (
        emptyIndex === -1 &&
        !canAddRequisitionArticle(totalBatchArticles(prev))
      )
        return prev;

      return prev.map((b) => {
        if (b.batch !== batchId) return b;
        if (emptyIndex === -1) {
          return {
            ...b,
            batch_articles: [
              ...b.batch_articles,
              {
                part_number: selectedPartNumber,
                alt_part_number: altPartNumbers,
                pma_part_number: pmaPartNumbers,
                quantity: 1,
                priority: "MEDIUM",
                aircraft_id: headerAircraftId,
                document_type_ids: documentTypeIds,
              },
            ],
          };
        }
        return {
          ...b,
          batch_articles: b.batch_articles.map((a, i) =>
            i === emptyIndex
              ? {
                  ...a,
                  part_number: selectedPartNumber,
                  alt_part_number: altPartNumbers,
                  pma_part_number: pmaPartNumbers,
                  document_type_ids: documentTypeIds,
                }
              : a,
          ),
        };
      });
    });
  };

  const handleBatchArticleChange = (
    batchId: string,
    index: number,
    field: string,
    value: string | string[] | number | number[] | File | undefined,
  ) => {
    if (field === "priority") {
      escalateHeaderPriority(value as Priority);
    }
    setSelectedBatches((prev) =>
      prev.map((batch) =>
        batch.batch === batchId
          ? {
              ...batch,
              batch_articles: batch.batch_articles.map((article, i) =>
                i === index ? { ...article, [field]: value } : article,
              ),
            }
          : batch,
      ),
    );
  };

  const addBatchArticle = (batchId: string) => {
    setSelectedBatches((prev) => {
      if (!canAddRequisitionArticle(totalBatchArticles(prev))) return prev;
      return prev.map((batch) => {
        if (batch.batch !== batchId) return batch;
        return {
          ...batch,
          batch_articles: [
            ...batch.batch_articles,
            {
              part_number: "",
              quantity: 1,
              priority: "MEDIUM",
              aircraft_id: headerAircraftId,
              document_type_ids: [],
            },
          ],
        };
      });
    });
  };

  const removeBatchArticle = (batchId: string, articleIndex: number) => {
    setSelectedBatches((prev) =>
      prev.map((batch) =>
        batch.batch === batchId
          ? {
              ...batch,
              batch_articles: batch.batch_articles.filter(
                (_, i) => i !== articleIndex,
              ),
            }
          : batch,
      ),
    );
  };

  const removeBatch = (batchId: string) => {
    setSelectedBatches((prev) =>
      prev.filter((batch) => batch.batch !== batchId),
    );
  };

  // Dos artículos generales pueden compartir descripción y variante y diferir
  // solo en la marca, así que la identidad compara siempre los tres campos
  // juntos — nunca la descripción sola.
  const isSameGeneralArticle = (
    a: {
      description: string;
      variant_type?: string | null;
      brand_model?: string | null;
    },
    b: {
      description: string;
      variant_type?: string | null;
      brand_model?: string | null;
    },
  ) =>
    a.description === b.description &&
    (a.variant_type ?? "") === (b.variant_type ?? "") &&
    (a.brand_model ?? "") === (b.brand_model ?? "");

  const handleGeneralArticleSelect = (article: GeneralArticle) => {
    setSelectedGeneralArticles((prev) => {
      if (prev.some((a) => isSameGeneralArticle(a, article))) {
        return prev.filter((a) => !isSameGeneralArticle(a, article));
      }
      if (!canAddRequisitionArticle(prev.length)) return prev;
      return [
        ...prev,
        {
          description: article.description,
          requested_date: toCalendarPayload(companyNow()),
          variant_type: article.variant_type,
          brand_model: article.brand_model,
          quantity: 0,
          unit_id: undefined,
          priority: "MEDIUM",
          // Precarga la imagen que ya tiene el artículo para no obligar a
          // resubirla: existing_image_path le dice al backend que reutilice
          // la guardada en vez de tratarla como archivo nuevo.
          image: article.image ?? undefined,
          existing_image_path: getStoragePathFromUrl(article.image),
        },
      ];
    });
  };

  const handleGeneralArticleChange = (
    index: number,
    field: keyof RequisitionGeneralArticleForm,
    value: any,
  ) => {
    if (field === "priority") {
      escalateHeaderPriority(value as Priority);
    }
    setSelectedGeneralArticles((prev) =>
      prev.map((article, i) => {
        if (i !== index) return article;
        // Si el usuario quita la imagen precargada o sube otra, ya no es la del
        // catálogo: hay que dejar de pedirle al backend que reutilice la vieja.
        if (field === "image") {
          return { ...article, image: value, existing_image_path: undefined };
        }
        return { ...article, [field]: value };
      }),
    );
  };

  const removeGeneralArticle = (index: number) => {
    setSelectedGeneralArticles((prev) => prev.filter((_, i) => i !== index));
  };

  const addManualGeneralArticle = () => {
    setSelectedGeneralArticles((prev) => {
      if (!canAddRequisitionArticle(prev.length)) return prev;
      return [
        ...prev,
        {
          description: "",
          requested_date: toCalendarPayload(companyNow()),
          variant_type: "",
          quantity: 0,
          unit_id: undefined,
          priority: "MEDIUM",
        },
      ];
    });
  };

  /** Al enviar y no al seleccionar, para atrapar también los escritos a mano. */
  const findDuplicateConflicts = (
    data: FormSchemaType,
  ): DuplicateRequisitionConflict[] => {
    if (requisitionType !== "GENERAL") return [];

    return (data.general_articles ?? []).flatMap((article) => {
      const entries = activeRequisitionsByArticle.get(
        getRequisitionArticleKey(article.description, article.variant_type),
      );

      if (!entries?.length) return [];

      return [
        {
          label: [article.description, article.variant_type]
            .filter(Boolean)
            .join(" - "),
          entries,
        },
      ];
    });
  };

  const submitRequisition = async (data: FormSchemaType) => {
    // Con un solicitante de otra empresa viaja solo el registro que lo autoriza:
    // el backend toma la cédula de ahí, y mandar también la que trae el
    // formulario podía rechazarse por el formato de cédula de otro país.
    const authorizedRequesterId = data.requested_by_authorized_employee_id
      ? Number(data.requested_by_authorized_employee_id)
      : undefined;

    const formattedData = {
      ...data,
      type: requisitionType,
      work_order_id: data.work_order_id
        ? Number(data.work_order_id)
        : undefined,
      work_order: data.work_order_id ? undefined : data.work_order,
      aircraft_id: data.aircraft_id ? Number(data.aircraft_id) : undefined,
      requested_by: authorizedRequesterId ? undefined : data.requested_by,
      requested_by_authorized_employee_id: authorizedRequesterId,
      general_articles: data.general_articles?.map((article) => ({
        ...article,
        // `image` solo lleva un File nuevo, o la URL del catálogo para la vista
        // previa. El backend rechaza todo lo que no sea archivo subido, así que
        // una imagen reutilizada viaja únicamente por existing_image_path.
        image: article.image instanceof File ? article.image : undefined,
      })),
    };

    try {
      await createRequisition.mutateAsync({
        data: formattedData,
        company: selectedCompany!.slug,
      });
    } catch {
      // La mutación ya avisó el error; el formulario conserva lo capturado.
      return;
    }

    onClose();
  };

  const onSubmit = async (data: FormSchemaType) => {
    if (findDuplicateConflicts(data).length > 0) {
      setPendingSubmit(data);
      return;
    }

    await submitRequisition(data);
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col space-y-3"
      >
        <RequisitionHeader
          form={form}
          employees={employees}
          employeesLoading={employeesLoading}
          filteredEmployees={filteredEmployees}
          employeeSearch={employeeSearch}
          setEmployeeSearch={setEmployeeSearch}
          authorizedEmployees={authorizedEmployees}
          isAuthorizedEmployeesLoading={isAuthorizedEmployeesLoading}
          allowAuthorizedEmployees
          workOrders={workOrders}
          isWorkOrdersLoading={isWorkOrdersLoading}
          isWorkOrdersError={isWorkOrdersError}
          filteredWorkOrders={filteredWorkOrders}
          workOrderSearch={workOrderSearch}
          setWorkOrderSearch={setWorkOrderSearch}
          aircrafts={aircrafts}
          isAircraftsLoading={isAircraftsLoading}
          filteredAircrafts={filteredAircrafts}
          aircraftSearch={aircraftSearch}
          setAircraftSearch={setAircraftSearch}
        />

        {/* ───────── Selector de tipo de requisición ───────── */}
        <SegmentedTabs
          value={requisitionType}
          onValueChange={(next) =>
            handleRequisitionTypeChange(next as WarehouseRequisitionType)
          }
        >
          <SegmentedTabsList size="sm">
            <SegmentedTabsTrigger value="AERONAUTICAL">
              <Plane className="size-4" />
              Aeronáutica
            </SegmentedTabsTrigger>
            <SegmentedTabsTrigger value="GENERAL">
              <Package className="size-4" />
              General
            </SegmentedTabsTrigger>
          </SegmentedTabsList>
        </SegmentedTabs>

        {requisitionType === "AERONAUTICAL" ? (
          <BatchArticlesSection
            form={form}
            batches={batches}
            isBatchesLoading={isBatchesLoading}
            selectedBatches={selectedBatches}
            filteredBatches={filteredBatches}
            batchSearch={batchSearch}
            setBatchSearch={setBatchSearch}
            units={units}
            isUnitsLoading={isUnitsLoading}
            aircrafts={aircrafts}
            isAircraftsLoading={isAircraftsLoading}
            filteredAircrafts={filteredAircrafts}
            aircraftSearch={aircraftSearch}
            setAircraftSearch={setAircraftSearch}
            handleBatchSelect={handleBatchSelect}
            handleBatchArticleChange={handleBatchArticleChange}
            addBatchArticle={addBatchArticle}
            removeBatchArticle={removeBatchArticle}
            removeBatch={removeBatch}
            size={itemLabelSize}
            filteredArticleResults={articleResults}
            isArticleResultsLoading={isArticleResultsLoading}
            articleSearch={articleSearch}
            setArticleSearch={setArticleSearch}
            handleArticleSelect={handleArticleSelect}
          />
        ) : (
          <GeneralArticlesSection
            form={form}
            generalArticles={generalArticles}
            isGeneralArticlesLoading={isGeneralArticlesLoading}
            selectedGeneralArticles={selectedGeneralArticles}
            filteredGeneralArticles={filteredGeneralArticles}
            generalArticleSearch={generalArticleSearch}
            setGeneralArticleSearch={setGeneralArticleSearch}
            units={units}
            isUnitsLoading={isUnitsLoading}
            departments={departments}
            isDepartmentsLoading={isDepartmentsLoading}
            destinationEmployees={destinationEmployees}
            isDestinationEmployeesLoading={isDestinationEmployeesLoading}
            thirdParties={thirdParties}
            isThirdPartiesLoading={isThirdPartiesLoading}
            authorizedEmployees={authorizedEmployees}
            isAuthorizedEmployeesLoading={isAuthorizedEmployeesLoading}
            showDestinationFields
            handleGeneralArticleSelect={handleGeneralArticleSelect}
            handleGeneralArticleChange={handleGeneralArticleChange}
            removeGeneralArticle={removeGeneralArticle}
            enableCreateGeneralArticle
            addManualGeneralArticle={addManualGeneralArticle}
            size={itemLabelSize}
            activeRequisitionsByArticle={activeRequisitionsByArticle}
          />
        )}

        <AdditionalInfoSection form={form} />

        <FormActions>
          <DialogButton
            type="submit"
            busy={createRequisition.isPending}
            icon={<Send />}
            className="min-w-35"
          >
            Generar requisición
          </DialogButton>
        </FormActions>
      </form>

      <DuplicateRequisitionDialog
        open={pendingSubmit !== null}
        onOpenChange={(open) => !open && setPendingSubmit(null)}
        conflicts={pendingSubmit ? findDuplicateConflicts(pendingSubmit) : []}
        onConfirm={() => {
          const data = pendingSubmit;
          setPendingSubmit(null);
          if (data) void submitRequisition(data);
        }}
      />
    </Form>
  );
}
