"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@/lib/zod-resolver";
import * as z from "zod";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Send,
  Trash2,
} from "lucide-react";

import {
  useCreateAuditMinute,
  useUpdateAuditMinute,
} from "@/actions/sms/audit_minutes/actions";
import { PersonSelect } from "@/components/forms/aerolinea/sms/drill/PersonSelect";
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import { Button } from "@/components/ui/button";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useGetAllEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetAllEmployees";
import { useGetNextAuditMinuteNumber } from "@/hooks/sms/audit_minutes/useGetNextAuditMinuteNumber";
import { toCalendarPayload } from "@/lib/date";
import { fullName } from "@/lib/person-name";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { ExternalAuditQuestionnaire } from "@/types/sms/external-audit-questionnaire";
import type {
  AuditMinute,
  AuditMinuteMemberRole,
  StoreAuditMinutePayload,
} from "@/types/sms/audit-minute";

const STEPS = [
  { label: "Datos generales", step: 1 },
  { label: "Equipo auditor", step: 2 },
  { label: "Información", step: 3 },
  { label: "Resultados", step: 4 },
];

const personSchema = z.object({
  mode: z.enum(["INTERNO", "AUTORIZADO", "EXTERNO"]),
  employee_id: z.string().optional(),
  authorized_employee_id: z.string().optional(),
  name: z.string().optional(),
});

const memberSchema = personSchema.extend({
  role: z.enum(["LEAD_AUDITOR", "AUDITOR", "OBSERVER", "TECHNICAL_EXPERT"]),
});

const nonconformitySchema = z.object({
  description: z
    .string()
    .min(1, "La descripción de la no conformidad es obligatoria")
    .max(5000, "Máximo 5000 caracteres"),
  category: z.enum(["MAJOR", "MINOR"]).or(z.literal("")),
});

const observationSchema = z.object({
  description: z
    .string()
    .min(1, "La descripción de la observación es obligatoria")
    .max(5000, "Máximo 5000 caracteres"),
});

const formSchema = z
  .object({
    control_number: z.string().max(50, "Máximo 50 caracteres").optional(),
    elaboration_date: z
      .string()
      .min(1, "La fecha de elaboración es obligatoria"),
    audit_date: z.string().min(1, "La fecha de la auditoría es obligatoria"),
    place: z
      .string()
      .min(1, "El lugar es obligatorio")
      .max(255, "Máximo 255 caracteres"),
    audited_company_name: z
      .string()
      .min(1, "La empresa auditada es obligatoria")
      .max(255, "Máximo 255 caracteres"),
    audited_responsible_employee_id: z.string().optional(),
    audited_responsible_name: z
      .string()
      .min(1, "El responsable del auditado es obligatorio")
      .max(255, "Máximo 255 caracteres"),
    audited_responsible_position: z
      .string()
      .min(1, "El cargo del responsable es obligatorio")
      .max(255, "Máximo 255 caracteres"),
    description: z
      .string()
      .min(1, "La descripción es obligatoria")
      .max(20000, "Máximo 20000 caracteres"),
    objective: z
      .string()
      .min(1, "El objetivo es obligatorio")
      .max(20000, "Máximo 20000 caracteres"),
    scope: z
      .string()
      .min(1, "El alcance es obligatorio")
      .max(20000, "Máximo 20000 caracteres"),
    criterion: z
      .string()
      .min(1, "El criterio es obligatorio")
      .max(20000, "Máximo 20000 caracteres"),
    conclusions: z
      .string()
      .min(1, "Las conclusiones son obligatorias")
      .max(20000, "Máximo 20000 caracteres"),
    members: z.array(memberSchema).min(1, "Agregue al menos un auditor"),
    nonconformities: z.array(nonconformitySchema),
    observations: z.array(observationSchema),
  })
  .superRefine((data, ctx) => {
    const leads = data.members.filter(
      (member) => member.role === "LEAD_AUDITOR",
    );

    if (leads.length !== 1) {
      ctx.addIssue({
        code: "custom",
        path: ["members"],
        message: "Debe indicar exactamente un auditor líder.",
      });
    }

    const experts = data.members.filter(
      (member) => member.role === "TECHNICAL_EXPERT",
    );

    if (experts.length > 1) {
      ctx.addIssue({
        code: "custom",
        path: ["members"],
        message: "Solo se permite un experto técnico.",
      });
    }

    data.members.forEach((member, index) => {
      if (
        (member.role === "LEAD_AUDITOR" || member.role === "AUDITOR") &&
        !member.employee_id
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["members", index, "employee_id"],
          message: "Seleccione un empleado de la empresa.",
        });
      }

      if (
        (member.role === "OBSERVER" || member.role === "TECHNICAL_EXPERT") &&
        !member.employee_id &&
        !member.name?.trim()
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["members", index, "name"],
          message: "Seleccione un empleado o escriba el nombre.",
        });
      }
    });
  });

export type AuditMinuteFormValues = z.infer<typeof formSchema>;

type MemberFormValue = AuditMinuteFormValues["members"][number];

const emptyMember = (role: AuditMinuteMemberRole): MemberFormValue => ({
  role,
  mode: "INTERNO",
  employee_id: "",
  authorized_employee_id: "",
  name: "",
});

function datePart(value?: string | null): string {
  return value?.split("T")[0] ?? "";
}

function initialValues(
  mode: "create" | "edit",
  questionnaire?: ExternalAuditQuestionnaire,
  minute?: AuditMinute,
): AuditMinuteFormValues {
  if (mode === "edit" && minute) {
    return {
      control_number: minute.control_number,
      elaboration_date: datePart(minute.elaboration_date),
      audit_date: datePart(minute.audit_date),
      place: minute.place,
      audited_company_name: minute.audited_company_name,
      audited_responsible_employee_id: minute.audited_responsible_employee_id
        ? String(minute.audited_responsible_employee_id)
        : "",
      audited_responsible_name: minute.audited_responsible_name,
      audited_responsible_position: minute.audited_responsible_position,
      description: minute.description,
      objective: minute.objective,
      scope: minute.scope,
      criterion: minute.criterion,
      conclusions: minute.conclusions,
      members:
        minute.members.length > 0
          ? minute.members.map((member) => ({
              role: member.role,
              mode: member.employee_id ? "INTERNO" : "EXTERNO",
              employee_id: member.employee_id ? String(member.employee_id) : "",
              authorized_employee_id: "",
              // El nombre interno se refresca desde el empleado al guardar.
              name: member.employee_id ? "" : (member.name ?? ""),
            }))
          : [emptyMember("LEAD_AUDITOR")],
      nonconformities: minute.nonconformities.map((item) => ({
        description: item.description,
        category: item.category ?? "",
      })),
      observations: minute.observations.map((item) => ({
        description: item.description,
      })),
    };
  }

  return {
    control_number: "",
    elaboration_date: toCalendarPayload(new Date()) ?? "",
    audit_date: datePart(questionnaire?.audit_date),
    place: "",
    audited_company_name: questionnaire?.audited_company_name ?? "",
    audited_responsible_employee_id: "",
    audited_responsible_name: questionnaire?.audited_company_responsible ?? "",
    audited_responsible_position: "",
    description: "",
    objective: "",
    scope: "",
    criterion: questionnaire?.evaluation_criterion ?? "",
    conclusions: "",
    members: [emptyMember("LEAD_AUDITOR")],
    nonconformities: [],
    observations: [],
  };
}

interface AuditMinuteFormProps {
  mode: "create" | "edit";
  questionnaireNumber: string;
  questionnaire?: ExternalAuditQuestionnaire;
  minute?: AuditMinute;
}

export function AuditMinuteForm({
  mode,
  questionnaireNumber,
  questionnaire,
  minute,
}: AuditMinuteFormProps) {
  const router = useRouter();
  const { selectedCompany } = useCompanyStore();
  const company = selectedCompany?.slug;
  const [step, setStep] = useState(1);

  const initial = useMemo(
    () => initialValues(mode, questionnaire, minute),
    [mode, questionnaire, minute],
  );

  const { createAuditMinute } = useCreateAuditMinute();
  const { updateAuditMinute } = useUpdateAuditMinute();
  const { data: employees = [] } = useGetAllEmployeesByCompany(company);

  const form = useForm<AuditMinuteFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: initial,
  });

  const {
    fields: memberFields,
    append: appendMember,
    remove: removeMember,
  } = useFieldArray({
    control: form.control,
    name: "members",
  });

  const {
    fields: nonconformityFields,
    append: appendNonconformity,
    remove: removeNonconformity,
  } = useFieldArray({
    control: form.control,
    name: "nonconformities",
  });

  const {
    fields: observationFields,
    append: appendObservation,
    remove: removeObservation,
  } = useFieldArray({
    control: form.control,
    name: "observations",
  });

  const auditDate = useWatch({ control: form.control, name: "audit_date" });
  const responsibleId = useWatch({
    control: form.control,
    name: "audited_responsible_employee_id",
  });
  const watchedMembers = useWatch({
    control: form.control,
    name: "members",
  });
  const members = useMemo(() => watchedMembers ?? [], [watchedMembers]);

  const numberSuggested = useRef(mode === "edit");
  const lastResponsible = useRef(initial.audited_responsible_employee_id ?? "");

  const { data: nextNumber } = useGetNextAuditMinuteNumber(
    company,
    questionnaireNumber,
    auditDate,
    mode === "create",
  );

  // Sugiere el correlativo en creación sin pisar lo que escriba el usuario.
  useEffect(() => {
    if (mode !== "create" || numberSuggested.current || !nextNumber?.number) {
      return;
    }

    if (!form.getValues("control_number")) {
      form.setValue("control_number", nextNumber.number);
    }

    numberSuggested.current = true;
  }, [mode, nextNumber, form]);

  // Al elegir un empleado se completan nombre y cargo del responsable. En
  // edición no se toca el valor histórico hasta que el usuario cambie la
  // selección.
  useEffect(() => {
    if (!responsibleId) {
      lastResponsible.current = "";

      return;
    }

    if (responsibleId === lastResponsible.current) {
      return;
    }

    const employee = employees.find(
      (item) => String(item.id) === responsibleId,
    );

    if (!employee) {
      return;
    }

    lastResponsible.current = responsibleId;
    form.setValue("audited_responsible_name", fullName(employee), {
      shouldValidate: true,
    });
    form.setValue(
      "audited_responsible_position",
      employee.job_title?.name ?? "",
      { shouldValidate: true },
    );
  }, [responsibleId, employees, form]);

  const employeeOptions = useMemo(
    () =>
      employees.map((employee) => ({
        value: String(employee.id),
        label: fullName(employee),
        badge: employee.job_title?.name,
      })),
    [employees],
  );

  const memberRows = members.map((member, index) => ({ member, index }));
  const auditors = memberRows.filter(
    ({ member }) => member.role === "LEAD_AUDITOR" || member.role === "AUDITOR",
  );
  const observers = memberRows.filter(
    ({ member }) => member.role === "OBSERVER",
  );
  const experts = memberRows.filter(
    ({ member }) => member.role === "TECHNICAL_EXPERT",
  );

  const questionnaireNumberLabel =
    questionnaire?.number ?? minute?.questionnaire?.number ?? "";

  const handleNext = async () => {
    let fieldsToValidate: Array<keyof AuditMinuteFormValues> = [];

    if (step === 1) {
      fieldsToValidate = [
        "control_number",
        "elaboration_date",
        "audit_date",
        "place",
        "audited_company_name",
        "audited_responsible_name",
        "audited_responsible_position",
      ];
    } else if (step === 2) {
      fieldsToValidate = ["members"];
    } else if (step === 3) {
      fieldsToValidate = ["description", "objective", "scope", "criterion"];
    }

    const isValid = await form.trigger(fieldsToValidate);

    if (isValid) {
      setStep((previous) => Math.min(previous + 1, STEPS.length));
    }
  };

  const handlePrevious = () => {
    setStep((previous) => Math.max(previous - 1, 1));
  };

  const onSubmit = (data: AuditMinuteFormValues) => {
    if (!company) return;

    const payload: StoreAuditMinutePayload = {
      control_number: data.control_number?.trim() || undefined,
      elaboration_date: data.elaboration_date,
      audit_date: data.audit_date,
      place: data.place.trim(),
      audited_company_name: data.audited_company_name.trim(),
      audited_responsible_employee_id: data.audited_responsible_employee_id
        ? Number(data.audited_responsible_employee_id)
        : null,
      audited_responsible_name: data.audited_responsible_name.trim(),
      audited_responsible_position: data.audited_responsible_position.trim(),
      description: data.description.trim(),
      objective: data.objective.trim(),
      scope: data.scope.trim(),
      criterion: data.criterion.trim(),
      conclusions: data.conclusions.trim(),
      members: data.members.map((member) => ({
        role: member.role,
        employee_id: member.employee_id ? Number(member.employee_id) : null,
        // Solo las personas externas llevan nombre escrito. Los empleados
        // internos se resuelven en el backend con el nombre vigente.
        name:
          member.role === "OBSERVER" || member.role === "TECHNICAL_EXPERT"
            ? member.name?.trim() || null
            : null,
      })),
      nonconformities: data.nonconformities.map((item) => ({
        description: item.description.trim(),
        category: item.category || null,
      })),
      observations: data.observations.map((item) => ({
        description: item.description.trim(),
      })),
    };

    const target = `/${company}/sms/aseguramiento_calidad/cuestionarios_auditoria_externa/acta/${encodeURIComponent(questionnaireNumber)}`;

    if (mode === "create") {
      createAuditMinute.mutate(
        { company, questionnaireNumber, data: payload },
        // `replace`: al volver atrás no debe reaparecer el formulario de
        // creación, sino la ficha del acta que se acaba de guardar.
        { onSuccess: () => router.replace(target) },
      );

      return;
    }

    updateAuditMinute.mutate(
      { company, questionnaireNumber, data: payload },
      { onSuccess: () => router.replace(target) },
    );
  };

  const isPending = createAuditMinute.isPending || updateAuditMinute.isPending;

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
                  Datos generales
                </h3>

                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Cuestionario
                  </span>
                  <Input value={questionnaireNumberLabel} disabled />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="control_number"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>N° de control del acta</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="AUD-2026-001" />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          Se genera automáticamente si se deja vacío. Puede
                          editarlo si necesita un número histórico.
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="elaboration_date"
                    render={({ field }) => (
                      <FormItem>
                        <DatePickerField
                          label="Fecha de elaboración"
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

                  <FormField
                    control={form.control}
                    name="audit_date"
                    render={({ field }) => (
                      <FormItem>
                        <DatePickerField
                          label="Fecha de la auditoría"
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

                  <FormField
                    control={form.control}
                    name="place"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Lugar <RequiredIndicator />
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
                    name="audited_company_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Empresa auditada <RequiredIndicator />
                        </FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <ComboboxField
                    form={form}
                    name="audited_responsible_employee_id"
                    label="Responsable del auditado (empleado)"
                    placeholder="Seleccionar empleado"
                    searchPlaceholder="Buscar empleado..."
                    options={employeeOptions}
                    emptyText="No hay empleados disponibles."
                  />

                  <FormField
                    control={form.control}
                    name="audited_responsible_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Nombre del responsable <RequiredIndicator />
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
                    name="audited_responsible_position"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Cargo del responsable <RequiredIndicator />
                        </FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Equipo auditor
                </h3>
                <p className="text-sm text-muted-foreground">
                  El líder y los auditores son empleados de la empresa. Los
                  observadores y el experto técnico pueden ser empleados o
                  personas externas.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-semibold">Auditores</h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => appendMember(emptyMember("AUDITOR"))}
                  >
                    <Plus className="mr-1 size-3.5" />
                    Agregar auditor
                  </Button>
                </div>

                {auditors.length === 0 ? (
                  <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                    Agregue al menos un auditor líder.
                  </p>
                ) : null}

                {auditors.map(({ member, index }) => (
                  <div
                    key={memberFields[index]?.id ?? index}
                    className="flex flex-col gap-3 rounded-md border border-border/40 p-3"
                  >
                    <div className="flex items-end gap-2">
                      <FormField
                        control={form.control}
                        name={`members.${index}.role`}
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel className="text-xs">Rol</FormLabel>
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
                                <SelectItem value="AUDITOR">Auditor</SelectItem>
                                <SelectItem value="LEAD_AUDITOR">
                                  Auditor líder
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeMember(index)}
                        aria-label="Eliminar auditor"
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>

                    <PersonSelect
                      form={form}
                      basePath={`members.${index}`}
                      label={
                        member.role === "LEAD_AUDITOR"
                          ? "Auditor líder"
                          : "Auditor"
                      }
                      employees={employees}
                      authorizedEmployees={[]}
                      modes={["INTERNO"]}
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-semibold">Observadores</h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => appendMember(emptyMember("OBSERVER"))}
                  >
                    <Plus className="mr-1 size-3.5" />
                    Agregar observador
                  </Button>
                </div>

                {observers.length === 0 ? (
                  <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                    Sin observadores. Es opcional.
                  </p>
                ) : null}

                {observers.map(({ index }) => (
                  <div
                    key={memberFields[index]?.id ?? index}
                    className="flex items-start gap-2"
                  >
                    <div className="flex-1">
                      <PersonSelect
                        form={form}
                        basePath={`members.${index}`}
                        label="Observador"
                        employees={employees}
                        authorizedEmployees={[]}
                        modes={["INTERNO", "EXTERNO"]}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeMember(index)}
                      aria-label="Eliminar observador"
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-semibold">Experto técnico</h4>
                  {experts.length === 0 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        appendMember(emptyMember("TECHNICAL_EXPERT"))
                      }
                    >
                      <Plus className="mr-1 size-3.5" />
                      Agregar experto técnico
                    </Button>
                  ) : null}
                </div>

                {experts.length === 0 ? (
                  <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                    Sin experto técnico. Es opcional.
                  </p>
                ) : null}

                {experts.map(({ index }) => (
                  <div
                    key={memberFields[index]?.id ?? index}
                    className="flex items-start gap-2"
                  >
                    <div className="flex-1">
                      <PersonSelect
                        form={form}
                        basePath={`members.${index}`}
                        label="Experto técnico"
                        employees={employees}
                        authorizedEmployees={[]}
                        modes={["INTERNO", "EXTERNO"]}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeMember(index)}
                      aria-label="Eliminar experto técnico"
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>

              {form.formState.errors.members?.message ||
              form.formState.errors.members?.root?.message ? (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {form.formState.errors.members?.message ??
                    form.formState.errors.members?.root?.message}
                </p>
              ) : null}
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Información del cuestionario
                </h3>
                <p className="text-sm text-muted-foreground">
                  Describa la auditoría externa, su objetivo, alcance y criterio
                  evaluado.
                </p>
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Descripción <RequiredIndicator />
                    </FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={5} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="objective"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Objetivo <RequiredIndicator />
                    </FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={4} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="scope"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Alcance <RequiredIndicator />
                    </FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={4} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="criterion"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Criterio <RequiredIndicator />
                    </FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={4} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold">No conformidades</h3>
                    <p className="text-xs text-muted-foreground">
                      Se numeran automáticamente. La categoría es opcional.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      appendNonconformity({
                        description: "",
                        category: "",
                      })
                    }
                  >
                    <Plus className="mr-1 size-3.5" />
                    Agregar
                  </Button>
                </div>

                {nonconformityFields.length === 0 ? (
                  <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                    Sin no conformidades registradas.
                  </p>
                ) : null}

                {nonconformityFields.map((field, index) => (
                  <div
                    key={field.id}
                    className="flex flex-col gap-3 rounded-md border border-border/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        No conformidad {index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeNonconformity(index)}
                        aria-label="Eliminar no conformidad"
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>

                    <FormField
                      control={form.control}
                      name={`nonconformities.${index}.description`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Textarea
                              {...field}
                              rows={3}
                              placeholder="Descripción de la no conformidad"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`nonconformities.${index}.category`}
                      render={({ field }) => (
                        <FormItem className="sm:w-56">
                          <FormLabel className="text-xs">Categoría</FormLabel>
                          <Select
                            value={field.value || "NONE"}
                            onValueChange={(value) =>
                              field.onChange(value === "NONE" ? "" : value)
                            }
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="NONE">
                                Sin categoría
                              </SelectItem>
                              <SelectItem value="MAJOR">Mayor</SelectItem>
                              <SelectItem value="MINOR">Menor</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ))}
              </div>

              <FormField
                control={form.control}
                name="conclusions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Conclusiones <RequiredIndicator />
                    </FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={5} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold">Observaciones</h3>
                    <p className="text-xs text-muted-foreground">
                      Se numeran automáticamente.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => appendObservation({ description: "" })}
                  >
                    <Plus className="mr-1 size-3.5" />
                    Agregar
                  </Button>
                </div>

                {observationFields.length === 0 ? (
                  <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                    Sin observaciones registradas.
                  </p>
                ) : null}

                {observationFields.map((field, index) => (
                  <div
                    key={field.id}
                    className="flex flex-col gap-2 rounded-md border border-border/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Observación {index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeObservation(index)}
                        aria-label="Eliminar observación"
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>

                    <FormField
                      control={form.control}
                      name={`observations.${index}.description`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Textarea
                              {...field}
                              rows={2}
                              placeholder="Descripción de la observación"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ))}
              </div>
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
                  {mode === "create" ? "Guardar acta" : "Guardar cambios"}
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </Form>
  );
}
