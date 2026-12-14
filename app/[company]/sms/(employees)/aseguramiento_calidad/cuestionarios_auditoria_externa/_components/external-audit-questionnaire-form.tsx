"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@/lib/zod-resolver";
import * as z from "zod";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  Loader2,
  Plus,
  Send,
  Trash2,
} from "lucide-react";

import FolderSelect from "@/components/library/FolderSelect";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ComboboxField } from "@/components/ui/ComboboxField";
import { DatePickerField } from "@/components/ui/DatePickerField";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import {
  useCreateExternalAuditQuestionnaire,
  useUpdateExternalAuditQuestionnaire,
} from "@/actions/sms/external_audit_questionnaires/actions";
import { useGetAllEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetAllEmployees";
import { useGetAuditCorporateUnits } from "@/hooks/sms/audit_minutes/useGetAuditCorporateUnits";
import { useGetExternalAuditQuestionnaireCriteria } from "@/hooks/sms/external_audit_questionnaires/useGetExternalAuditQuestionnaireCriteria";
import { useGetNextExternalAuditQuestionnaireNumber } from "@/hooks/sms/external_audit_questionnaires/useGetNextExternalAuditQuestionnaireNumber";
import { fullName } from "@/lib/person-name";
import { useCompanyStore } from "@/stores/CompanyStore";
import type {
  ExternalAuditQuestionnaire,
  ExternalAuditQuestionnaireFindingKind,
  ExternalAuditQuestionnaireSection,
} from "@/types/sms/external-audit-questionnaire";
import { EXTERNAL_AUDIT_QUESTIONNAIRE_FINDING_GROUPS } from "@/lib/sms/external-audit-questionnaire";
import { toCalendarPayload } from "@/lib/date";

const STEPS = [
  { label: "Datos generales", step: 1 },
  { label: "Cuestiones", step: 2 },
  { label: "Hallazgos", step: 3 },
];

const formSchema = z
  .object({
    number: z.string().max(50, "Máximo 50 caracteres").optional(),
    audit_date: z.string().min(1, "La fecha es obligatoria"),
    audited_company_id: z.string().min(1, "La empresa auditada es obligatoria"),
    audited_company_responsible: z
      .string()
      .min(1, "El responsable es obligatorio")
      .max(255, "Máximo 255 caracteres"),
    evaluated_area: z
      .string()
      .min(1, "El área evaluada es obligatoria")
      .max(255, "Máximo 255 caracteres"),
    audit_type: z.enum(["EXTERNA"]),
    auditor_employee_id: z.string().min(1, "El auditor es obligatorio"),
    evaluation_criterion: z
      .string()
      .min(1, "El criterio a evaluar es obligatorio")
      .max(5000, "Máximo 5000 caracteres"),
    answers: z
      .array(
        z.object({
          id: z.number().optional(),
          external_audit_questionnaire_question_id: z.number().nullable(),
          section_code: z.string(),
          section_name: z.string(),
          code: z.string(),
          question: z.string(),
          compliance: z.enum(["SI", "NO"]).or(z.literal("")),
          observations: z.string(),
        }),
      )
      .min(1, "Debe responder las cuestiones del cuestionario"),
    findings: z.array(
      z.object({
        kind: z.enum(["POSITIVE", "IMPROVEMENT", "NONCONFORMITY"]),
        description: z
          .string()
          .min(1, "La descripción del hallazgo es obligatoria")
          .max(5000, "Máximo 5000 caracteres"),
      }),
    ),
    document: z.any().optional(),
    library_folder_paths: z.array(z.string()).default([]),
  })
  .refine(
    (data) =>
      data.answers.every(
        (answer) => answer.compliance === "SI" || answer.compliance === "NO",
      ),
    {
      message: "Debe indicar si se cumple o no cada cuestión.",
      path: ["answers"],
    },
  );

export type ExternalAuditQuestionnaireFormValues = z.infer<typeof formSchema>;

interface ExternalAuditQuestionnaireFormProps {
  mode: "create" | "edit";
  questionnaire?: ExternalAuditQuestionnaire;
}

function flattenCriteria(
  criteria: ExternalAuditQuestionnaireSection[],
): ExternalAuditQuestionnaireFormValues["answers"] {
  return criteria.flatMap((section) =>
    section.questions.map((question) => ({
      external_audit_questionnaire_question_id: question.id,
      section_code: section.code,
      section_name: section.name,
      code: question.code,
      question: question.question,
      compliance: "" as const,
      observations: "",
    })),
  );
}

export function ExternalAuditQuestionnaireForm({
  mode,
  questionnaire,
}: ExternalAuditQuestionnaireFormProps) {
  const router = useRouter();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const [step, setStep] = useState(1);
  const initialized = useRef(false);
  const numberSuggested = useRef(false);

  const { createExternalAuditQuestionnaire } =
    useCreateExternalAuditQuestionnaire();
  const { updateExternalAuditQuestionnaire } =
    useUpdateExternalAuditQuestionnaire();
  const { data: criteria, isLoading: isLoadingCriteria } =
    useGetExternalAuditQuestionnaireCriteria(company);
  const { data: employees = [] } = useGetAllEmployeesByCompany(company);
  const { data: corporateUnits = [] } = useGetAuditCorporateUnits(company);

  const form = useForm<ExternalAuditQuestionnaireFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      number: "",
      audit_date: toCalendarPayload(new Date()) ?? "",
      audited_company_id: "",
      audited_company_responsible: "",
      evaluated_area: "",
      audit_type: "EXTERNA",
      auditor_employee_id: "",
      evaluation_criterion: "",
      answers: [],
      findings: [],
      document: undefined,
      library_folder_paths: [],
    },
  });

  const {
    fields: findingFields,
    append,
    remove,
  } = useFieldArray({
    control: form.control,
    name: "findings",
  });

  const auditDate = useWatch({ control: form.control, name: "audit_date" });
  const auditType = useWatch({ control: form.control, name: "audit_type" });
  const watchedAnswers = useWatch({ control: form.control, name: "answers" });
  const watchedFindings = useWatch({ control: form.control, name: "findings" });
  const answers = useMemo(() => watchedAnswers ?? [], [watchedAnswers]);

  const auditedCompanyOptions = useMemo(
    () =>
      corporateUnits.map((unit) => ({
        value: String(unit.id),
        label: unit.acronym ? `${unit.name} (${unit.acronym})` : unit.name,
      })),
    [corporateUnits],
  );

  const auditorOptions = useMemo(
    () =>
      employees.map((employee) => ({
        value: String(employee.id),
        label: fullName(employee),
        badge: employee.job_title?.name,
      })),
    [employees],
  );

  const { data: nextNumber } = useGetNextExternalAuditQuestionnaireNumber(
    company,
    auditDate,
    auditType,
    mode === "create",
  );

  // Inicializa el formulario una sola vez: con el cuestionario (edición) o con
  // la plantilla de cuestiones (creación).
  useEffect(() => {
    if (initialized.current) return;

    if (mode === "edit") {
      if (!questionnaire) return;

      // Un cuestionario histórico creado antes del seeder puede no tener
      // respuestas; en ese caso se completa con la plantilla vigente.
      if (questionnaire.answers.length === 0 && !criteria) return;

      const auditAnswers =
        questionnaire.answers.length > 0
          ? questionnaire.answers.map((answer) => ({
              id: answer.id,
              external_audit_questionnaire_question_id:
                answer.external_audit_questionnaire_question_id,
              section_code: answer.section_code,
              section_name: answer.section_name,
              code: answer.code,
              question: answer.question,
              compliance: answer.compliance,
              observations: answer.observations ?? "",
            }))
          : criteria
            ? flattenCriteria(criteria)
            : [];

      form.reset({
        number: questionnaire.number,
        audit_date: questionnaire.audit_date?.split("T")[0] ?? "",
        audited_company_id: questionnaire.audited_company_id
          ? String(questionnaire.audited_company_id)
          : "",
        audited_company_responsible: questionnaire.audited_company_responsible,
        evaluated_area: questionnaire.evaluated_area,
        audit_type: questionnaire.audit_type,
        auditor_employee_id: questionnaire.auditor_employee_id
          ? String(questionnaire.auditor_employee_id)
          : "",
        evaluation_criterion: questionnaire.evaluation_criterion,
        answers: auditAnswers,
        findings: questionnaire.findings.map((finding) => ({
          kind: finding.kind,
          description: finding.description,
        })),
        document: undefined,
        library_folder_paths: questionnaire.library_folder_paths ?? [],
      });

      initialized.current = true;

      return;
    }

    if (!criteria) return;

    form.setValue("answers", flattenCriteria(criteria));
    initialized.current = true;
  }, [mode, questionnaire, criteria, form]);

  // Sugiere el correlativo en creación, sin pisar lo que escriba el usuario.
  useEffect(() => {
    if (mode !== "create" || numberSuggested.current || !nextNumber?.number) {
      return;
    }

    if (!form.getValues("number")) {
      form.setValue("number", nextNumber.number);
    }

    numberSuggested.current = true;
  }, [mode, nextNumber, form]);

  const groupedAnswers = useMemo(() => {
    const groups: Array<{
      code: string;
      name: string;
      items: Array<{
        answer: ExternalAuditQuestionnaireFormValues["answers"][number];
        index: number;
      }>;
    }> = [];

    answers.forEach((answer, index) => {
      const group = groups.find((item) => item.code === answer.section_code);

      if (group) {
        group.items.push({ answer, index });
      } else {
        groups.push({
          code: answer.section_code,
          name: answer.section_name,
          items: [{ answer, index }],
        });
      }
    });

    return groups;
  }, [answers]);

  const answeredCount = answers.filter(
    (answer) => answer.compliance === "SI" || answer.compliance === "NO",
  ).length;

  const handleNext = async () => {
    let fieldsToValidate: Array<keyof ExternalAuditQuestionnaireFormValues> =
      [];

    if (step === 1) {
      fieldsToValidate = [
        "audit_date",
        "audited_company_id",
        "audited_company_responsible",
        "evaluated_area",
        "audit_type",
        "auditor_employee_id",
        "evaluation_criterion",
      ];
    } else if (step === 2) {
      fieldsToValidate = ["answers"];
    }

    const isValid = await form.trigger(fieldsToValidate);

    if (isValid) {
      setStep((previous) => Math.min(previous + 1, STEPS.length));
    }
  };

  const handlePrevious = () => {
    setStep((previous) => Math.max(previous - 1, 1));
  };

  const onSubmit = (data: ExternalAuditQuestionnaireFormValues) => {
    if (!company) return;

    const document = data.document instanceof File ? data.document : undefined;
    const libraryFolderPaths = data.library_folder_paths ?? [];

    const payload = {
      number: data.number?.trim() || undefined,
      audit_date: data.audit_date,
      audited_company_id: Number(data.audited_company_id),
      audited_company_responsible: data.audited_company_responsible.trim(),
      evaluated_area: data.evaluated_area.trim(),
      audit_type: data.audit_type,
      auditor_employee_id: Number(data.auditor_employee_id),
      evaluation_criterion: data.evaluation_criterion.trim(),
      answers: data.answers.map((answer) => ({
        id: answer.id,
        external_audit_questionnaire_question_id:
          answer.external_audit_questionnaire_question_id,
        compliance: answer.compliance as "SI" | "NO",
        observations: answer.observations.trim() || null,
      })),
      findings: data.findings.map((finding) => ({
        kind: finding.kind,
        description: finding.description.trim(),
      })),
    };

    if (mode === "create") {
      createExternalAuditQuestionnaire.mutate(
        {
          company,
          data: payload,
          document,
          libraryFolderPaths,
        },
        {
          onSuccess: () => {
            router.push(
              `/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa`,
            );
          },
        },
      );

      return;
    }

    if (!questionnaire) return;

    updateExternalAuditQuestionnaire.mutate(
      {
        company,
        id: questionnaire.id,
        data: payload,
        document,
        libraryFolderPaths,
      },
      {
        onSuccess: () => {
          router.push(
            `/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa/ver/${encodeURIComponent(questionnaire.number)}`,
          );
        },
      },
    );
  };

  const isPending =
    createExternalAuditQuestionnaire.isPending ||
    updateExternalAuditQuestionnaire.isPending;

  return (
    <Form {...form}>
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-center gap-2">
          {STEPS.map((item, index) => (
            <div key={item.step} className="flex items-center">
              <div className="flex flex-col items-center gap-1">
                <div
                  className={`flex size-8 items-center justify-center rounded-full border text-xs font-medium ${
                    step >= item.step
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-muted text-muted-foreground"
                  }`}
                >
                  {step > item.step ? "✓" : item.step}
                </div>
                <span
                  className={`whitespace-nowrap text-[10px] font-medium uppercase tracking-wide ${
                    step >= item.step
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {item.label}
                </span>
              </div>
              {index < STEPS.length - 1 && (
                <div
                  className={`mx-2 mb-4 h-px w-12 ${
                    step > item.step ? "bg-primary" : "bg-border"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        <div className="rounded-md border border-border/60 p-4">
          {step === 1 && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Datos del cuestionario de auditoría externa
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="number"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>N° de cuestionario</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="AUD-INT-001-2026" />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          Se genera automáticamente si se deja vacío. Puede
                          editarlo para cargar cuestionarios históricos.
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="audit_date"
                    render={({ field }) => (
                      <FormItem>
                        <DatePickerField
                          label="Fecha"
                          value={
                            field.value
                              ? new Date(`${field.value}T00:00:00`)
                              : undefined
                          }
                          setValue={(date) =>
                            field.onChange(toCalendarPayload(date) ?? "")
                          }
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <ComboboxField
                    form={form}
                    name="audited_company_id"
                    label="Empresa auditada"
                    placeholder="Seleccionar empresa..."
                    searchPlaceholder="Buscar empresa..."
                    emptyText="No se encontraron empresas."
                    options={auditedCompanyOptions}
                    required
                  />

                  <FormField
                    control={form.control}
                    name="audited_company_responsible"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Responsable <RequiredIndicator />
                        </FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="evaluated_area"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Área evaluada <RequiredIndicator />
                        </FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="audit_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Tipo de auditoría <RequiredIndicator />
                        </FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="EXTERNA">Externa</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <ComboboxField
                    form={form}
                    name="auditor_employee_id"
                    label="Auditor"
                    placeholder="Seleccionar auditor..."
                    searchPlaceholder="Buscar empleado..."
                    emptyText="No se encontraron empleados."
                    options={auditorOptions}
                    required
                  />
                </div>

                <FormField
                  control={form.control}
                  name="evaluation_criterion"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Criterio a evaluar <RequiredIndicator />
                      </FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex flex-col gap-4">
                <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Documento adjunto
                </h3>

                <FormField
                  control={form.control}
                  name="document"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Documento PDF</FormLabel>
                      <div className="flex flex-col gap-3">
                        {field.value instanceof File && (
                          <p className="text-sm text-muted-foreground">
                            Archivo seleccionado:{" "}
                            <span className="font-medium text-foreground">
                              {field.value.name}
                            </span>
                          </p>
                        )}
                        {mode === "edit" &&
                          questionnaire?.library_document_id && (
                            <p className="text-sm text-muted-foreground">
                              El cuestionario ya tiene un documento en la
                              Librería. Si sube otro, se reemplazará.
                            </p>
                          )}
                        <FormControl>
                          <Input
                            type="file"
                            accept="application/pdf"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) field.onChange(file);
                            }}
                          />
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="library_folder_paths"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Carpetas en la Librería
                      </FormLabel>
                      <FormControl>
                        <FolderSelect
                          company={company}
                          value={field.value ?? []}
                          onChange={field.onChange}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        El documento se sube una sola vez a la Librería. La
                        primera carpeta es la principal; las demás son réplicas.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Cuestiones
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Indique si cada cuestión se cumple y registre las
                    observaciones que apliquen.
                  </p>
                </div>
                <p className="text-sm font-medium tabular-nums">
                  {answeredCount}/{answers.length} respondidas
                </p>
              </div>

              {isLoadingCriteria && answers.length === 0 && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  Cargando la plantilla del cuestionario...
                </div>
              )}

              {!isLoadingCriteria && answers.length === 0 && (
                <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  No hay una plantilla del cuestionario configurada. Ejecute el
                  seeder del cuestionario para este tenant.
                </p>
              )}

              {groupedAnswers.map((group) => (
                <Card key={group.code} className="border-border/60 shadow-xs">
                  <CardHeader className="border-b border-border/60 pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <ClipboardList className="size-4 text-muted-foreground" />
                      {group.code}. {group.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4 pt-4">
                    {group.items.map(({ answer, index }) => (
                      <div
                        key={`${answer.section_code}-${answer.code}-${index}`}
                        className="flex flex-col gap-3 rounded-md border border-border/40 p-3"
                      >
                        <p className="text-sm font-medium">
                          <span className="mr-2 font-mono text-xs text-muted-foreground">
                            {answer.code}
                          </span>
                          {answer.question}
                        </p>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[180px_1fr]">
                          <FormField
                            control={form.control}
                            name={`answers.${index}.compliance`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>
                                  ¿Cumple? <RequiredIndicator />
                                </FormLabel>
                                <FormControl>
                                  <RadioGroup
                                    value={field.value}
                                    onValueChange={field.onChange}
                                    className="flex gap-4"
                                  >
                                    {[
                                      { value: "SI", label: "Sí" },
                                      { value: "NO", label: "No" },
                                    ].map((option) => (
                                      <div
                                        key={option.value}
                                        className="flex items-center gap-2"
                                      >
                                        <RadioGroupItem
                                          id={`answer-${index}-${option.value}`}
                                          value={option.value}
                                        />
                                        <label
                                          htmlFor={`answer-${index}-${option.value}`}
                                          className="cursor-pointer text-sm"
                                        >
                                          {option.label}
                                        </label>
                                      </div>
                                    ))}
                                  </RadioGroup>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`answers.${index}.observations`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Observaciones</FormLabel>
                                <FormControl>
                                  <Textarea {...field} rows={2} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))}

              {form.formState.errors.answers?.message ||
              form.formState.errors.answers?.root?.message ? (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {form.formState.errors.answers?.message ??
                    form.formState.errors.answers?.root?.message}
                </p>
              ) : null}
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-5">
              <div>
                <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Hallazgos
                </h3>
                <p className="text-sm text-muted-foreground">
                  Registre los puntos positivos, oportunidades de mejora y no
                  conformidades detectadas.
                </p>
              </div>

              {EXTERNAL_AUDIT_QUESTIONNAIRE_FINDING_GROUPS.map((group) => {
                const items = findingFields
                  .map((field, index) => ({ field, index }))
                  .filter(
                    ({ index }) =>
                      (watchedFindings?.[index]?.kind ?? "IMPROVEMENT") ===
                      group.kind,
                  );

                return (
                  <div key={group.kind} className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-semibold">{group.title}</h4>
                        <p className="text-xs text-muted-foreground">
                          {group.hint}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          append({
                            kind: group.kind as ExternalAuditQuestionnaireFindingKind,
                            description: "",
                          })
                        }
                      >
                        <Plus className="mr-1 size-3.5" />
                        Agregar
                      </Button>
                    </div>

                    {items.length === 0 ? (
                      <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                        Sin registros en este bloque.
                      </p>
                    ) : (
                      items.map(({ field, index }) => (
                        <div
                          key={field.id}
                          className="flex items-start gap-2 rounded-md border border-border/40 p-3"
                        >
                          <FormField
                            control={form.control}
                            name={`findings.${index}.description`}
                            render={({ field }) => (
                              <FormItem className="flex-1">
                                <FormControl>
                                  <Textarea
                                    {...field}
                                    rows={2}
                                    placeholder={group.placeholder}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => remove(index)}
                            aria-label="Eliminar hallazgo"
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={handlePrevious}
            disabled={step === 1 || isPending}
          >
            <ChevronLeft className="mr-1 size-4" />
            Anterior
          </Button>

          {step < STEPS.length ? (
            <Button type="button" onClick={handleNext} disabled={isPending}>
              Siguiente
              <ChevronRight className="ml-1 size-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={form.handleSubmit(onSubmit)}
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  <Send className="mr-2 size-4" />
                  {mode === "create"
                    ? "Guardar cuestionario"
                    : "Guardar cambios"}
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </Form>
  );
}
