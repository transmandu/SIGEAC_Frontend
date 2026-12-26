"use client";

import { useMemo, useState } from "react";
import { useForm, useWatch, type Control } from "react-hook-form";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";

import { useLinkEmployeeUser } from "@/actions/ajustes/empleados/actions";
import {
  useAddModulesToUser,
  useCreateUser,
} from "@/actions/sistema/usuarios/actions";
import { FormDialogFooter } from "@/components/dialogs/shared/FormDialogContent";
import { EmployeeAccessPanel } from "@/components/forms/general/EmployeeAccessPanel";
import { EmployeeFormFields } from "@/components/forms/general/EmployeeFormFields";
import { EmployeePhotoField } from "@/components/forms/general/EmployeePhotoField";
import {
  AssignmentFields,
  LifecycleDateField,
} from "@/components/forms/general/employee-lifecycle/LifecycleFields";
import { lifecycleToday } from "@/components/forms/general/employee-lifecycle/lifecycleSchema";
import {
  buildCreateEmployeeSchema,
  DNI_TYPES,
  EMPLOYEE_FIELD_LABELS,
  RIF_TYPES,
  type CreateEmployeeFormValues,
  type EmployeeFormValues,
} from "@/components/forms/general/employeeSchema";
import {
  applyServerFieldErrors,
  invalidFormHandler,
  serverFieldErrors,
} from "@/components/forms/mantenimiento/almacen/_components/form-feedback";
import { PanelSection } from "@/components/forms/PanelSection";
import { DialogButton } from "@/components/misc/DialogButton";
import { Form, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { useAssignmentOptions } from "@/hooks/ajustes/empleados/useAssignmentOptions";
import { useGetEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetEmployees";
import { useGetInactiveEmployeesByCompany } from "@/hooks/ajustes/empleados/useGetInactiveEmployees";
import { useIsSuperuser } from "@/hooks/helpers/useIsSuperuser";
import {
  useApproveEmployeeOnboardingRequest,
  type EmployeeOnboardingRequestRecord,
} from "@/hooks/recursos_humanos/useEmployeeOnboarding";
import { initialsOf } from "@/lib/person-name";
import { toPhoneValue } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { zodResolver } from "@/lib/zod-resolver";

const STEP1_FIELDS: (keyof CreateEmployeeFormValues)[] = [
  "first_name",
  "middle_name",
  "last_name",
  "second_last_name",
  "dni_type",
  "dni",
  "gender",
  "blood_type",
  "marital_status",
  "rif_type",
  "rif",
  "education_level",
  "birth_date",
  "email",
  "phone",
  "address",
  "country",
  "state",
  "city",
  "municipality",
  "parish",
  "personal_references",
];

const optional = (value: string) => value.trim() || undefined;

const resolveCreatedUserId = (response: unknown): string | undefined => {
  const r = response as {
    data?: { user?: { id?: string | number }; id?: string | number };
    user?: { id?: string | number };
    id?: string | number;
  };
  const id = r?.data?.user?.id ?? r?.user?.id ?? r?.data?.id ?? r?.id;

  return id !== undefined && id !== null ? String(id) : undefined;
};

export function OnboardingApprovalFlow({
  company,
  request,
  onBack,
  onCompleted,
}: {
  company: string;
  request: EmployeeOnboardingRequestRecord;
  onBack: () => void;
  onCompleted: () => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const isSuperuser = useIsSuperuser();
  const assignmentOptions = useAssignmentOptions(company);
  const { data: activeEmployees } = useGetEmployeesByCompany(company);
  const { data: inactiveEmployees } = useGetInactiveEmployeesByCompany(company);

  const approveRequest = useApproveEmployeeOnboardingRequest();
  const linkUser = useLinkEmployeeUser();
  const { createUser } = useCreateUser();
  const { addModules } = useAddModulesToUser();

  const schema = useMemo(
    () =>
      buildCreateEmployeeSchema({
        employees: [...(activeEmployees ?? []), ...(inactiveEmployees ?? [])],
      }),
    [activeEmployees, inactiveEmployees],
  );

  const form = useForm<CreateEmployeeFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: request.first_name ?? "",
      middle_name: request.middle_name ?? "",
      last_name: request.last_name ?? "",
      second_last_name: request.second_last_name ?? "",
      dni_type: (DNI_TYPES as readonly string[]).includes(request.dni_type)
        ? (request.dni_type as (typeof DNI_TYPES)[number])
        : "V",
      dni: request.dni ?? "",
      gender: request.gender,
      blood_type: request.blood_type ?? "",
      marital_status: request.marital_status ?? "",
      rif_type:
        request.rif_type &&
        (RIF_TYPES as readonly string[]).includes(request.rif_type)
          ? request.rif_type
          : "V",
      rif: request.rif ?? "",
      education_level: request.education_level ?? "",
      birth_date: request.birth_date ?? "",
      email: request.email ?? "",
      phone: toPhoneValue(request.phone),
      address: request.address ?? "",
      country: request.country ?? "",
      state: request.state ?? "",
      city: request.city ?? "",
      municipality: request.municipality ?? "",
      parish: request.parish ?? "",
      personal_references: (request.personal_references ?? []).map((ref) => ({
        first_name: ref.first_name ?? "",
        last_name: ref.last_name ?? "",
        relationship: ref.relationship ?? "",
        phone: toPhoneValue(ref.phone),
        years_known:
          ref.years_known !== null && ref.years_known !== undefined
            ? String(ref.years_known)
            : "",
        address: ref.address ?? "",
        parish: ref.parish ?? "",
        municipality: ref.municipality ?? "",
        city: ref.city ?? "",
        state: ref.state ?? "",
        country: ref.country ?? "",
      })),
      start_date: "",
      job_title_id: "",
      department_id: "",
      location_id: "",
      user_id: "",
      remove_photo: false,
      access: "none",
      new_user: {
        username: "",
        password: "",
        email: request.email ?? "",
        company_id: "",
        location_ids: [],
        role_ids: [],
        module_ids: [],
      },
    },
  });

  const firstName = useWatch({ control: form.control, name: "first_name" });
  const lastName = useWatch({ control: form.control, name: "last_name" });
  const removePhoto = useWatch({ control: form.control, name: "remove_photo" });

  const busy =
    approveRequest.isPending ||
    createUser.isPending ||
    addModules.isPending ||
    linkUser.isPending;

  const handleNextStep = async () => {
    const valid = await form.trigger(STEP1_FIELDS);
    if (!valid) {
      toast.error("Revise los datos personales antes de continuar.");
      return;
    }
    form.clearErrors([
      "job_title_id",
      "department_id",
      "location_id",
      "start_date",
      "user_id",
      "new_user",
    ]);
    setStep(2);
  };

  const onSubmit = async (values: CreateEmployeeFormValues) => {
    let employeeId: number;

    try {
      const response = await approveRequest.mutateAsync({
        company,
        requestId: request.id,
        first_name: values.first_name,
        middle_name: optional(values.middle_name),
        last_name: values.last_name,
        second_last_name: optional(values.second_last_name),
        dni: values.dni,
        dni_type: values.dni_type,
        blood_type: optional(values.blood_type),
        gender: values.gender,
        marital_status: optional(values.marital_status),
        rif_type: optional(values.rif) ? values.rif_type || "V" : undefined,
        rif: optional(values.rif),
        education_level: optional(values.education_level),
        birth_date: optional(values.birth_date),
        email: optional(values.email),
        phone: optional(values.phone),
        address: optional(values.address),
        country: optional(values.country),
        state: optional(values.state),
        city: optional(values.city),
        municipality: optional(values.municipality),
        parish: optional(values.parish),
        personal_references:
          values.personal_references.length > 0
            ? values.personal_references.map((ref) => ({
                first_name: ref.first_name.trim(),
                last_name: ref.last_name.trim(),
                relationship: optional(ref.relationship) ?? null,
                phone: ref.phone.trim(),
                years_known: optional(ref.years_known)
                  ? Number(ref.years_known.trim())
                  : null,
                address: optional(ref.address) ?? null,
                parish: optional(ref.parish) ?? null,
                municipality: optional(ref.municipality) ?? null,
                city: optional(ref.city) ?? null,
                state: optional(ref.state) ?? null,
                country: optional(ref.country) ?? null,
              }))
            : undefined,
        start_date: optional(values.start_date),
        job_title_id: values.job_title_id,
        department_id: values.department_id,
        location_id: values.location_id,
        user_id: values.access === "existing" ? values.user_id : undefined,
        profile_photo: values.profile_photo,
      });
      employeeId = Number(response.employee.id);
    } catch (error) {
      const errors = serverFieldErrors(error);
      if (errors) {
        applyServerFieldErrors(form.setError, errors, EMPLOYEE_FIELD_LABELS);
        const hasStep1Error = Object.keys(errors).some((field) =>
          STEP1_FIELDS.includes(field as keyof CreateEmployeeFormValues),
        );
        if (hasStep1Error) {
          setStep(1);
        }
      }
      return;
    }

    if (values.access === "new") {
      const { new_user: user } = values;

      try {
        const created = await createUser.mutateAsync({
          isActive: true,
          first_name: values.first_name,
          last_name: values.last_name,
          username: user.username,
          password: user.password,
          email: user.email,
          roles: user.role_ids.map(Number),
          companies_locations: [
            {
              companyID: Number(user.company_id),
              locationID: user.location_ids,
            },
          ],
        } as never);

        const userId = resolveCreatedUserId(created);
        if (!userId) throw new Error("La API no devolvió el usuario creado.");

        if (user.module_ids.length > 0) {
          await addModules.mutateAsync({
            userId,
            companyId: Number(user.company_id),
            moduleIds: user.module_ids,
          });
        }

        await linkUser.mutateAsync({ company, id: employeeId, userId });
      } catch {
        toast.warning("El empleado se registró, pero sin usuario", {
          description:
            "No se pudo crear o vincular la cuenta. Puede hacerlo después editando al empleado.",
        });
      }
    }

    onCompleted();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-muted/30 px-4 py-2.5 dark:border-slate-700/60">
        <div className="flex items-center gap-3 text-xs font-medium">
          <button
            type="button"
            disabled={busy}
            onClick={() => setStep(1)}
            className={cn(
              "flex items-center gap-2 transition-colors",
              step === 1
                ? "text-primary"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100",
            )}
          >
            <span
              className={cn(
                "grid size-5 place-items-center rounded-full text-xs font-semibold",
                step === 1
                  ? "bg-primary text-primary-foreground"
                  : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
              )}
            >
              {step === 2 ? <Check className="size-3" /> : "1"}
            </span>
            <span>Datos personales</span>
          </button>

          <ChevronRight className="size-3.5 text-muted-foreground" />

          <span
            className={cn(
              "flex items-center gap-2",
              step === 2 ? "text-primary" : "text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "grid size-5 place-items-center rounded-full text-xs font-semibold",
                step === 2
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              2
            </span>
            <span>Laboral y acceso</span>
          </span>
        </div>

        <span className="hidden text-xs text-muted-foreground sm:inline">
          Paso {step} de 2
        </span>
      </div>

      <Form {...form}>
        <form
          onSubmit={(event) => {
            event.stopPropagation();
            if (step !== 2) {
              event.preventDefault();
              return;
            }
            void form.handleSubmit(
              onSubmit,
              invalidFormHandler(EMPLOYEE_FIELD_LABELS),
            )(event);
          }}
          className="space-y-4"
        >
          {step === 1 ? (
            <EmployeeFormFields
              control={form.control as unknown as Control<EmployeeFormValues>}
              disabled={busy}
              hidePhoto
            />
          ) : (
            <div className="space-y-4">
              <PanelSection
                icon={Camera}
                title="Foto de perfil"
                hint="Opcional. Puede agregar la fotografía del empleado ahora o más adelante."
              >
                <FormField
                  control={form.control}
                  name="profile_photo"
                  render={({ field }) => (
                    <FormItem className="flex justify-center">
                      <EmployeePhotoField
                        file={field.value}
                        onFileChange={field.onChange}
                        removed={removePhoto}
                        onRemovedChange={(removed) =>
                          form.setValue("remove_photo", removed, {
                            shouldDirty: true,
                          })
                        }
                        initials={initialsOf({
                          first_name: firstName,
                          last_name: lastName,
                        })}
                        disabled={busy}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </PanelSection>

              <PanelSection
                icon={Briefcase}
                title="Trabajo"
                hint="Dónde y en qué cargo ingresa a la empresa. Es su primera asignación laboral."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <AssignmentFields
                    control={form.control}
                    disabled={busy}
                    jobTitles={assignmentOptions.jobTitles}
                    departments={assignmentOptions.departments}
                    locations={assignmentOptions.locations}
                    loading={assignmentOptions.loading}
                  />
                  <LifecycleDateField
                    control={form.control}
                    name="start_date"
                    label="Fecha de ingreso"
                    hint="Si se deja vacía, será hoy."
                    max={lifecycleToday()}
                    disabled={busy}
                  />
                </div>
              </PanelSection>

              {isSuperuser && (
                <EmployeeAccessPanel control={form.control} disabled={busy} />
              )}
            </div>
          )}

          <FormDialogFooter className="-mx-4 -mb-5 mt-4 sm:-mx-6">
            {step === 1 ? (
              <>
                <DialogButton
                  key="step-1-back"
                  type="button"
                  tone="secondary"
                  icon={<ArrowLeft />}
                  disabled={busy}
                  onClick={onBack}
                >
                  Volver
                </DialogButton>
                <DialogButton
                  key="step-1-next"
                  type="button"
                  tone="primary"
                  icon={<ArrowRight />}
                  disabled={busy}
                  onClick={() => void handleNextStep()}
                >
                  Continuar
                </DialogButton>
              </>
            ) : (
              <>
                <DialogButton
                  key="step-2-back"
                  type="button"
                  tone="secondary"
                  icon={<ArrowLeft />}
                  disabled={busy}
                  onClick={() => setStep(1)}
                >
                  Atrás
                </DialogButton>
                <DialogButton
                  key="step-2-submit"
                  type="submit"
                  tone="primary"
                  icon={<CheckCircle2 />}
                  busy={busy}
                >
                  Aprobar y crear empleado
                </DialogButton>
              </>
            )}
          </FormDialogFooter>
        </form>
      </Form>
    </div>
  );
}
